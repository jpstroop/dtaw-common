import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { StoreError } from "../src/index";
import { uniqueName } from "../src/index";

describe("the public API", () => {
  it("exports each part", () => {
    expect([StoreError, uniqueName].every((part) => typeof part === "function")).toBe(true);
  });
});
