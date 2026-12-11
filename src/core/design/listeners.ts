/** A set of listeners, each told of every value until it stops listening. */
export interface Listeners<T> {
  /** Calls `listener` with each value from now on, until the returned function is called. */
  readonly add: (listener: (value: T) => void) => () => void;
  /** Tells every listener of a value. */
  readonly notify: (value: T) => void;
}

/** An empty set of listeners. */
export function listeners<T>(): Listeners<T> {
  const all = new Set<(value: T) => void>();
  return {
    add: (listener) => {
      all.add(listener);
      return () => {
        all.delete(listener);
      };
    },
    notify: (value): void => {
      for (const listener of all) listener(value);
    },
  };
}
