import type { DesignApp } from "../app/designApp";
import { attempt } from "../attempt";
import { uniqueName } from "../names/uniqueName";
import type { Preferences } from "../preferences/preferences";
import type { DesignStore } from "../store/designStore";
import { StoreError } from "../store/storeError";
import type { OpenAction } from "./openState";
import type { OpenState } from "./openState";
import { initialState } from "./openState";
import { openReducer } from "./openState";
import { UNTITLED } from "./openState";
import { unsaved } from "./openState";
import type { Question } from "./question";

/** How long changes must pause before autosave saves them, so a slider's drag saves once. */
export const SAVE_PAUSE_MS = 400;

/** What the open design is kept in. */
export interface OpenDesignConfig<D> {
  readonly app: DesignApp<D>;
  readonly store: DesignStore;
  readonly preferences: Preferences;
}

/**
 * The open design, kept in step with the app's document and the store: what is saved, what has
 * changed, autosave, and the question waiting for the user. Saves run one at a time.
 */
export interface OpenDesign<D> {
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
  readonly show: (
    document: D,
    saved: { readonly id: string; readonly name: string } | undefined,
  ) => void;
  /**
   * Makes the document open now the saved design with this id and name, saved with this text, as
   * Save as does: saves still to come for the design open before are dropped.
   */
  readonly adopt: (saved: { readonly id: string; readonly name: string }, text: string) => void;
  /** The id of the design open on the last visit, or undefined when none is remembered. */
  readonly remembered: () => string | undefined;
  /** The name an untitled design is saved under: the app's suggestion, or "Untitled". */
  readonly suggestion: () => string;
  /** Marks the design to start from as opened, letting autosave begin. */
  readonly ready: () => void;
  /**
   * Saves the open design's changes now, after any save under way. An untitled design is saved
   * under the app's suggested name, or "Untitled", numbered if it is taken. Resolves to whether
   * the changes were saved.
   */
  readonly write: () => Promise<boolean>;
  /** With autosave on, saves any change now; either way, waits for saves under way. */
  readonly flush: () => Promise<void>;
  /** Turns autosave on or off, and remembers it. */
  readonly setAutosave: (on: boolean) => void;
  /** Notes the open design's new name. */
  readonly renamed: (name: string) => void;
  /** Shows a problem, or clears it with undefined. */
  readonly report: (problem: string | undefined) => void;
  /** Makes an action that clears the problem shown before it runs `act`. */
  readonly action: <A extends ReadonlyArray<unknown>, R>(
    act: (...args: A) => Promise<R>,
  ) => (...args: A) => Promise<R>;
  /** Runs work on the store, showing a `StoreError` as the problem and giving undefined for it. */
  readonly run: <T>(work: () => Promise<T>) => Promise<T | undefined>;
  /** Asks the question `make` builds, resolving to its answer. */
  readonly ask: <A>(make: (answer: (reply: A) => void) => Question) => Promise<A>;
}

