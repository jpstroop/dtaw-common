import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { guarded } from "../../src/store/browserStorage";
import { localStorageArea } from "../../src/store/browserStorage";
import { StoreError } from "../../src/store/storeError";
import { memoryStorage } from "../support/memoryStorage";
import { WORDS } from "../support/memoryStorage";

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

describe("guarded", () => {
  it("passes results and other errors through", () => {
    expect(guarded(WORDS, () => 3)).toBe(3);
    expect(() =>
      guarded(WORDS, () => {
        throw new TypeError("a bug");
      }),
    ).toThrow(TypeError);
  });

  it("says, in the app's words, when storage is full, including Firefox's name for it", () => {
    for (const name of ["QuotaExceededError", "NS_ERROR_DOM_QUOTA_REACHED"]) {
      expect(() =>
        guarded(WORDS, () => {
          throw new DOMException("full", name);
        }),
      ).toThrow(/storage is full, so your designs aren’t being saved/);
    }
  });

  it("says when storage is blocked", () => {
    expect(() =>
      guarded(WORDS, () => {
        throw new DOMException("no", "SecurityError");
      }),
    ).toThrow(StoreError);
    expect(() =>
      guarded(WORDS, () => {
        throw new DOMException("no", "SecurityError");
      }),
    ).toThrow(/blocks storage for this site, so your designs can’t be saved/);
  });
});
