import { attempt } from "../attempt";
import { promised } from "../attempt";
import type { BrowserStorage } from "./browserStorage";
import type { StorageScope } from "./browserStorage";
import type { DesignEntry } from "./designStore";
import type { DesignRecord } from "./designStore";
import type { DesignStore } from "./designStore";
import { savedTime } from "./savedTime";
import { StoreError } from "./storeError";

/** What a browser store needs besides its storage. */
export interface BrowserStoreOptions extends StorageScope {
  /** A new design's id; a random UUID when left out. */
  readonly newId?: (() => string) | undefined;
  /** The time now, as an ISO 8601 time; the clock's when left out. */
  readonly now?: (() => string) | undefined;
}

/** What a store over a key-value storage needs: the browser store's options, and how to make ids. */
export interface KeyValueStoreOptions extends BrowserStoreOptions {
  /** A new design's id. */
  readonly newId: () => string;
}

/** The key of the list of saved designs in a namespace. */
export function indexKey(namespace: string): string {
  return `${namespace}:index`;
}

/** The key of a saved design's document in a namespace. */
export function documentKey(namespace: string, id: string): string {
  return `${namespace}:design:${id}`;
}

function isDesignRecord(value: unknown): value is DesignRecord {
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
  return Array.isArray(value) && value.every(isDesignRecord);
}

function listedNewestFirst(
  record: DesignRecord,
  index: ReadonlyArray<DesignRecord>,
): ReadonlyArray<DesignRecord> {
  const others = index.filter((entry) => entry.id !== record.id);
  const at = others.findIndex((entry) => entry.saved <= record.saved);
  return at === -1 ? [...others, record] : [...others.slice(0, at), record, ...others.slice(at)];
}

function writeDocument(
  storage: BrowserStorage,
  key: string,
  text: string,
  listing: () => void,
): void {
  const previous = storage.getItem(key);
  storage.setItem(key, text);
  try {
    listing();
  } catch (err) {
    if (previous === null) storage.removeItem(key);
    else storage.setItem(key, previous);
    throw err;
  }
}

/**
 * A design store over a key-value storage: each design's document under its own key, and one
 * list of every design's record, kept and read the most recently saved first, written only when
 * a record changes.
 */
export function keyValueStore(
  storage: BrowserStorage,
  { namespace, words, newId, now = (): string => new Date().toISOString() }: KeyValueStoreOptions,
): DesignStore {
  const unreadable = `The list of saved ${words.plural} in this browser can’t be read.`;
  const gone = `That ${words.singular} is no longer saved in this browser.`;
  const readIndex = (): ReadonlyArray<DesignRecord> => {
    const text = storage.getItem(indexKey(namespace));
    if (text === null) return [];
    const parsed = attempt((): unknown => JSON.parse(text), SyntaxError);
    if (!isIndex(parsed)) throw new StoreError(unreadable);
    return [...parsed].sort((a, b) => b.saved.localeCompare(a.saved));
  };
  const writeIndex = (index: ReadonlyArray<DesignRecord>): void => {
    storage.setItem(indexKey(namespace), JSON.stringify(index));
  };
  const requireRecord = (index: ReadonlyArray<DesignRecord>, id: string): DesignRecord => {
    const record = index.find((entry) => entry.id === id);
    if (record === undefined) throw new StoreError(gone);
    return record;
  };
  return {
    list: () => promised(readIndex),
    load: (id) =>
      promised(() => {
        const record = requireRecord(readIndex(), id);
        const text = storage.getItem(documentKey(namespace, id));
        if (text === null) throw new StoreError(gone);
        return { ...record, text };
      }),
    save: ({ id = newId(), name, text, saved: when = now() }: DesignEntry) =>
      promised(() => {
        const saved = savedTime(when);
        if (saved === undefined) {
          throw new StoreError(`That ${words.singular} can’t be saved with the time “${when}”.`);
        }
        const index = readIndex();
        const version = (index.find((entry) => entry.id === id)?.version ?? 0) + 1;
        const record: DesignRecord = { id, name, saved, version, synced: false };
        writeDocument(storage, documentKey(namespace, id), text, () => {
          writeIndex(listedNewestFirst(record, index));
        });
        return record;
      }),
    rename: (id, name) =>
      promised(() => {
        const index = readIndex();
        requireRecord(index, id);
        writeIndex(index.map((entry) => (entry.id === id ? { ...entry, name } : entry)));
      }),
    remove: (id) =>
      promised(() => {
        writeIndex(readIndex().filter((entry) => entry.id !== id));
        storage.removeItem(documentKey(namespace, id));
      }),
  };
}
