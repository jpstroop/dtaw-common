import type { Words } from "../app/words";
import type { BrowserStorage } from "../store/browserStorage";
import { guarded } from "../store/browserStorage";

const ON = "on";

/**
 * What the browser remembers between visits: whether autosave is on, and which design was open.
 * Each call throws a `StoreError` when storage refuses it.
 */
export interface Preferences {
  /** Whether autosave is on; off unless it has been turned on. */
  readonly autosave: () => boolean;
  readonly setAutosave: (on: boolean) => void;
  /** The id of the design last open, or undefined when none is remembered. */
  readonly openId: () => string | undefined;
  /** Remembers the design open now, or forgets it with undefined. */
  readonly setOpenId: (id: string | undefined) => void;
}

/** The key of the autosave setting in a namespace. */
export function autosaveKey(namespace: string): string {
  return `${namespace}:autosave`;
}

/** The key of the open design's id in a namespace. */
export function openKey(namespace: string): string {
  return `${namespace}:open`;
}

/** Preferences kept in the browser's storage, under the namespace's keys. */
export function browserPreferences(
  storage: BrowserStorage,
  { namespace, words }: { readonly namespace: string; readonly words: Words },
): Preferences {
  const write = (key: string, value: string | undefined): void => {
    guarded(words, () => {
      if (value === undefined) storage.removeItem(key);
      else storage.setItem(key, value);
    });
  };
  return {
    autosave: () => guarded(words, () => storage.getItem(autosaveKey(namespace))) === ON,
    setAutosave: (on): void => {
      write(autosaveKey(namespace), on ? ON : undefined);
    },
    openId: () => guarded(words, () => storage.getItem(openKey(namespace))) ?? undefined,
    setOpenId: (id): void => {
      write(openKey(namespace), id);
    },
  };
}
