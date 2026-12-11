import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { BrowserStorage } from "../../../src/core/store/browserStorage";
import { browserStore } from "../../../src/core/store/browserStore";
import { documentKey } from "../../../src/core/store/browserStore";
import { indexKey } from "../../../src/core/store/browserStore";
import type { DesignStore } from "../../../src/core/store/designStore";
import { StoreError } from "../../../src/core/store/storeError";
import { memoryStorage } from "../../support/memoryStorage";
import type { MemoryStorage } from "../../support/memoryStorage";
import { APP } from "../../support/testApp";
import { WORDS } from "../../support/testApp";
import { testStore } from "../../support/testDesign";

const NAMESPACE = APP.namespace;

function setUp(): { readonly storage: MemoryStorage; readonly store: DesignStore } {
  const storage = memoryStorage();
  return {
    storage,
    store: testStore(storage),
  };
}

function indexRefused(storage: MemoryStorage): BrowserStorage {
  return {
    ...storage,
    setItem: (key, value): void => {
      if (key === indexKey(NAMESPACE)) throw new DOMException("full", "QuotaExceededError");
      storage.setItem(key, value);
    },
  };
}

describe("browserStore", () => {
  it("keeps its keys under the namespace", () => {
    expect(indexKey(NAMESPACE)).toBe("test-tool:index");
    expect(documentKey(NAMESPACE, "id-1")).toBe("test-tool:design:id-1");
  });

  it("lists nothing at first", async () => {
    await expect(setUp().store.list()).resolves.toEqual([]);
  });

  it("saves each design under its own key, the most recently saved first", async () => {
    const { storage, store } = setUp();
    const first = await store.save({ name: "One", text: "1" });
    expect(first).toEqual({
      id: "id-1",
      name: "One",
      saved: "2026-12-01T10:01:00.000Z",
      version: 1,
      synced: false,
    });
    const second = await store.save({ name: "Two", text: "2" });
    expect(storage.items.get(documentKey(NAMESPACE, "id-1"))).toBe("1");
    expect(storage.items.get(documentKey(NAMESPACE, "id-2"))).toBe("2");
    expect(await store.list()).toEqual([second, first]);
    const changed = await store.save({ id: "id-1", name: "One", text: "1b" });
    expect(changed).toEqual({ ...first, saved: "2026-12-01T10:03:00.000Z", version: 2 });
    expect(await store.list()).toEqual([changed, second]);
    await expect(store.load("id-1")).resolves.toEqual({ ...changed, text: "1b" });
  });

  it("keeps a time given, sorting by it", async () => {
    const { store } = setUp();
    const old = await store.save({ name: "Old", text: "o", saved: "2020-01-01T00:00:00.000Z" });
    const now = await store.save({ name: "Now", text: "n" });
    expect(old.saved).toBe("2020-01-01T00:00:00.000Z");
    expect(await store.list()).toEqual([now, old]);
  });

  it("keeps its list newest first, a later save first among equal times", async () => {
    const { storage, store } = setUp();
    const now = await store.save({ name: "Now", text: "n" });
    const old = await store.save({ name: "Old", text: "o", saved: "2020-01-01T00:00:00.000Z" });
    const same = await store.save({ name: "Same", text: "s", saved: old.saved });
    const middle = await store.save({ name: "Middle", text: "m", saved: "2023-01-01T00:00:00Z" });
    const order = [now, middle, same, old];
    expect(JSON.parse(storage.items.get(indexKey(NAMESPACE)) ?? "")).toEqual(order);
    await store.rename(old.id, "Older");
    await store.remove(middle.id);
    expect(await store.list()).toEqual([now, same, { ...old, name: "Older" }]);
  });

  it("reads a list stored out of order newest first, and saves into it in order", async () => {
    const { storage, store } = setUp();
    const record = { version: 1, synced: false };
    const old = { ...record, id: "old", name: "Old", saved: "2020-01-01T00:00:00.000Z" };
    const fresh = { ...record, id: "new", name: "New", saved: "2026-01-01T00:00:00.000Z" };
    storage.setItem(indexKey(NAMESPACE), JSON.stringify([old, fresh]));
    const middle = await store.save({ name: "Mid", text: "m", saved: "2024-01-01T00:00:00.000Z" });
    expect(await store.list()).toEqual([fresh, middle, old]);
  });

  it("refuses a time it can't read, saving nothing", async () => {
    const { storage, store } = setUp();
    await expect(store.save({ name: "Old", text: "o", saved: "yesterday" })).rejects.toThrow(
      /^That design can’t be saved with the time “yesterday”\.$/,
    );
    expect(storage.items.size).toBe(0);
  });

  it("renames a design, leaving when it was saved and its version", async () => {
    const { store } = setUp();
    const saved = await store.save({ name: "One", text: "1" });
    const other = await store.save({ name: "Two", text: "2" });
    await store.rename(saved.id, "Box");
    expect(await store.list()).toEqual([other, { ...saved, name: "Box" }]);
    await expect(store.rename("nope", "Box")).rejects.toThrow(
      /That design is no longer saved in this browser/,
    );
  });

  it("deletes a design and its document", async () => {
    const { storage, store } = setUp();
    const one = await store.save({ name: "One", text: "1" });
    const two = await store.save({ name: "Two", text: "2" });
    await store.remove(one.id);
    expect(await store.list()).toEqual([two]);
    expect(storage.items.has(documentKey(NAMESPACE, one.id))).toBe(false);
    await expect(store.load(one.id)).rejects.toThrow(StoreError);
  });

  it("refuses a design whose document is missing", async () => {
    const { storage, store } = setUp();
    const one = await store.save({ name: "One", text: "1" });
    storage.items.delete(documentKey(NAMESPACE, one.id));
    await expect(store.load(one.id)).rejects.toThrow(/no longer saved/);
  });

  it("refuses a list it can't read", async () => {
    const { storage, store } = setUp();
    storage.items.set(indexKey(NAMESPACE), "{ nope");
    await expect(store.list()).rejects.toThrow(/The list of saved designs .* can’t be read/);
    storage.items.set(indexKey(NAMESPACE), JSON.stringify([{ id: "a", name: "A" }]));
    await expect(store.list()).rejects.toThrow(StoreError);
    storage.items.set(indexKey(NAMESPACE), JSON.stringify({}));
    await expect(store.list()).rejects.toThrow(StoreError);
    storage.items.set(indexKey(NAMESPACE), JSON.stringify([null]));
    await expect(store.list()).rejects.toThrow(StoreError);
    const record = { id: "a", name: "A", saved: "2026-01-01T00:00:00.000Z", version: 1 };
    storage.items.set(indexKey(NAMESPACE), JSON.stringify([record]));
    await expect(store.list()).rejects.toThrow(StoreError);
    storage.items.set(
      indexKey(NAMESPACE),
      JSON.stringify([{ ...record, saved: "yesterday", synced: false }]),
    );
    await expect(store.list()).rejects.toThrow(StoreError);
    storage.items.set(indexKey(NAMESPACE), JSON.stringify([{ ...record, synced: false }]));
    await expect(store.list()).resolves.toHaveLength(1);
  });

  it("reports storage that is full or blocked", async () => {
    const { storage, store } = setUp();
    storage.refuse("QuotaExceededError");
    await expect(store.save({ name: "One", text: "1" })).rejects.toThrow(/storage is full/);
    storage.refuse("SecurityError");
    await expect(store.list()).rejects.toThrow(/blocks storage/);
    await expect(store.remove("id-1")).rejects.toThrow(/blocks storage/);
  });

  it("leaves no document behind when a new design can't be listed", async () => {
    const storage = memoryStorage();
    const store = browserStore(indexRefused(storage), { namespace: NAMESPACE, words: WORDS });
    await expect(store.save({ name: "One", text: "1" })).rejects.toThrow(/storage is full/);
    expect(storage.items.size).toBe(0);
  });

  it("keeps a design's last saved document when its change can't be listed", async () => {
    const { storage, store } = setUp();
    const one = await store.save({ name: "One", text: "1" });
    const refused = browserStore(indexRefused(storage), { namespace: NAMESPACE, words: WORDS });
    await expect(refused.save({ id: one.id, name: "One", text: "1b" })).rejects.toThrow(
      /storage is full/,
    );
    await expect(store.load(one.id)).resolves.toEqual({ ...one, text: "1" });
  });

  it("keeps a design's document when it can't be taken off the list", async () => {
    const { storage, store } = setUp();
    const one = await store.save({ name: "One", text: "1" });
    const refused = browserStore(indexRefused(storage), { namespace: NAMESPACE, words: WORDS });
    await expect(refused.remove(one.id)).rejects.toThrow(/storage is full/);
    await expect(store.load(one.id)).resolves.toMatchObject({ text: "1" });
  });

  it.each([
    { namespace: NAMESPACE, words: WORDS },
    { namespace: NAMESPACE, words: WORDS, newId: undefined, now: undefined },
  ])("gives random ids and the clock's time by default", async (options) => {
    const store = browserStore(memoryStorage(), options);
    const { id, saved } = await store.save({ name: "One", text: "1" });
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    expect(Date.parse(saved)).not.toBeNaN();
  });
});
