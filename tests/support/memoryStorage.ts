import type { BrowserStorage } from "../../src/core/store/browserStorage";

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
