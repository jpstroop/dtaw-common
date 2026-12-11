import type { Words } from "./words";

/**
 * How an app writes its document as text and reads it back. `parse` throws a
 * `DocumentError` whose message tells the user what is wrong with the text; anything else
 * it throws is treated as a bug.
 */
export interface DocumentCodec<D> {
  readonly serialize: (document: D) => string;
  readonly parse: (text: string) => D;
}

/** One design in a backup: its name, when it was saved (ISO 8601) and its document. */
export interface BackupEntry<D> {
  readonly name: string;
  readonly saved: string;
  readonly document: D;
}

/**
 * How an app writes a backup of several designs as text and reads it back. `parse` throws a
 * `DocumentError` whose message tells the user what is wrong with the text; anything else
 * it throws is treated as a bug.
 */
export interface BackupFormat<D> {
  readonly serialize: (entries: ReadonlyArray<BackupEntry<D>>) => string;
  readonly parse: (text: string) => ReadonlyArray<BackupEntry<D>>;
}

/** What an app tells the package about itself and its document type `D`. */
export interface DesignApp<D> {
  /** The start of every storage key, such as "dovetail-designer". */
  readonly namespace: string;
  /** What the app calls its designs. */
  readonly words: Words;
  /** How a design's document is written as text, to save or download it, and read back. */
  readonly codec: DocumentCodec<D>;
  /** How a backup of every saved design is written as text and read back. */
  readonly backup: BackupFormat<D>;
  /** The document opened untitled when there is nothing to reopen or the open design is deleted. */
  readonly defaults: D;
  /** The document New starts from; `defaults` when left out. */
  readonly blank?: D | undefined;
  /** A name to save an untitled design under; "Untitled" when left out. */
  readonly suggestName?: ((document: D) => string) | undefined;
}
