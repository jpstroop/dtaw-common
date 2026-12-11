import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { StoreError } from "../../../src/core/store/storeError";

describe("StoreError", () => {
  it("is named for what it is", () => {
    expect(new StoreError("Storage is full.").name).toBe("StoreError");
  });
});
