import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { capitalized } from "../../src/app/words";

describe("capitalized", () => {
  it("capitalizes the first letter only", () => {
    expect(capitalized("design")).toBe("Design");
    expect(capitalized("saved profiles")).toBe("Saved profiles");
    expect(capitalized("")).toBe("");
  });
});
