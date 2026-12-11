import type { Words } from "../../core/app/words";
import { attempt } from "../../core/attempt";
import type { Preferences } from "../../core/preference/preferences";
import { keyValuePreferences } from "../../core/preference/preferences";
import type { BrowserStorage } from "../../core/store/browserStorage";
import type { StorageScope } from "../../core/store/browserStorage";
import type { BrowserStoreOptions } from "../../core/store/browserStore";
import { keyValueStore } from "../../core/store/browserStore";
import type { DesignStore } from "../../core/store/designStore";
import { StoreError } from "../../core/store/storeError";

const QUOTA_ERRORS: ReadonlyArray<string> = ["QuotaExceededError", "NS_ERROR_DOM_QUOTA_REACHED"];

function guarded<T>(words: Words, run: () => T): T {
  const result = attempt(run, DOMException);
  if (!(result instanceof DOMException)) return result;
  throw new StoreError(
    QUOTA_ERRORS.includes(result.name)
      ? `This browser’s storage is full, so your ${words.plural} aren’t being saved. Back them ` +
          "up, then delete some you don’t need."
      : `This browser blocks storage for this site, so your ${words.plural} can’t be saved.`,
  );
}

function guardedStorage(storage: BrowserStorage, words: Words): BrowserStorage {
  return {
    getItem: (key) => guarded(words, () => storage.getItem(key)),
    setItem: (key, value): void => {
      guarded(words, () => {
        storage.setItem(key, value);
      });
    },
    removeItem: (key): void => {
      guarded(words, () => {
        storage.removeItem(key);
      });
    },
  };
}

/**
 * A design store in the browser's storage, where a refusal rejects with a {@link StoreError} that
 * says, in the app's words, whether storage is full or blocked.
 */
export function browserStore(storage: BrowserStorage, options: BrowserStoreOptions): DesignStore {
  return keyValueStore(guardedStorage(storage, options.words), {
    ...options,
    newId: options.newId ?? ((): string => crypto.randomUUID()),
  });
}

/**
 * Preferences kept in the browser's storage, where a refusal throws a {@link StoreError} that
 * says, in the app's words, whether storage is full or blocked.
 */
export function browserPreferences(storage: BrowserStorage, scope: StorageScope): Preferences {
  return keyValuePreferences(guardedStorage(storage, scope.words), scope);
}
