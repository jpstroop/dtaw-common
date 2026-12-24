import { afterEach } from "vitest";
import { beforeEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { SAVE_PAUSE_MS } from "../../../src/core/design/saving";
import type { UnsavedAnswer } from "../../../src/core/design/question";
import { browserPreferences } from "../../../src/ui/storage/browserStorage";
import { openKey } from "../../../src/core/preference/preferences";
import { memoryStorage } from "../../../src/testing/memoryStorage";
import { openTestDesign } from "../../support/testDesign";
import type { TestDesign } from "../../support/testDesign";
import { APP } from "../../support/testApp";
import { sized } from "../../support/testApp";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

function autosaving(): TestDesign {
  const test = openTestDesign();
  test.design.setAutosave(true);
  test.design.ready();
  return test;
}

describe("openDesign", () => {
  it("starts untitled with the defaults, autosave off", () => {
    const { design } = openTestDesign();
    expect(design.state()).toMatchObject({ id: undefined, name: "Untitled", saved: sized(1) });
    expect(design.state().autosave).toBe(false);
    expect(design.app).toBe(APP);
  });

  it("starts with autosave as it was left", () => {
    const storage = memoryStorage();
    browserPreferences(storage, APP).setAutosave(true);
    const { design } = openTestDesign({ storage });
    expect(design.state().autosave).toBe(true);
  });

  it("shows each document opened in the app until it stops listening", () => {
    const { design, shown } = openTestDesign();
    const display = vi.fn();
    const stop = design.onShow(display);
    design.show({ size: 2 }, undefined);
    stop();
    design.show({ size: 3 }, undefined);
    expect(display.mock.calls).toEqual([[{ size: 2 }]]);
    expect(shown).toEqual([{ size: 2 }, { size: 3 }]);
  });

  it("tells listeners of each change until they unsubscribe", () => {
    const { design } = openTestDesign();
    const listener = vi.fn();
    const stop = design.subscribe(listener);
    design.change({ size: 2 });
    expect(listener).toHaveBeenCalledTimes(1);
    design.change({ size: 2 });
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
    design.change({ size: 3 });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(design.state().current).toBe(sized(3));
  });

  it("shows a design in the app and remembers it", () => {
    const { storage, design, shown } = openTestDesign();
    design.show({ size: 4 }, { id: "x", name: "Box" });
    expect(shown).toEqual([{ size: 4 }]);
    expect(design.state()).toMatchObject({ id: "x", name: "Box", saved: sized(4) });
    expect(storage.items.get(openKey(APP.namespace))).toBe("x");
    design.show(APP.defaults, undefined);
    expect(design.state()).toMatchObject({ id: undefined, name: "Untitled" });
    expect(storage.items.has(openKey(APP.namespace))).toBe(false);
  });

  it("doesn't autosave until it is ready", async () => {
    const { design } = openTestDesign();
    design.setAutosave(true);
    design.change({ size: 2 });
    expect(design.state().waiting).toBe(false);
    await vi.advanceTimersByTimeAsync(SAVE_PAUSE_MS);
    await expect(design.store.list()).resolves.toEqual([]);
    design.ready();
    expect(design.state().waiting).toBe(true);
  });

  it("autosaves an untitled design once changes pause, as Untitled numbered", async () => {
    const { design } = autosaving();
    await design.store.save({ name: "Untitled", text: "x" });
    design.change({ size: 2 });
    design.change({ size: 3 });
    expect(design.state().waiting).toBe(true);
    await vi.advanceTimersByTimeAsync(SAVE_PAUSE_MS - 1);
    expect(await design.store.list()).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(design.state()).toMatchObject({ id: "id-2", name: "Untitled (2)", saved: sized(3) });
    expect(design.state().waiting).toBe(false);
    design.change({ size: 4 });
    await design.flush();
    expect(await design.store.list()).toHaveLength(2);
    await expect(design.store.load("id-2")).resolves.toMatchObject({ text: sized(4), version: 2 });
  });

  it("names an untitled design Untitled when the app's suggestion is undefined", async () => {
    const { design } = openTestDesign({ app: { ...APP, suggestName: undefined } });
    design.ready();
    design.change({ size: 5 });
    await design.write();
    expect(design.state().name).toBe("Untitled");
  });

  it("remembers the design a save made", async () => {
    const { storage, design } = autosaving();
    design.change({ size: 2 });
    await design.write();
    expect(design.state().id).toBe("id-1");
    expect(browserPreferences(storage, APP).openId()).toBe("id-1");
  });

  it("schedules a save of changes waiting when autosave is turned on", async () => {
    const { design } = openTestDesign();
    design.ready();
    design.change({ size: 2 });
    expect(design.state().waiting).toBe(false);
    design.setAutosave(true);
    expect(design.state().waiting).toBe(true);
    await vi.advanceTimersByTimeAsync(SAVE_PAUSE_MS);
    expect(design.state()).toMatchObject({ id: "id-1", saved: sized(2), waiting: false });
  });

  it("names an untitled design as the app suggests", async () => {
    const { design } = openTestDesign({
      app: { ...APP, suggestName: ({ size }) => `Size ${size}` },
    });
    design.ready();
    design.change({ size: 5 });
    await design.write();
    expect(design.state().name).toBe("Size 5");
  });

  it("drops a change that goes back to what was saved", async () => {
    const { design } = autosaving();
    design.change({ size: 2 });
    design.change({ size: 1 });
    expect(design.state().waiting).toBe(false);
    await design.flush();
    await expect(design.store.list()).resolves.toEqual([]);
  });

  it("saves one at a time, saying it is saving until all are done", async () => {
    const { design } = autosaving();
    design.change({ size: 2 });
    const first = design.write();
    design.change({ size: 3 });
    const second = design.write();
    await expect(first).resolves.toBe(true);
    await expect(second).resolves.toBe(true);
    expect(design.state().writing).toBe(0);
    expect(await design.store.list()).toHaveLength(1);
    expect(design.state().saved).toBe(sized(3));
  });

  it("skips a save of a design no longer open, and keeps a save that ends after a switch", async () => {
    const { design } = autosaving();
    design.change({ size: 2 });
    const skipped = design.write();
    design.show({ size: 9 }, { id: "y", name: "Other" });
    await expect(skipped).resolves.toBe(true);
    expect(await design.store.list()).toEqual([]);
    design.change({ size: 3 });
    const late = design.write();
    while (design.state().writing === 0) await Promise.resolve();
    design.show({ size: 8 }, undefined);
    await expect(late).resolves.toBe(true);
    expect(design.state()).toMatchObject({ id: undefined, saved: sized(8) });
    await expect(design.store.load("y")).resolves.toMatchObject({ name: "Other", text: sized(3) });
  });

  it("waits for saves under way when autosave is off", async () => {
    const { design } = openTestDesign();
    design.ready();
    design.change({ size: 2 });
    const saving = design.write();
    await design.flush();
    expect(design.state().saved).toBe(sized(2));
    await saving;
    design.change({ size: 3 });
    await design.flush();
    expect(design.state().saved).toBe(sized(2));
  });

  it("reports a save that fails and saves again on the next change", async () => {
    const { storage, design } = autosaving();
    storage.refuse("QuotaExceededError");
    design.change({ size: 2 });
    await expect(design.write()).resolves.toBe(false);
    expect(design.state().problem).toMatch(/storage is full/);
    expect(design.state().writing).toBe(0);
    storage.refuse(undefined);
    design.change({ size: 3 });
    await vi.advanceTimersByTimeAsync(SAVE_PAUSE_MS);
    expect(design.state().problem).toBeUndefined();
    expect(design.state().saved).toBe(sized(3));
  });

  it("shows a refusal to remember as a problem", () => {
    const { storage, design } = openTestDesign();
    storage.refuse("SecurityError");
    expect(design.remembered()).toBeUndefined();
    expect(design.state().problem).toMatch(/blocks storage/);
    design.report(undefined);
    design.setAutosave(true);
    expect(design.state().autosave).toBe(true);
    expect(design.state().problem).toMatch(/blocks storage/);
  });

  it("starts with autosave off when storage refuses", () => {
    const storage = memoryStorage();
    storage.refuse("SecurityError");
    const { design } = openTestDesign({ storage });
    expect(design.state().autosave).toBe(false);
    expect(design.state().problem).toMatch(/blocks storage/);
  });

  it("lets a bug in the preferences through", () => {
    const storage = memoryStorage();
    const buggy = {
      ...storage,
      getItem: (): never => {
        throw new TypeError("a bug");
      },
    };
    expect(() => openTestDesign({ storage: buggy })).toThrow(/a bug/);
  });

  it("lets any other error through", async () => {
    const { design } = openTestDesign({
      wrap: (store) => ({
        ...store,
        save: (): Promise<never> => Promise.reject(new TypeError("a bug")),
      }),
    });
    design.change({ size: 2 });
    await expect(design.write()).rejects.toThrow(/a bug/);
    expect(design.state()).toMatchObject({ writing: 0, problem: undefined });
    await expect(design.run(() => Promise.reject(new TypeError("a bug")))).rejects.toThrow(/bug/);
  });

  it("lets a bug in one save through once, and saves again after it", async () => {
    let bugs = 1;
    const { design } = openTestDesign({
      wrap: (store) => ({
        ...store,
        save: (entry): ReturnType<typeof store.save> => {
          if (bugs === 0) return store.save(entry);
          bugs -= 1;
          return Promise.reject(new TypeError("a bug"));
        },
      }),
    });
    design.setAutosave(true);
    design.ready();
    design.change({ size: 2 });
    await expect(design.write()).rejects.toThrow(/a bug/);
    design.change({ size: 3 });
    await expect(design.flush()).resolves.toBeUndefined();
    expect(design.state()).toMatchObject({ id: "id-1", saved: sized(3), writing: 0 });
  });

  it("makes actions that clear the problem shown before they run", async () => {
    const { design } = openTestDesign();
    design.report("old");
    const seen: Array<string | undefined> = [];
    const act = design.action((by: number) => {
      seen.push(design.state().problem);
      return Promise.resolve(by * 2);
    });
    await expect(act(3)).resolves.toBe(6);
    expect(seen).toEqual([undefined]);
  });

  it("runs work, showing a store's refusal as the problem", async () => {
    const { storage, design } = openTestDesign();
    await expect(design.run(() => Promise.resolve(3))).resolves.toBe(3);
    storage.refuse("SecurityError");
    await expect(design.run(() => design.store.list())).resolves.toBeUndefined();
    expect(design.state().problem).toMatch(/blocks storage/);
    design.report(undefined);
    expect(design.state().problem).toBeUndefined();
  });

  it("adopts the document open now as a saved design, dropping saves for the one before", async () => {
    const { storage, design } = autosaving();
    design.show({ size: 2 }, { id: "x", name: "Box" });
    design.change({ size: 3 });
    design.adopt({ id: "y", name: "Copy" }, sized(3));
    expect(design.state()).toMatchObject({
      id: "y",
      name: "Copy",
      saved: sized(3),
      waiting: false,
    });
    expect(storage.items.get(openKey(APP.namespace))).toBe("y");
    await vi.advanceTimersByTimeAsync(SAVE_PAUSE_MS);
    await expect(design.store.list()).resolves.toEqual([]);
  });

  it("remembers the design open on the last visit", () => {
    const { storage, design } = openTestDesign();
    expect(design.remembered()).toBeUndefined();
    design.show({ size: 2 }, { id: "x", name: "Box" });
    expect(design.remembered()).toBe("x");
    storage.refuse("SecurityError");
    expect(design.remembered()).toBeUndefined();
    expect(design.state().problem).toMatch(/blocks storage/);
  });

  it("suggests Untitled, or the app's name for the document", () => {
    expect(openTestDesign().design.suggestion()).toBe("Untitled");
    const { design } = openTestDesign({
      app: { ...APP, suggestName: ({ size }) => `Size ${size}` },
    });
    design.change({ size: 7 });
    expect(design.suggestion()).toBe("Size 7");
  });

  it("notes a rename", () => {
    const { design } = openTestDesign();
    design.renamed("Lid");
    expect(design.state().name).toBe("Lid");
  });

  it("asks a question, taking only the first answer to it", async () => {
    const { design } = openTestDesign();
    const reply = design.ask<UnsavedAnswer>((answer) => ({ kind: "unsaved", name: "Box", answer }));
    const question = design.state().question;
    expect(question?.kind).toBe("unsaved");
    if (question?.kind !== "unsaved") return;
    question.answer("discard");
    question.answer("save");
    await expect(reply).resolves.toBe("discard");
    expect(design.state().question).toBeUndefined();
  });
});
