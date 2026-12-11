import type { OpenAction } from "./openState";
import type { OpenState } from "./openState";
import { unsaved } from "./openState";

/** How long changes must pause before autosave saves them, so a slider's drag saves once. */
export const SAVE_PAUSE_MS = 400;

/** What saving needs from the open design. */
export interface SavingConfig {
  readonly state: () => OpenState;
  readonly dispatch: (action: OpenAction) => void;
  /**
   * Saves the open design with this text, resolving to whether it was saved; `current` says
   * whether the design is still the one the save was for.
   */
  readonly save: (text: string, current: () => boolean) => Promise<boolean>;
}

/** The open design's saves, one at a time, and autosave's wait for changes to pause. */
export interface Saving {
  /**
   * Saves the open design's changes now, after any save under way, resolving to whether they
   * were saved. A bug in the save rejects this call only; later saves still run.
   */
  readonly write: () => Promise<boolean>;
  /** With autosave on, saves any change now; either way, waits for saves under way. */
  readonly flush: () => Promise<void>;
  /** Waits for changes to pause, then saves them, while the design is ready with autosave on. */
  readonly schedule: () => void;
  /** Drops any wait and any save still to come for the design open until now. */
  readonly dropPending: () => void;
}

/** Saving for an open design. */
export function saving({ state, dispatch, save }: SavingConfig): Saving {
  let generation = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let writes: Promise<boolean> = Promise.resolve(true);

  const setWaiting = (waiting: boolean): void => {
    if (state().waiting !== waiting) dispatch({ type: "waiting", waiting });
  };
  const stopTimer = (): void => {
    clearTimeout(timer);
    timer = undefined;
    setWaiting(false);
  };
  const persist = async (writeGeneration: number, text: string): Promise<boolean> => {
    if (writeGeneration !== generation || text === state().saved) return true;
    dispatch({ type: "writing", by: 1 });
    try {
      return await save(text, () => writeGeneration === generation);
    } finally {
      dispatch({ type: "writing", by: -1 });
    }
  };
  const write = (): Promise<boolean> => {
    stopTimer();
    const writeGeneration = generation;
    const text = state().current;
    const written = writes.then(() => persist(writeGeneration, text));
    writes = written.catch(() => false);
    return written;
  };

  return {
    write,
    flush: async (): Promise<void> => {
      if (state().autosave) await write();
      else await writes;
    },
    schedule: (): void => {
      clearTimeout(timer);
      timer = undefined;
      const now = state();
      if (!now.ready || !now.autosave || !unsaved(now)) {
        setWaiting(false);
        return;
      }
      timer = setTimeout(() => {
        void write();
      }, SAVE_PAUSE_MS);
      setWaiting(true);
    },
    dropPending: (): void => {
      stopTimer();
      generation += 1;
    },
  };
}
