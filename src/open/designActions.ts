import { DocumentError } from "../app/documentError";
import { attempt } from "../attempt";
import { uniqueName } from "../names/uniqueName";
import type { DesignRecord } from "../store/designStore";
import type { OpenDesign } from "./openDesign";
import { unsaved } from "./openState";
import type { NamePurpose } from "./question";
import type { TakenAnswer } from "./question";
import type { UnsavedAnswer } from "./question";

/**
 * What can be done with the app's designs, whose documents are of type `D`. Each action clears the
 * problem shown before it, and shows a store's failure as the problem instead of rejecting. Actions
 * that would lose unsaved changes ask first, except `create`, which leaves that to `guard`, and a
 * name another design has asks whether to replace it or keep both.
 */
export interface DesignActions<D> {
  /**
   * Asks what to do with the open design's unsaved changes before they would be lost: Save, Don't
   * save or Cancel. Resolves to whether to go on, true at once when there are none.
   */
  readonly guard: () => Promise<boolean>;
  /**
   * Saves a document, or the app's blank document when left out, as a new design with this name,
   * and opens it. Any unsaved changes to the open design are lost: call `guard` first. Resolves to
   * whether it created the design: false when the user cancels at a name that is taken, or when
   * the design can't be saved.
   */
  readonly create: (name: string, document?: D) => Promise<boolean>;
  /** Opens the saved design with this id. */
  readonly open: (id: string) => Promise<void>;
  /** Saves the open design's changes; an untitled design asks for a name, as Save as does. */
  readonly save: () => Promise<void>;
  /**
   * Saves the open design as a new design with this name and opens it. The design open before
   * keeps its last saved state.
   */
  readonly saveAs: (name: string) => Promise<void>;
  /** Renames the open design; an untitled design is saved under the name instead. */
  readonly rename: (name: string) => Promise<void>;
  /** Deletes a saved design; deleting the open one goes back to the defaults, untitled. */
  readonly remove: (id: string) => Promise<void>;
  /** Turns autosave on or off. */
  readonly setAutosave: (on: boolean) => void;
  /** Every saved design, the most recently saved first, or undefined when they can't be listed. */
  readonly list: () => Promise<ReadonlyArray<DesignRecord> | undefined>;
  /**
   * Opens a file of one design: the saved design of the same name and document when there is one,
   * or else a new design named after the file, numbered if the name is taken.
   */
  readonly openFile: (text: string, fileName: string) => Promise<void>;
}

/** The actions on the open design, and the start-up that opens the design to begin with. */
export interface DesignActionSet<D> {
  readonly actions: DesignActions<D>;
  /**
   * Opens the design open on the last visit, or the defaults untitled. It runs once: later calls
   * give the first call's promise. Should a bug stop it, the defaults are opened and the design
   * made ready before the error is thrown, and later calls resolve at once.
   */
  readonly start: () => Promise<void>;
}

interface ResolvedName {
  readonly name: string;
  readonly replace: string | undefined;
}

/** The base of a file's name, without its extension. */
export function fileBase(fileName: string): string {
  return fileName.replace(/(.)\.[^.]*$/, "$1");
}

function parseOrReport<D>(design: OpenDesign<D>, text: string, label: string): D | undefined {
  const parsed = attempt(() => design.app.codec.parse(text), DocumentError);
  if (!(parsed instanceof DocumentError)) return parsed;
  design.report(`Could not open ${label}: ${parsed.message}`);
  return undefined;
}

async function openStored<D>(design: OpenDesign<D>, id: string): Promise<boolean> {
  const stored = await design.store.load(id);
  const document = parseOrReport(design, stored.text, `“${stored.name}”`);
  if (document === undefined) return false;
  design.show(document, stored);
  return true;
}

async function resolveName<D>(
  design: OpenDesign<D>,
  purpose: NamePurpose,
  name: string,
  own: string | undefined,
): Promise<ResolvedName | undefined> {
  const records = await design.run(() => design.store.list());
  if (records === undefined) return undefined;
  const others = records.filter((record) => record.id !== own);
  const taken = others.find((record) => record.name === name);
  if (taken === undefined) return { name, replace: undefined };
  const kept = uniqueName(name, others);
  const reply = await design.ask<TakenAnswer>((answer) => ({
    kind: "taken",
    purpose,
    name,
    kept,
    answer,
  }));
  switch (reply) {
    case "replace":
      return { name, replace: taken.id };
    case "keep":
      return { name: kept, replace: undefined };
    case "cancel":
      return undefined;
  }
}

async function removeReplaced<D>(design: OpenDesign<D>, { replace }: ResolvedName): Promise<void> {
  if (replace !== undefined) await design.run(() => design.store.remove(replace));
}