/** The open design of an app, starting untitled with the app's defaults. */
export function openDesign<D>({ app, store, preferences }: OpenDesignConfig<D>): OpenDesign<D> {
  const listeners = new Set<() => void>();
  const displays = new Set<(document: D) => void>();
  let state = initialState(app.codec.serialize(app.defaults), false);
  let latest = app.defaults;
  let generation = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let writes: Promise<boolean> = Promise.resolve(true);

  const dispatch = (action: OpenAction): void => {
    state = openReducer(state, action);
    for (const listener of listeners) listener();
  };
  const reportStoreError = (err: unknown): void => {
    if (!(err instanceof StoreError)) throw err;
    dispatch({ type: "problem", problem: err.message });
  };
  const accessPreferences = (change: () => void): void => {
    const result = attempt(change, StoreError);
    if (result instanceof StoreError) reportStoreError(result);
  };
  const setWaiting = (waiting: boolean): void => {
    if (state.waiting !== waiting) dispatch({ type: "waiting", waiting });
  };
  const stopTimer = (): void => {
    clearTimeout(timer);
    timer = undefined;
    setWaiting(false);
  };

  const remember = (id: string | undefined): void => {
    accessPreferences(() => {
      preferences.setOpenId(id);
    });
  };
  const suggestion = (): string => app.suggestName?.(latest) ?? UNTITLED;
  const dropPendingSaves = (): void => {
    stopTimer();
    generation += 1;
  };

  const persist = async (writeGeneration: number, text: string): Promise<boolean> => {
    if (writeGeneration !== generation || text === state.saved) return true;
    dispatch({ type: "writing", by: 1 });
    try {
      const { id } = state;
      const name =
        id === undefined
          ? uniqueName(
              suggestion(),
              (await store.list()).map((record) => record.name),
            )
          : state.name;
      const record = await store.save({ id, name, text });
      if (writeGeneration === generation) {
        dispatch({ type: "saved", id: record.id, name: record.name, text });
        remember(record.id);
      }
      return true;
    } catch (err) {
      reportStoreError(err);
      return false;
    } finally {
      dispatch({ type: "writing", by: -1 });
    }
  };

  const write = (): Promise<boolean> => {
    stopTimer();
    const writeGeneration = generation;
    const text = state.current;
    writes = writes.then(() => persist(writeGeneration, text));
    return writes;
  };

  const schedule = (): void => {
    clearTimeout(timer);
    timer = undefined;
    if (!state.ready || !state.autosave || !unsaved(state)) {
      setWaiting(false);
      return;
    }
    timer = setTimeout(() => {
      void write();
    }, SAVE_PAUSE_MS);
    setWaiting(true);
  };

  accessPreferences(() => {
    dispatch({ type: "autosave", on: preferences.autosave() });
  });

  return {
    app,
    store,
    state: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    onShow: (display) => {
      displays.add(display);
      return () => {
        displays.delete(display);
      };
    },
    change: (document): void => {
      latest = document;
      const text = app.codec.serialize(document);
      if (text !== state.current) dispatch({ type: "changed", text });
      schedule();
    },
    show: (document, saved): void => {
      dropPendingSaves();
      latest = document;
      dispatch({
        type: "opened",
        id: saved?.id,
        name: saved?.name ?? UNTITLED,
        text: app.codec.serialize(document),
      });
      remember(saved?.id);
      for (const display of displays) display(document);
    },
    adopt: ({ id, name }, text): void => {
      dropPendingSaves();
      dispatch({ type: "saved", id, name, text });
      remember(id);
    },
    remembered: (): string | undefined => {
      const id = attempt(() => preferences.openId(), StoreError);
      if (!(id instanceof StoreError)) return id;
      reportStoreError(id);
      return undefined;
    },
    suggestion,
    ready: (): void => {
      dispatch({ type: "ready" });
      schedule();
    },
    write,
    flush: async (): Promise<void> => {
      if (state.autosave) await write();
      else await writes;
    },
    setAutosave: (on): void => {
      accessPreferences(() => {
        preferences.setAutosave(on);
      });
      dispatch({ type: "autosave", on });
      schedule();
    },
    renamed: (name): void => {
      dispatch({ type: "renamed", name });
    },
    report: (problem): void => {
      dispatch({ type: "problem", problem });
    },
    action:
      <A extends ReadonlyArray<unknown>, R>(act: (...args: A) => Promise<R>) =>
      (...args: A): Promise<R> => {
        dispatch({ type: "problem", problem: undefined });
        return act(...args);
      },
    run: async <T>(work: () => Promise<T>): Promise<T | undefined> => {
      try {
        return await work();
      } catch (err) {
        reportStoreError(err);
        return undefined;
      }
    },
    ask: <A>(make: (answer: (reply: A) => void) => Question) =>
      new Promise<A>((resolve) => {
        const question = make((reply) => {
          if (state.question !== question) return;
          dispatch({ type: "asked", question: undefined });
          resolve(reply);
        });
        dispatch({ type: "asked", question });
      }),
  };
}
