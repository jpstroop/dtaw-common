import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { localStorageArea } from "../../../src/ui/storage/localStorageArea";
import { memoryStorage } from "../../../src/testing/memoryStorage";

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
