import type { BrowserStorage } from "../../core/store/browserStorage";

/**
 * The browser's local storage, reached afresh on each call, so a browser that blocks it fails
 * when it is used, as a `StoreError` from the guarded storage, and not when the page loads.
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
