import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { memoryStorage } from "../../src/testing/memoryStorage";
import type { MemoryStorage } from "../../src/testing/memoryStorage";

function filled(): MemoryStorage {
  const storage = memoryStorage();
  storage.setItem("a", "1");
  storage.setItem("b", "2");
  return storage;
}

function reads(storage: MemoryStorage): ReadonlyArray<() => unknown> {
  return [
    (): unknown => storage.getItem("a"),
    (): unknown => storage.key(0),
    (): unknown => storage.length,
  ];
}

function writes(storage: MemoryStorage): ReadonlyArray<() => void> {
  return [
    (): void => {
      storage.setItem("c", "3");
    },
    (): void => {
      storage.removeItem("a");
    },
    (): void => {
      storage.clear();
    },
  ];
}

describe("memoryStorage", () => {
  it("keeps, lists, removes and clears items as the browser's storage does", () => {
    const storage = filled();
    expect([storage.getItem("a"), storage.getItem("c")]).toEqual(["1", null]);
    expect([storage.length, storage.key(1), storage.key(2)]).toEqual([2, "b", null]);
    storage.removeItem("a");
    expect([storage.length, storage.getItem("a")]).toEqual([1, null]);
    storage.clear();
    expect(storage.length).toBe(0);
  });

  it("shares its items to read and fill", () => {
    const storage = filled();
    storage.items.set("c", "3");
    expect(storage.getItem("c")).toBe("3");
    expect([...storage.items.keys()]).toEqual(["a", "b", "c"]);
  });

  it("refuses every call with the browser's error until told not to", () => {
    const storage = filled();
    storage.refuse("SecurityError");
    for (const call of [...reads(storage), ...writes(storage)]) {
      expect(call).toThrow(expect.objectContaining({ name: "SecurityError" }));
    }
    storage.refuse(undefined);
    expect(reads(storage).map((read) => read())).toEqual(["1", "a", 2]);
  });

  it("refuses only the writes when asked", () => {
    const storage = filled();
    storage.refuse("QuotaExceededError", "writes");
    for (const write of writes(storage)) {
      expect(write).toThrow(expect.objectContaining({ name: "QuotaExceededError" }));
    }
    expect(reads(storage).map((read) => read())).toEqual(["1", "a", 2]);
  });
});