async function saveAs<D>(design: OpenDesign<D>, name: string): Promise<boolean> {
  const named = await resolveName(design, "saveAs", name, undefined);
  if (named === undefined) return false;
  const saved = await design.run(async () => {
    const text = design.state().current;
    design.adopt(await design.store.save({ name: named.name, text }), text);
    return true;
  });
  if (saved !== true) return false;
  await removeReplaced(design, named);
  return true;
}

async function save<D>(design: OpenDesign<D>): Promise<boolean> {
  if (design.state().id !== undefined) return design.write();
  const name = await design.ask<string | undefined>((answer) => ({
    kind: "name",
    name: design.suggestion(),
    answer,
  }));
  return name !== undefined && saveAs(design, name);
}

async function guard<D>(design: OpenDesign<D>): Promise<boolean> {
  await design.flush();
  const state = design.state();
  if (!unsaved(state)) return true;
  const reply = await design.ask<UnsavedAnswer>((answer) => ({
    kind: "unsaved",
    name: state.name,
    answer,
  }));
  switch (reply) {
    case "save":
      return save(design);
    case "discard":
      return true;
    case "cancel":
      return false;
  }
}

async function start<D>(design: OpenDesign<D>): Promise<void> {
  let opened: boolean | undefined;
  try {
    opened = await design.run(async () => {
      const remembered = design.remembered();
      const record = (await design.store.list()).find(({ id }) => id === remembered);
      return record !== undefined && openStored(design, record.id);
    });
  } finally {
    if (opened !== true) design.show(design.app.defaults, undefined);
    design.ready();
  }
}

async function create<D>(design: OpenDesign<D>, name: string, document: D): Promise<boolean> {
  const named = await resolveName(design, "new", name, undefined);
  if (named === undefined) return false;
  const created = await design.run(async () => {
    const text = design.app.codec.serialize(document);
    design.show(document, await design.store.save({ name: named.name, text }));
    return true;
  });
  if (created !== true) return false;
  await removeReplaced(design, named);
  return true;
}

async function rename<D>(design: OpenDesign<D>, name: string): Promise<void> {
  const { id } = design.state();
  if (id === undefined) {
    await saveAs(design, name);
    return;
  }
  if (name === design.state().name) return;
  const named = await resolveName(design, "rename", name, id);
  if (named === undefined) return;
  const renamed = await design.run(async () => {
    await design.flush();
    await design.store.rename(id, named.name);
    design.renamed(named.name);
    return true;
  });
  if (renamed === true) await removeReplaced(design, named);
}

async function remove<D>(design: OpenDesign<D>, id: string): Promise<void> {
  const open = id === design.state().id;
  if (open && !(await guard(design))) return;
  await design.run(async () => {
    await design.store.remove(id);
    if (open) design.show(design.app.defaults, undefined);
  });
}

async function openFile<D>(design: OpenDesign<D>, text: string, fileName: string): Promise<void> {
  const document = parseOrReport(design, text, fileName);
  if (document === undefined || !(await guard(design))) return;
  const { store } = design;
  const normalized = design.app.codec.serialize(document);
  const name = fileBase(fileName);
  await design.run(async () => {
    const records = await store.list();
    const match = records.find((record) => record.name === name);
    const same = match !== undefined && (await store.load(match.id)).text === normalized;
    const toOpen =
      match !== undefined && same
        ? match
        : await store.save({ name: uniqueName(name, records), text: normalized });
    design.show(document, toOpen);
  });
}

/** The actions on the open design and the store it is kept in. */
export function designActions<D>(design: OpenDesign<D>): DesignActionSet<D> {
  const { app } = design;
  let starting: Promise<void> | undefined;
  return {
    actions: {
      guard: design.action(() => guard(design)),
      create: design.action((name: string, document: D = app.blank ?? app.defaults) =>
        create(design, name, document),
      ),
      open: design.action(async (id: string) => {
        if (await guard(design)) await design.run(() => openStored(design, id));
      }),
      save: design.action(async () => {
        await save(design);
      }),
      saveAs: design.action(async (name: string) => {
        await saveAs(design, name);
      }),
      rename: design.action((name: string) => rename(design, name)),
      remove: design.action((id: string) => remove(design, id)),
      setAutosave: design.setAutosave,
      list: () => design.run(() => design.store.list()),
      openFile: design.action((text: string, fileName: string) => openFile(design, text, fileName)),
    },
    start: () =>
      (starting ??= start(design).catch((err: unknown) => {
        starting = Promise.resolve();
        throw err;
      })),
  };
}
