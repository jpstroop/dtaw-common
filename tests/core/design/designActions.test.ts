import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { DesignApp } from "../../../src/core/app/designApp";
import { designActions } from "../../../src/core/design/designActions";
import type { DesignActions } from "../../../src/core/design/designActions";
import { fileBase } from "../../../src/core/design/designActions";
import { unsaved } from "../../../src/core/design/openState";
import type { Question } from "../../../src/core/design/question";
import { browserPreferences } from "../../../src/core/preference/preferences";
import type { DesignStore } from "../../../src/core/store/designStore";
import { StoreError } from "../../../src/core/store/storeError";
import { answering } from "../../support/answers";
import type { Script } from "../../support/answers";
import { openTestDesign } from "../../support/testDesign";
import type { TestDesign } from "../../support/testDesign";
import { APP } from "../../support/testApp";
import type { Thing } from "../../support/testApp";
import { sized } from "../../support/testApp";

interface Started extends TestDesign {
  readonly actions: DesignActions<Thing>;
  readonly asked: ReadonlyArray<Question>;
  readonly store: DesignStore;
}

async function started(
  script: Script = {},
  app: DesignApp<Thing> = APP,
  wrap?: (store: DesignStore) => DesignStore,
): Promise<Started> {
  const test = openTestDesign({ app, wrap });
  const { actions, start } = designActions(test.design);
  const asked = answering(test.design, script);
  await start();
  return { ...test, actions, asked, store: test.design.store };
}

type Write = "save" | "rename" | "remove";

/** A store whose writes of the kinds in `failing` are refused, as when storage is full. */
function refusing(failing: Set<Write>): (store: DesignStore) => DesignStore {
  const refused = (write: Write): Promise<never> | undefined =>
    failing.has(write) ? Promise.reject(new StoreError("Storage is full.")) : undefined;
  return (store) => ({
    ...store,
    save: (entry) => refused("save") ?? store.save(entry),
    rename: (id, name) => refused("rename") ?? store.rename(id, name),
    remove: (id) => refused("remove") ?? store.remove(id),
  });
}

/** A store whose saves land only after other work waiting to run. */
function slowSaves(store: DesignStore): DesignStore {
  return {
    ...store,
    save: (entry) => new Promise((resolve) => setTimeout(resolve, 0)).then(() => store.save(entry)),
  };
}

async function names(store: DesignStore): Promise<ReadonlyArray<string>> {
  return (await store.list()).map(({ name }) => name);
}

describe("fileBase", () => {
  it("drops a file's extension", () => {
    expect(fileBase("Box.json")).toBe("Box");
    expect(fileBase("Box.v2.json")).toBe("Box.v2");
    expect(fileBase("Box")).toBe("Box");
    expect(fileBase(".json")).toBe(".json");
  });
});

type Act = (actions: DesignActions<Thing>, id: string) => Promise<unknown>;

const ACTIONS: Readonly<Record<keyof DesignActions<Thing>, Act | undefined>> = {
  guard: (actions) => actions.guard(),
  create: (actions) => actions.create("Lid"),
  open: (actions, id) => actions.open(id),
  save: (actions) => actions.save(),
  saveAs: (actions) => actions.saveAs("Copy"),
  rename: (actions) => actions.rename("Chest"),
  remove: (actions, id) => actions.remove(id),
  openFile: (actions) => actions.openFile(sized(3), "Lid.json"),
  setAutosave: undefined,
  list: undefined,
};

