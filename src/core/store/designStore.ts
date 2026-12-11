/** A saved design as a list shows it, without its document. */
export interface DesignRecord {
  readonly id: string;
  readonly name: string;
  /** When the design was last saved, as an ISO 8601 time. */
  readonly saved: string;
  /** How many times the design has been saved: 1 after the first save, one more after each. */
  readonly version: number;
  /** Whether the design is the same here as in cloud storage. */
  readonly synced: boolean;
}

/** A saved design with its document's text. */
export interface StoredDesign extends DesignRecord {
  readonly text: string;
}

/** A design to save: a new one without an id, or a change to the saved design with that id. */
export interface DesignEntry {
  readonly id?: string | undefined;
  readonly name: string;
  /** The design document's text. */
  readonly text: string;
  /**
   * When the design was saved, as an ISO 8601 time; now when left out. A store refuses a time it
   * can't read.
   */
  readonly saved?: string | undefined;
}

/**
 * Where designs are saved, as their documents' text: reading and checking a document is left to
 * the caller. Every method rejects with a `StoreError` when the store can't do it.
 */
export interface DesignStore {
  /** Every saved design, the most recently saved first. */
  readonly list: () => Promise<ReadonlyArray<DesignRecord>>;
  /** The saved design with this id. */
  readonly load: (id: string) => Promise<StoredDesign>;
  /** Saves a design, giving a new one an id, and returns how it is now listed. */
  readonly save: (entry: DesignEntry) => Promise<DesignRecord>;
  /** Renames the saved design with this id, leaving when it was saved and its version as they were. */
  readonly rename: (id: string, name: string) => Promise<void>;
  /** Deletes the saved design with this id. */
  readonly remove: (id: string) => Promise<void>;
}
