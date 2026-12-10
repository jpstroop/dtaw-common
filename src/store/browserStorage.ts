import type { Words } from "../app/words";
import { attempt } from "../attempt";
import { StoreError } from "./storeError";

/** The parts of the browser's storage the stores use. */
export type BrowserStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/**
 * The browser's local storage, reached afresh on each call, so a browser that blocks it fails
 * when it is used, as a {@link StoreError} from {@link guarded}, and not when the page loads.
 */
export const localStorageArea: BrowserStorage = {
  getItem: (key) => globalThis.localStorage.getItem(key),
  setItem: (key, value) => {
    globalThis.localStorage.setItem(key, value);
  },
  removeItem: (key) => {
    globalThis.localStorage.removeItem(key);
  },
};

const QUOTA_ERRORS: ReadonlyArray<string> = ["QuotaExceededError", "NS_ERROR_DOM_QUOTA_REACHED"];

/**
 * Runs a call on the browser's storage, turning a refusal into a {@link StoreError} that says, in
 * the app's words, whether storage is full or blocked.
 */
export function guarded<T>(words: Words, run: () => T): T {
  const result = attempt(run, DOMException);
  if (!(result instanceof DOMException)) return result;
  throw new StoreError(
    QUOTA_ERRORS.includes(result.name)
      ? `This browser’s storage is full, so your ${words.plural} aren’t being saved. Back them ` +
          "up, then delete some you don’t need."
      : `This browser blocks storage for this site, so your ${words.plural} can’t be saved.`,
  );
}
