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
   * give the first call's promise.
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

/** The actions on the open design and the store it is kept in. */
export function designActions<D>(design: OpenDesign<D>): DesignActionSet<D> {
  const { app, store } = design;
  const { codec } = app;

  const parseOrReport = (text: string, label: string): D | undefined => {
    try {
      return codec.parse(text);
    } catch (err) {
      if (!(err instanceof Error)) throw err;
      design.report(`Could not open ${label}: ${err.message}`);
      return undefined;
    }
  };

  const resolveName = async (
    purpose: NamePurpose,
    name: string,
    own: string | undefined,
  ): Promise<ResolvedName | undefined> => {
    const records = await design.run(() => store.list());
    if (records === undefined) return undefined;
    const others = records.filter((record) => record.id !== own);
    const taken = others.find((record) => record.name === name);
    if (taken === undefined) return { name, replace: undefined };
    const kept = uniqueName(
      name,
      others.map((record) => record.name),
    );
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
  };

  const removeReplaced = async ({ replace }: ResolvedName): Promise<void> => {
    if (replace !== undefined) await design.run(() => store.remove(replace));
  };

  const saveAs = async (name: string): Promise<boolean> => {
    const named = await resolveName("saveAs", name, undefined);
    if (named === undefined) return false;
    const saved = await design.run(async () => {
      const text = design.state().current;
      design.adopt(await store.save({ name: named.name, text }), text);
      return true;
    });
    if (saved !== true) return false;
    await removeReplaced(named);
    return true;
  };

  const save = async (): Promise<boolean> => {
    if (design.state().id !== undefined) return design.write();
    const name = await design.ask<string | undefined>((answer) => ({
      kind: "name",
      name: design.suggestion(),
      answer,
    }));
    return name !== undefined && saveAs(name);
  };

  const guard = async (): Promise<boolean> => {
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
        return save();
      case "discard":
        return true;
      case "cancel":
        return false;
    }
  };

  const clearingProblem =
    <A extends ReadonlyArray<unknown>, R>(action: (...args: A) => Promise<R>) =>
    (...args: A): Promise<R> => {
      design.report(undefined);
      return action(...args);
    };

  const start = async (): Promise<void> => {
    const opened = await design.run(async () => {
      const remembered = design.remembered();
      const record = (await store.list()).find(({ id }) => id === remembered);
      if (record === undefined) return false;
      const stored = await store.load(record.id);
      const document = parseOrReport(stored.text, `“${stored.name}”`);
      if (document === undefined) return false;
      design.show(document, stored);
      return true;
    });
    if (opened !== true) design.show(app.defaults, undefined);
    design.ready();
  };
  let starting: Promise<void> | undefined;

  const actions: DesignActions<D> = {
    guard: clearingProblem(guard),
    create: clearingProblem(async (name: string, document: D = app.blank ?? app.defaults) => {
      const named = await resolveName("new", name, undefined);
      if (named === undefined) return false;
      const created = await design.run(async () => {
        const text = codec.serialize(document);
        design.show(document, await store.save({ name: named.name, text }));
        return true;
      });
      if (created !== true) return false;
      await removeReplaced(named);
      return true;
    }),
    open: clearingProblem(async (id: string) => {
      if (!(await guard())) return;
      await design.run(async () => {
        const stored = await store.load(id);
        const document = parseOrReport(stored.text, `“${stored.name}”`);
        if (document !== undefined) design.show(document, stored);
      });
    }),
    save: clearingProblem(async () => {
      await save();
    }),
    saveAs: clearingProblem(async (name: string) => {
      await saveAs(name);
    }),
    rename: clearingProblem(async (name: string) => {
      const { id } = design.state();
      if (id === undefined) {
        await saveAs(name);
        return;
      }
      if (name === design.state().name) return;
      const named = await resolveName("rename", name, id);
      if (named === undefined) return;
      const renamed = await design.run(async () => {
        await design.flush();
        await store.rename(id, named.name);
        design.renamed(named.name);
        return true;
      });
      if (renamed === true) await removeReplaced(named);
    }),
    remove: clearingProblem(async (id: string) => {
      const open = id === design.state().id;
      if (open && !(await guard())) return;
      await design.run(async () => {
        await store.remove(id);
        if (open) design.show(app.defaults, undefined);
      });
    }),
    setAutosave: design.setAutosave,
    list: () => design.run(() => store.list()),
    openFile: clearingProblem(async (text: string, fileName: string) => {
      const document = parseOrReport(text, fileName);
      if (document === undefined || !(await guard())) return;
      const normalized = codec.serialize(document);
      const name = fileBase(fileName);
      await design.run(async () => {
        const records = await store.list();
        const match = records.find((record) => record.name === name);
        const same = match !== undefined && (await store.load(match.id)).text === normalized;
        const toOpen =
          match !== undefined && same
            ? match
            : await store.save({
                name: uniqueName(
                  name,
                  records.map((saved) => saved.name),
                ),
                text: normalized,
              });
        design.show(document, toOpen);
      });
    }),
  };
  return { actions, start: () => (starting ??= start()) };
}
