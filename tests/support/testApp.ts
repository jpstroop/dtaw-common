import type { BackupEntry } from "../../src/core/app/designApp";
import type { DesignApp } from "../../src/core/app/designApp";
import { DocumentError } from "../../src/core/app/documentError";
import type { Words } from "../../src/core/app/words";

/** The words the tests use. */
export const WORDS: Words = { singular: "design", plural: "designs" };

/** The document of the app the tests use. */
export interface Thing {
  readonly size: number;
}

function isThing(value: unknown): value is Thing {
  return (
    typeof value === "object" && value !== null && "size" in value && typeof value.size === "number"
  );
}

function thing(value: unknown): Thing {
  if (!isThing(value)) throw new DocumentError("That isn’t a thing.");
  return value;
}

function json(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (err) {
    if (err instanceof SyntaxError) throw new DocumentError(err.message);
    throw err;
  }
}

function isEntry(value: unknown): value is { name: string; saved: string; document: unknown } {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof value.name === "string" &&
    "saved" in value &&
    typeof value.saved === "string" &&
    "document" in value
  );
}

/** The app the tests use: things with a size, starting from size 1. */
export const APP: DesignApp<Thing> = {
  namespace: "test-tool",
  words: WORDS,
  codec: {
    serialize: (document) => JSON.stringify(document),
    parse: (text) => thing(json(text)),
  },
  backup: {
    serialize: (entries) => JSON.stringify(entries),
    parse: (text): ReadonlyArray<BackupEntry<Thing>> => {
      const value: unknown = json(text);
      if (!Array.isArray(value)) throw new DocumentError("That isn’t a backup.");
      return value.map((entry: unknown) => {
        if (!isEntry(entry)) throw new DocumentError("That isn’t a backup.");
        return { name: entry.name, saved: entry.saved, document: thing(entry.document) };
      });
    },
  },
  defaults: { size: 1 },
};

/** The text a thing of this size is saved as. */
export function sized(size: number): string {
  return APP.codec.serialize({ size });
}
