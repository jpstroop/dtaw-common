/** An in-memory stand-in for the browser's storage, with a way to make it refuse. */
export interface MemoryStorage extends Pick<
  Storage,
  "length" | "clear" | "getItem" | "key" | "removeItem" | "setItem"
> {
  /** Everything stored, to read or fill without the storage's own calls. */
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
  const checkRead = (): void => {
    if (!readable) check();
  };
  return {
    items,
    refuse: (name, writes): void => {
      refusal = name;
      readable = writes !== undefined;
    },
    get length(): number {
      checkRead();
      return items.size;
    },
    clear: (): void => {
      check();
      items.clear();
    },
    getItem: (key): string | null => {
      checkRead();
      return items.get(key) ?? null;
    },
    key: (index): string | null => {
      checkRead();
      return [...items.keys()][index] ?? null;
    },
    removeItem: (key): void => {
      check();
      items.delete(key);
    },
    setItem: (key, value): void => {
      check();
      items.set(key, value);
    },
  };
}
