import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { designFileName } from "../../../src/core/name/fileName";

describe("designFileName", () => {
  it("names a file after a design in lowercase letters, digits and hyphens", () => {
    expect(designFileName("Blanket chest (2)", "box")).toBe("blanket-chest-2.json");
    expect(designFileName("  Crème brûlée, 5 tails ", "box")).toBe("creme-brulee-5-tails.json");
  });

  it("falls back when nothing of the name is left", () => {
    expect(designFileName("…", "box")).toBe("box.json");
  });
});
