import type { Words } from "../app/words";
import { attempt } from "../attempt";
import type { BrowserStorage } from "./browserStorage";
import { guarded } from "./browserStorage";
import type { DesignEntry } from "./designStore";
import type { DesignRecord } from "./designStore";
import type { DesignStore } from "./designStore";
import { savedTime } from "./savedTime";
import { StoreError } from "./storeError";

/** What a browser store needs besides its storage. */
export interface BrowserStoreOptions {
  /** The start of every key the store uses, such as "dovetail-designer". */
  readonly namespace: string;
  /** What the app calls its designs, for messages. */
  readonly words: Words;
  /** A new design's id; a random UUID when left out. */
  readonly newId?: (() => string) | undefined;
  /** The time now, as an ISO 8601 time; the clock's when left out. */
  readonly now?: (() => string) | undefined;
}

/** The key of the list of saved designs in a namespace. */
export function indexKey(namespace: string): string {
  return `${namespace}:index`;
}

/** The key of a saved design's document in a namespace. */
export function documentKey(namespace: string, id: string): string {
  return `${namespace}:design:${id}`;
}

function isRecord(value: unknown): value is DesignRecord {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "name" in value &&
    typeof value.name === "string" &&
    "saved" in value &&
    typeof value.saved === "string" &&
    savedTime(value.saved) !== undefined &&
    "version" in value &&
    typeof value.version === "number" &&
    "synced" in value &&
    typeof value.synced === "boolean"
  );
}

function isIndex(value: unknown): value is ReadonlyArray<DesignRecord> {
  return Array.isArray(value) && value.every(isRecord);
}

function settled<T>(run: () => T): Promise<T> {
  return new Promise((resolve) => {
    resolve(run());
  });
}

function writeDocument(
  storage: BrowserStorage,
  words: Words,
  key: string,
  text: string,
  listing: () => void,
): void {
  const previous = guarded(words, () => storage.getItem(key));
  guarded(words, () => {
    storage.setItem(key, text);
  });
  try {
    listing();
  } catch (err) {
    guarded(words, () => {
      if (previous === null) storage.removeItem(key);
      else storage.setItem(key, previous);
    });
    throw err;
  }
}

/**
 * A design store in the browser's storage: each design's document under its own key, and one
 * list of every design's record, written only when a record changes.
 */
export function browserStore(
  storage: BrowserStorage,
  {
    namespace,
    words,
    newId = (): string => crypto.randomUUID(),
    now = (): string => new Date().toISOString(),
  }: BrowserStoreOptions,
): DesignStore {
  const unreadable = `The list of saved ${words.plural} in this browser can’t be read.`;
  const gone = `That ${words.singular} is no longer saved in this browser.`;
  const call = <T>(run: () => T): T => guarded(words, run);
  const readIndex = (): ReadonlyArray<DesignRecord> => {
    const text = call(() => storage.getItem(indexKey(namespace)));
    if (text === null) return [];
    const parsed = attempt((): unknown => JSON.parse(text), SyntaxError);
    if (!isIndex(parsed)) throw new StoreError(unreadable);
    return parsed;
  };
  const writeIndex = (index: ReadonlyArray<DesignRecord>): void => {
    call(() => {
      storage.setItem(indexKey(namespace), JSON.stringify(index));
    });
  };
  const known = (index: ReadonlyArray<DesignRecord>, id: string): DesignRecord => {
    const record = index.find((entry) => entry.id === id);
    if (record === undefined) throw new StoreError(gone);
    return record;
  };
  return {
    list: () => settled(() => [...readIndex()].sort((a, b) => b.saved.localeCompare(a.saved))),
    load: (id) =>
      settled(() => {
        const record = known(readIndex(), id);
        const text = call(() => storage.getItem(documentKey(namespace, id)));
        if (text === null) throw new StoreError(gone);
        return { ...record, text };
      }),
    save: ({ id = newId(), name, text, saved: when = now() }: DesignEntry) =>
      settled(() => {
        const saved = savedTime(when);
        if (saved === undefined) {
          throw new StoreError(`That ${words.singular} can’t be saved with the time “${when}”.`);
        }
        const index = readIndex();
        const version = (index.find((entry) => entry.id === id)?.version ?? 0) + 1;
        const record: DesignRecord = { id, name, saved, version, synced: false };
        writeDocument(storage, words, documentKey(namespace, id), text, () => {
          writeIndex([record, ...index.filter((entry) => entry.id !== id)]);
        });
        return record;
      }),
    rename: (id, name) =>
      settled(() => {
        const index = readIndex();
        known(index, id);
        writeIndex(index.map((entry) => (entry.id === id ? { ...entry, name } : entry)));
      }),
    remove: (id) =>
      settled(() => {
        writeIndex(readIndex().filter((entry) => entry.id !== id));
        call(() => {
          storage.removeItem(documentKey(namespace, id));
        });
      }),
  };
}
