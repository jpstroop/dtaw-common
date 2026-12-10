import type { Words } from "../../src/app/words";
import type { BrowserStorage } from "../../src/store/browserStorage";

/** The words the tests use. */
export const WORDS: Words = { singular: "design", plural: "designs" };

/** An in-memory stand-in for the browser's storage, with a way to make it refuse. */
export interface MemoryStorage extends BrowserStorage {
  readonly items: Map<string, string>;
  /**
   * Makes every later call, or only every write, throw this browser error, or work again when
   * undefined.
   */
  readonly refuse: (name: string | undefined, writes?: "writes") => void;
}

/** A fresh in-memory storage. */
export function memoryStorage(): MemoryStorage {
  const items = new Map<string, string>();
  let refusal: string | undefined;
  let readable = false;
  const check = (): void => {
    if (refusal !== undefined) throw new DOMException("refused", refusal);
  };
  return {
    items,
    refuse: (name, writes): void => {
      refusal = name;
      readable = writes !== undefined;
    },
    getItem: (key): string | null => {
      if (!readable) check();
      return items.get(key) ?? null;
    },
    setItem: (key, value): void => {
      check();
      items.set(key, value);
    },
    removeItem: (key): void => {
      check();
      items.delete(key);
    },
  };
}

/** Ids `id-1`, `id-2`, … and times a minute apart, for a store whose results can be checked. */
export function fixedClock(): { readonly newId: () => string; readonly now: () => string } {
  let ids = 0;
  let minutes = 0;
  return {
    newId: (): string => {
      ids += 1;
      return `id-${ids}`;
    },
    now: (): string => {
      minutes += 1;
      return new Date(Date.UTC(2026, 11, 1, 10, minutes)).toISOString();
    },
  };
}
