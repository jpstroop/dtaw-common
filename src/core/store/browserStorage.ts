import type { Words } from "../app/words";

/**
 * Text kept under keys, as in the browser's local storage. A store or preferences over it report a
 * refusal only when its calls throw a `StoreError`; anything else they throw is let through.
 */
export interface BrowserStorage {
  readonly getItem: (key: string) => string | null;
  readonly setItem: (key: string, value: string) => void;
  readonly removeItem: (key: string) => void;
}

/** Where a store or preferences keep their keys, and what the app calls its designs. */
export interface StorageScope {
  /** The start of every key used, such as "dovetail-designer". */
  readonly namespace: string;
  /** What the app calls its designs, for messages. */
  readonly words: Words;
}
