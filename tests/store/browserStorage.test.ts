import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { guardedStorage } from "../../src/store/browserStorage";
import { localStorageArea } from "../../src/store/browserStorage";
import { StoreError } from "../../src/store/storeError";
import { memoryStorage } from "../support/memoryStorage";
import { WORDS } from "../support/testApp";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("localStorageArea", () => {
  it("reaches the browser's local storage on each call", () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    localStorageArea.setItem("a", "1");
    expect(localStorageArea.getItem("a")).toBe("1");
    localStorageArea.removeItem("a");
    expect(storage.items.size).toBe(0);
  });
});

describe("guardedStorage", () => {
  it("passes results and other errors through", () => {
    const storage = memoryStorage();
    const guarded = guardedStorage(storage, WORDS);
    guarded.setItem("a", "1");
    expect(guarded.getItem("a")).toBe("1");
    guarded.removeItem("a");
    expect(storage.items.size).toBe(0);
    const buggy = guardedStorage(
      {
        ...storage,
        getItem: () => {
          throw new TypeError("a bug");
        },
      },
      WORDS,
    );
    expect(() => buggy.getItem("a")).toThrow(TypeError);
  });

  it("says, in the app's words, when storage is full, including Firefox's name for it", () => {
    for (const name of ["QuotaExceededError", "NS_ERROR_DOM_QUOTA_REACHED"]) {
      const storage = memoryStorage();
      storage.refuse(name, "writes");
      const guarded = guardedStorage(storage, WORDS);
      expect(guarded.getItem("a")).toBeNull();
      expect(() => {
        guarded.setItem("a", "1");
      }).toThrow(/storage is full, so your designs aren’t being saved/);
      expect(() => {
        guarded.removeItem("a");
      }).toThrow(StoreError);
    }
  });

  it("says when storage is blocked", () => {
    const storage = memoryStorage();
    storage.refuse("SecurityError");
    const guarded = guardedStorage(storage, WORDS);
    expect(() => guarded.getItem("a")).toThrow(StoreError);
    expect(() => guarded.getItem("a")).toThrow(
      /blocks storage for this site, so your designs can’t be saved/,
    );
  });
});
