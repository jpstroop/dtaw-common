import type { DesignApp } from "../app/designApp";
import { uniqueName } from "../name/uniqueName";
import type { Preferences } from "../preference/preferences";
import type { DesignRecord } from "../store/designStore";
import type { DesignStore } from "../store/designStore";
import { listeners } from "./listeners";
import type { OpenAction } from "./openState";
import type { OpenState } from "./openState";
import { initialState } from "./openState";
import { openReducer } from "./openState";
import { UNTITLED } from "./openState";
import type { Problems } from "./problems";
import { problems } from "./problems";
import type { Ask } from "./questions";
import { questions } from "./questions";
import type { Saving } from "./saving";
import type { SavingConfig } from "./saving";
import { saving } from "./saving";

/** What the open design is kept in. */
export interface OpenDesignConfig<D> {
  readonly app: DesignApp<D>;
  readonly store: DesignStore;
  readonly preferences: Preferences;
}

/** A saved design's id and name. */
type Saved = Pick<DesignRecord, "id" | "name">;

/**
 * The open design, kept in step with the app's document and the store: what is saved, what has
 * changed, autosave, and the question waiting for the user. Saves run one at a time; an untitled
 * design is saved under the app's suggested name, or "Untitled", numbered if it is taken.
 */
export interface OpenDesign<D> extends Omit<Problems, "runSync">, Pick<Saving, "write" | "flush"> {
  readonly app: DesignApp<D>;
  readonly store: DesignStore;
  /** What is known about the open design now; a new object after each change. */
  readonly state: () => OpenState;
  /** Calls `listener` after each change, until the returned function is called. */
  readonly subscribe: (listener: () => void) => () => void;
  /**
   * Calls `display` with each document opened from now on, to show it in the app, until the
   * returned function is called.
   */
  readonly onShow: (display: (document: D) => void) => () => void;
  /** Notes the app's document as it is now, saving it once changes pause when autosave is on. */
  readonly change: (document: D) => void;
  /**
   * Opens a document in the app: a saved design with this id and name, or an untitled one when
   * `saved` is undefined, and remembers which is open.
   */
  readonly show: (document: D, saved: Saved | undefined) => void;
  /**
   * Makes the document open now the saved design with this id and name, saved with this text, as
   * Save as does: saves still to come for the design open before are dropped.
   */
  readonly adopt: (saved: Saved, text: string) => void;
  /** The id of the design open on the last visit, or undefined when none is remembered. */
  readonly remembered: () => string | undefined;
  /** The name an untitled design is saved under: the app's suggestion, or "Untitled". */
  readonly suggestion: () => string;
  /** Marks the design to start from as opened, letting autosave begin. */
  readonly ready: () => void;
  /** Turns autosave on or off, and remembers it. */
  readonly setAutosave: (on: boolean) => void;
  /** Notes the open design's new name. */
  readonly renamed: (name: string) => void;
  /** Asks the question `make` builds, resolving to its answer. */
  readonly ask: Ask;
}

interface StoreSaveConfig {
  readonly store: DesignStore;
  readonly state: () => OpenState;
  readonly dispatch: (action: OpenAction) => void;
  readonly run: Problems["run"];
  readonly suggestion: () => string;
  readonly remember: (id: string) => void;
}

function storeSave({
  store,
  state,
  dispatch,
  run,
  suggestion,
  remember,
}: StoreSaveConfig): SavingConfig["save"] {
  return async (text, current) =>
    (await run(async () => {
      const { id, name } = state();
      const named = id === undefined ? uniqueName(suggestion(), await store.list()) : name;
      const record = await store.save({ id, name: named, text });
      if (current()) {
        dispatch({ type: "saved", id: record.id, name: record.name, text });
        remember(record.id);
      }
      return true;
    })) === true;
}

/** The open design of an app, starting untitled with the app's defaults. */
export function openDesign<D>({ app, store, preferences }: OpenDesignConfig<D>): OpenDesign<D> {
  const changes = listeners<undefined>();
  const displays = listeners<D>();
  let state = initialState(app.codec.serialize(app.defaults), false);
  let latest = app.defaults;
  const dispatch = (action: OpenAction): void => {
    state = openReducer(state, action);
    changes.notify(undefined);
  };
  const shown = problems((problem) => {
    dispatch({ type: "problem", problem });
  });
  const remember = (id: string | undefined): void => {
    shown.runSync(() => {
      preferences.setOpenId(id);
    });
  };
  const suggestion = (): string => app.suggestName?.(latest) ?? UNTITLED;
  const saves = saving({
    state: () => state,
    dispatch,
    save: storeSave({ store, state: () => state, dispatch, run: shown.run, suggestion, remember }),
  });
  shown.runSync(() => {
    dispatch({ type: "autosave", on: preferences.autosave() });
  });

  return {
    app,
    store,
    state: () => state,
    subscribe: changes.add,
    onShow: displays.add,
    change: (document): void => {
      latest = document;
      const text = app.codec.serialize(document);
      if (text !== state.current) dispatch({ type: "changed", text });
      saves.schedule();
    },
    show: (document, saved): void => {
      saves.dropPending();
      latest = document;
      const text = app.codec.serialize(document);
      dispatch({ type: "opened", id: saved?.id, name: saved?.name ?? UNTITLED, text });
      remember(saved?.id);
      displays.notify(document);
    },
    adopt: ({ id, name }, text): void => {
      saves.dropPending();
      dispatch({ type: "saved", id, name, text });
      remember(id);
    },
    remembered: () => shown.runSync(() => preferences.openId()),
    suggestion,
    ready: (): void => {
      dispatch({ type: "ready" });
      saves.schedule();
    },
    write: saves.write,
    flush: saves.flush,
    setAutosave: (on): void => {
      shown.runSync(() => {
        preferences.setAutosave(on);
      });
      dispatch({ type: "autosave", on });
      saves.schedule();
    },
    renamed: (name): void => {
      dispatch({ type: "renamed", name });
    },
    report: shown.report,
    action: shown.action,
    run: shown.run,
    ask: questions(
      () => state.question,
      (question) => {
        dispatch({ type: "asked", question });
      },
    ),
  };
}
