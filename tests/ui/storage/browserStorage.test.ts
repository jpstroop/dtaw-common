import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { StoreError } from "../../../src/core/store/storeError";
import { browserPreferences } from "../../../src/ui/storage/browserStorage";
import { browserStore } from "../../../src/ui/storage/browserStorage";
import { memoryStorage } from "../../../src/testing/memoryStorage";
import { APP } from "../../support/testApp";

describe("browserStore", () => {
  it("keeps designs in the storage, letting other errors through", async () => {
    const storage = memoryStorage();
    const store = browserStore(storage, APP);
    const { id } = await store.save({ name: "Box", text: "1" });
    await expect(store.list()).resolves.toMatchObject([{ id, name: "Box" }]);
    await store.remove(id);
    expect(storage.items.get("test-tool:index")).toBe("[]");
    const buggy = browserStore(
      {
        ...storage,
        getItem: (): never => {
          throw new TypeError("a bug");
        },
      },
      APP,
    );
    await expect(buggy.list()).rejects.toThrow(/a bug/);
  });

  it("says, in the app's words, when storage is full, including Firefox's name for it", async () => {
    for (const name of ["QuotaExceededError", "NS_ERROR_DOM_QUOTA_REACHED"]) {
      const storage = memoryStorage();
      const store = browserStore(storage, APP);
      const { id } = await store.save({ name: "Box", text: "1" });
      storage.refuse(name, "writes");
      await expect(store.list()).resolves.toHaveLength(1);
      await expect(store.save({ name: "Lid", text: "2" })).rejects.toThrow(
        /storage is full, so your designs aren’t being saved/,
      );
      await expect(store.remove(id)).rejects.toThrow(StoreError);
    }
  });

  it("says when storage is blocked", async () => {
    const storage = memoryStorage();
    storage.refuse("SecurityError");
    const store = browserStore(storage, APP);
    await expect(store.list()).rejects.toThrow(StoreError);
    await expect(store.list()).rejects.toThrow(
      /blocks storage for this site, so your designs can’t be saved/,
    );
  });
});

describe("browserStore ids and times", () => {
  it.each([
    { namespace: APP.namespace, words: APP.words },
    { namespace: APP.namespace, words: APP.words, newId: undefined, now: undefined },
  ])("gives random ids and the clock's time by default", async (options) => {
    const store = browserStore(memoryStorage(), options);
    const { id, saved } = await store.save({ name: "One", text: "1" });
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    expect(Date.parse(saved)).not.toBeNaN();
  });
});

describe("browserPreferences", () => {
  it("keeps preferences in the storage, and reports storage that refuses", () => {
    const storage = memoryStorage();
    const preferences = browserPreferences(storage, APP);
    preferences.setOpenId("id-1");
    expect(preferences.openId()).toBe("id-1");
    storage.refuse("SecurityError");
    expect(() => preferences.autosave()).toThrow(/blocks storage/);
    expect(() => {
      preferences.setOpenId("id-2");
    }).toThrow(/blocks storage/);
  });
});
