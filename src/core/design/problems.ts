import { attempt } from "../attempt";
import { attemptAsync } from "../attempt";
import { StoreError } from "../store/storeError";

/** How the open design shows what went wrong: a problem the user sees until it is cleared. */
export interface Problems {
  /** Shows a problem, or clears it with undefined. */
  readonly report: (problem: string | undefined) => void;
  /** Makes an action that clears the problem shown before it runs `act`. */
  readonly action: <A extends ReadonlyArray<unknown>, R>(
    act: (...args: A) => Promise<R>,
  ) => (...args: A) => Promise<R>;
  /** Runs work on the store, showing a `StoreError` as the problem and giving undefined for it. */
  readonly run: <T>(work: () => Promise<T>) => Promise<T | undefined>;
  /** Runs work at once, as `run` does, for storage reached without waiting. */
  readonly runSync: <T>(work: () => T) => T | undefined;
}

/** Problems shown through `show`. Any error but a `StoreError` is let through as a bug. */
export function problems(show: (problem: string | undefined) => void): Problems {
  const reported = <T>(result: T | StoreError): T | undefined => {
    if (!(result instanceof StoreError)) return result;
    show(result.message);
    return undefined;
  };
  return {
    report: show,
    action:
      <A extends ReadonlyArray<unknown>, R>(act: (...args: A) => Promise<R>) =>
      (...args: A): Promise<R> => {
        show(undefined);
        return act(...args);
      },
    run: async <T>(work: () => Promise<T>): Promise<T | undefined> =>
      reported(await attemptAsync(work, StoreError)),
    runSync: <T>(work: () => T): T | undefined => reported(attempt(work, StoreError)),
  };
}