describe("designActions", () => {
  it.each(
    Object.entries(ACTIONS).filter((entry): entry is [string, Act] => entry[1] !== undefined),
  )("clears the problem shown as %s begins", async (_name, act) => {
    const { design, actions, store } = await started();
    await actions.create("Box");
    const [box] = await store.list();
    design.report("old");
    const acting = act(actions, box?.id ?? "");
    expect(design.state().problem).toBeUndefined();
    await acting;
  });

  describe("start", () => {
    it("opens the defaults untitled when nothing is remembered", async () => {
      const { design, shown } = await started();
      expect(shown).toEqual([APP.defaults]);
      expect(design.state()).toMatchObject({ ready: true, id: undefined, name: "Untitled" });
    });

    it("opens the design open on the last visit", async () => {
      const test = openTestDesign();
      const record = await test.design.store.save({ name: "Box", text: sized(3) });
      browserPreferences(test.storage, APP).setOpenId(record.id);
      await designActions(test.design).start();
      expect(test.shown).toEqual([{ size: 3 }]);
      expect(test.design.state()).toMatchObject({ id: record.id, name: "Box", ready: true });
    });

    it("opens the defaults when the remembered design is gone or can't be read", async () => {
      const test = openTestDesign();
      const record = await test.design.store.save({ name: "Box", text: "nope" });
      const preferences = browserPreferences(test.storage, APP);
      preferences.setOpenId("gone");
      await designActions(test.design).start();
      expect(test.design.state().id).toBeUndefined();
      preferences.setOpenId(record.id);
      await designActions(test.design).start();
      expect(test.design.state()).toMatchObject({ id: undefined, name: "Untitled" });
      expect(test.design.state().problem).toMatch(/^Could not open “Box”: /);
    });

    it("opens the defaults when storage refuses", async () => {
      const test = openTestDesign();
      test.storage.refuse("SecurityError");
      await designActions(test.design).start();
      expect(test.shown).toEqual([APP.defaults]);
      expect(test.design.state().problem).toMatch(/blocks storage/);
    });

    it("runs once, giving later calls the first call's promise", async () => {
      const test = openTestDesign();
      const { start } = designActions(test.design);
      const first = start();
      expect(start()).toBe(first);
      await first;
      await start();
      expect(test.shown).toEqual([APP.defaults]);
    });

    it("lets a bug in the app's reader through", async () => {
      const test = openTestDesign({
        app: {
          ...APP,
          codec: {
            ...APP.codec,
            parse: () => {
              throw new TypeError("a bug");
            },
          },
        },
      });
      const record = await test.design.store.save({ name: "Box", text: sized(2) });
      browserPreferences(test.storage, APP).setOpenId(record.id);
      const { start } = designActions(test.design);
      await expect(start()).rejects.toThrow(/a bug/);
      expect(test.shown).toEqual([APP.defaults]);
      expect(test.design.state()).toMatchObject({ ready: true, id: undefined, name: "Untitled" });
      await expect(start()).resolves.toBeUndefined();
      expect(test.shown).toEqual([APP.defaults]);
    });
  });

  describe("guard", () => {
    it("goes on at once with nothing unsaved", async () => {
      const { actions, asked } = await started();
      await expect(actions.guard()).resolves.toBe(true);
      expect(asked).toEqual([]);
    });

    it("asks before losing changes, stopping on Cancel and going on on Don't save", async () => {
      const { design, actions, asked } = await started({ unsaved: ["cancel", "discard"] });
      design.report("old");
      design.change({ size: 2 });
      await expect(actions.guard()).resolves.toBe(false);
      expect(design.state().problem).toBeUndefined();
      expect(asked).toMatchObject([{ kind: "unsaved", name: "Untitled" }]);
      await expect(actions.guard()).resolves.toBe(true);
      expect(design.state().current).toBe(sized(2));
    });

    it("saves the changes first on Save, naming an untitled design", async () => {
      const { design, actions, store } = await started({ unsaved: ["save"], name: ["Draft"] });
      design.change({ size: 2 });
      await expect(actions.guard()).resolves.toBe(true);
      expect(await names(store)).toEqual(["Draft"]);
      await expect(store.load("id-1")).resolves.toMatchObject({ text: sized(2) });
    });

    it("stops when saving the changes is cancelled", async () => {
      const { design, actions, store } = await started({ unsaved: ["save"], name: [undefined] });
      design.change({ size: 2 });
      await expect(actions.guard()).resolves.toBe(false);
      expect(await store.list()).toEqual([]);
      expect(design.state().current).toBe(sized(2));
    });

    it("saves a named design's changes first on Save", async () => {
      const { design, actions, store } = await started({ unsaved: ["save"] });
      await actions.create("Box");
      design.change({ size: 5 });
      await expect(actions.guard()).resolves.toBe(true);
      await expect(store.load("id-1")).resolves.toMatchObject({ text: sized(5) });
    });
  });

  describe("create", () => {
    it("saves the defaults under the name and opens them", async () => {
      const { design, actions, store, shown } = await started();
      design.change({ size: 1 });
      await expect(actions.create("Box")).resolves.toBe(true);
      expect(await names(store)).toEqual(["Box"]);
      expect(design.state()).toMatchObject({ id: "id-1", name: "Box", saved: sized(1) });
      expect(shown).toEqual([APP.defaults, APP.defaults]);
    });

    it("starts from the defaults when the blank document is undefined", async () => {
      const { design, actions, shown } = await started({}, { ...APP, blank: undefined });
      await actions.create("Box");
      expect(design.state()).toMatchObject({ name: "Box", saved: sized(1) });
      expect(shown).toEqual([APP.defaults, APP.defaults]);
    });

    it("starts from the app's blank document when it has one", async () => {
      const { design, actions, shown } = await started({}, { ...APP, blank: { size: 0 } });
      await actions.create("Box");
      expect(design.state()).toMatchObject({ name: "Box", saved: sized(0) });
      expect(shown).toEqual([APP.defaults, { size: 0 }]);
    });

    it("saves a document it is given, without asking about changes", async () => {
      const { design, actions, asked, shown } = await started();
      design.change({ size: 2 });
      await actions.create("Lid", { size: 7 });
      expect(asked).toEqual([]);
      expect(design.state()).toMatchObject({ name: "Lid", saved: sized(7), current: sized(7) });
      expect(shown).toEqual([APP.defaults, { size: 7 }]);
    });

    it("replaces a design with the name, keeps both, or stops", async () => {
      const { actions, store, asked } = await started({ taken: ["keep", "replace", "cancel"] });
      await actions.create("Box");
      await actions.create("Box");
      expect(asked).toMatchObject([
        { kind: "taken", purpose: "new", name: "Box", kept: "Box (2)" },
      ]);
      expect(await names(store)).toEqual(["Box (2)", "Box"]);
      await actions.create("Box");
      expect(await names(store)).toEqual(["Box", "Box (2)"]);
      expect((await store.list()).map(({ id }) => id)).toEqual(["id-3", "id-2"]);
      await expect(actions.create("Box")).resolves.toBe(false);
      expect(await store.list()).toHaveLength(2);
    });

    it("stops when the names can't be listed", async () => {
      const { storage, actions, design } = await started();
      storage.refuse("SecurityError");
      await expect(actions.create("Box")).resolves.toBe(false);
      expect(design.state().problem).toMatch(/blocks storage/);
    });

    it("resolves to false when the design can't be saved", async () => {
      const { storage, actions, design } = await started();
      storage.refuse("QuotaExceededError", "writes");
      await expect(actions.create("Box")).resolves.toBe(false);
      expect(design.state().id).toBeUndefined();
      expect(design.state().problem).toMatch(/storage is full/);
    });
  });

  describe("open", () => {
    it("opens a saved design, clearing the last problem", async () => {
      const { design, actions, store, shown } = await started();
      const record = await store.save({ name: "Box", text: sized(4) });
      design.report("old news");
      await actions.open(record.id);
      expect(shown.at(-1)).toEqual({ size: 4 });
      expect(design.state()).toMatchObject({ id: record.id, name: "Box", problem: undefined });
    });

    it("shows why a design can't be opened", async () => {
      const { design, actions, store } = await started();
      const record = await store.save({ name: "Box", text: "{}" });
      await actions.open(record.id);
      expect(design.state().problem).toBe("Could not open “Box”: That isn’t a thing.");
      await actions.open("gone");
      expect(design.state().problem).toMatch(/no longer saved/);
      expect(design.state().id).toBeUndefined();
    });

    it("asks before losing changes", async () => {
      const { design, actions, store } = await started({ unsaved: ["cancel"] });
      const record = await store.save({ name: "Box", text: sized(4) });
      design.change({ size: 2 });
      await actions.open(record.id);
      expect(design.state().id).toBeUndefined();
    });

    it("saves changes first with autosave on, without asking", async () => {
      const { design, actions, store, asked } = await started();
      await actions.create("Box");
      const other = await store.save({ name: "Lid", text: sized(4) });
      actions.setAutosave(true);
      design.change({ size: 2 });
      await actions.open(other.id);
      expect(asked).toEqual([]);
      await expect(store.load("id-1")).resolves.toMatchObject({ text: sized(2) });
    });
  });

  describe("save", () => {
    it("saves a named design's changes", async () => {
      const { design, actions, store } = await started();
      await actions.create("Box");
      design.change({ size: 2 });
      await actions.save();
      expect(unsaved(design.state())).toBe(false);
      await expect(store.load("id-1")).resolves.toMatchObject({ text: sized(2), version: 2 });
    });

    it("asks for an untitled design's name, offering the app's suggestion", async () => {
      const app = { ...APP, suggestName: ({ size }: Thing): string => `Size ${size}` };
      const { design, actions, asked } = await started({ name: ["Box"] }, app);
      design.change({ size: 2 });
      await actions.save();
      expect(asked).toMatchObject([{ kind: "name", name: "Size 2" }]);
      expect(design.state()).toMatchObject({ name: "Box", saved: sized(2) });
    });
  });

  describe("saveAs", () => {
    it("saves a copy and opens it, the original keeping its last saved state", async () => {
      const { design, actions, store } = await started();
      await actions.create("Box");
      design.change({ size: 2 });
      await actions.saveAs("Copy");
      expect(design.state()).toMatchObject({ id: "id-2", name: "Copy", saved: sized(2) });
      await expect(store.load("id-1")).resolves.toMatchObject({ text: sized(1) });
    });

    it("replaces a design with the name or keeps both", async () => {
      const { actions, store, asked } = await started({ taken: ["replace", "keep", "cancel"] });
      await actions.create("Box");
      await actions.saveAs("Box");
      expect(asked).toMatchObject([{ kind: "taken", purpose: "saveAs" }]);
      expect(await names(store)).toEqual(["Box"]);
      await actions.saveAs("Box");
      expect(await names(store)).toEqual(["Box (2)", "Box"]);
      await actions.saveAs("Box");
      expect(await store.list()).toHaveLength(2);
    });

    it("shows a store's refusal", async () => {
      const { storage, design, actions } = await started();
      storage.refuse("QuotaExceededError", "writes");
      await actions.saveAs("Copy");
      expect(design.state().problem).toMatch(/storage is full/);
      expect(design.state().id).toBeUndefined();
    });
  });

  describe("replacing", () => {
    it("keeps the design it would replace when the write fails", async () => {
      const failing = new Set<Write>();
      const { design, actions, store } = await started(
        { taken: ["replace", "replace", "replace"] },
        APP,
        refusing(failing),
      );
      await store.save({ name: "Lid", text: sized(9) });
      await actions.create("Box");
      failing.add("save").add("rename");
      await actions.rename("Lid");
      await actions.saveAs("Lid");
      await actions.create("Lid");
      expect(design.state()).toMatchObject({ name: "Box", problem: "Storage is full." });
      expect([...(await names(store))].sort()).toEqual(["Box", "Lid"]);
    });

    it("keeps both when the replaced design can't be removed after the write", async () => {
      const failing = new Set<Write>(["remove"]);
      const { design, actions, store } = await started(
        { taken: ["replace"] },
        APP,
        refusing(failing),
      );
      await store.save({ name: "Lid", text: sized(9) });
      await actions.saveAs("Lid");
      expect(design.state()).toMatchObject({
        id: "id-2",
        name: "Lid",
        problem: "Storage is full.",
      });
      expect(await names(store)).toEqual(["Lid", "Lid"]);
    });
  });

  describe("rename", () => {
    it("renames the open design", async () => {
      const { design, actions, store } = await started();
      await actions.create("Box");
      await actions.rename("Chest");
      expect(design.state().name).toBe("Chest");
      expect(await names(store)).toEqual(["Chest"]);
      await actions.rename("Chest");
      expect(await names(store)).toEqual(["Chest"]);
    });

    it("waits for a save under way, so the save doesn't undo the new name", async () => {
      const { design, actions, store } = await started({}, APP, slowSaves);
      await actions.create("Box");
      design.change({ size: 2 });
      const saving = actions.save();
      await actions.rename("Lid");
      await saving;
      expect(await names(store)).toEqual(["Lid"]);
      expect(design.state()).toMatchObject({ name: "Lid", saved: sized(2) });
    });

    it("leaves the design's own name out when numbering a name that's taken", async () => {
      const { design, actions, asked } = await started({ taken: ["keep"] });
      await actions.create("Box");
      await actions.create("Box (2)");
      await actions.rename("Box");
      expect(asked).toMatchObject([{ kind: "taken", purpose: "rename", kept: "Box (2)" }]);
      expect(design.state().name).toBe("Box (2)");
    });

    it("saves an untitled design under the name", async () => {
      const { design, actions, store } = await started();
      await actions.rename("Box");
      expect(design.state()).toMatchObject({ id: "id-1", name: "Box" });
      expect(await names(store)).toEqual(["Box"]);
    });

    it("replaces a design with the name, keeps both, or stops", async () => {
      const { design, actions, store, asked } = await started({
        taken: ["replace", "keep", "cancel"],
      });
      await store.save({ name: "Lid", text: sized(9) });
      await store.save({ name: "Top", text: sized(9) });
      await actions.create("Box");
      await actions.rename("Lid");
      expect(asked).toMatchObject([{ kind: "taken", purpose: "rename", kept: "Lid (2)" }]);
      expect([...(await names(store))].sort()).toEqual(["Lid", "Top"]);
      await actions.rename("Top");
      expect(design.state().name).toBe("Top (2)");
      await actions.rename("Top");
      expect(design.state().name).toBe("Top (2)");
    });
  });

  describe("remove", () => {
    it("deletes another design, leaving the open one", async () => {
      const { design, actions, store } = await started();
      const other = await store.save({ name: "Lid", text: sized(9) });
      await actions.create("Box");
      await actions.remove(other.id);
      expect(await names(store)).toEqual(["Box"]);
      expect(design.state().name).toBe("Box");
    });

    it("deletes the open design and goes back to the defaults, asking before losing changes", async () => {
      const { design, actions, store, shown } = await started({ unsaved: ["cancel", "discard"] });
      await actions.create("Box");
      design.change({ size: 3 });
      await actions.remove("id-1");
      expect(await names(store)).toEqual(["Box"]);
      await actions.remove("id-1");
      expect(await store.list()).toEqual([]);
      expect(design.state()).toMatchObject({ id: undefined, name: "Untitled", saved: sized(1) });
      expect(shown.at(-1)).toEqual(APP.defaults);
    });
  });

  describe("list", () => {
    it("lists saved designs, or gives undefined when it can't", async () => {
      const { storage, actions, store } = await started();
      await store.save({ name: "Box", text: sized(1) });
      expect((await actions.list())?.map(({ name }) => name)).toEqual(["Box"]);
      storage.refuse("SecurityError");
      await expect(actions.list()).resolves.toBeUndefined();
    });
  });

  describe("openFile", () => {
    it("saves a design file under its name and opens it", async () => {
      const { design, actions, store } = await started();
      await actions.openFile(JSON.stringify({ size: 6 }, null, 2), "Box.json");
      expect(design.state()).toMatchObject({ id: "id-1", name: "Box", saved: sized(6) });
      await expect(store.load("id-1")).resolves.toMatchObject({ text: sized(6) });
    });

    it("opens the saved design when it is the same, and numbers a different one", async () => {
      const { design, actions, store } = await started();
      const box = await store.save({ name: "Box", text: sized(6) });
      await actions.openFile(sized(6), "Box.json");
      expect(design.state().id).toBe(box.id);
      expect(await store.list()).toHaveLength(1);
      await actions.openFile(sized(7), "Box.json");
      expect(design.state().name).toBe("Box (2)");
    });

    it("shows why a file can't be opened, and asks before losing changes", async () => {
      const { design, actions, store } = await started({ unsaved: ["cancel"] });
      await actions.openFile("nope", "Box.json");
      expect(design.state().problem).toMatch(/^Could not open Box\.json: /);
      design.change({ size: 2 });
      await actions.openFile(sized(6), "Box.json");
      expect(await store.list()).toEqual([]);
    });
  });
});
