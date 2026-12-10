import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { StoreError } from "../../src/store/storeError";

describe("StoreError", () => {
  it("is an error named for what it is, carrying its message", () => {
    const error = new StoreError("Storage is full.");
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("StoreError");
    expect(() => {
      throw error;
    }).toThrow(/Storage is full/);
  });
});
