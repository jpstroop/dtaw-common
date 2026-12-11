import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { backupFileName } from "../../../src/core/name/fileName";
import { designFileName } from "../../../src/core/name/fileName";
import { fileBase } from "../../../src/core/name/fileName";

describe("designFileName", () => {
  it("names a file after a design in lowercase letters, digits and hyphens", () => {
    expect(designFileName("Blanket chest (2)", "box")).toBe("blanket-chest-2.json");
    expect(designFileName("  Crème brûlée, 5 tails ", "box")).toBe("creme-brulee-5-tails.json");
  });

  it("falls back when nothing of the name is left", () => {
    expect(designFileName("…", "box")).toBe("box.json");
  });
});

describe("fileBase", () => {
  it("drops a file's extension", () => {
    expect(fileBase("Box.json")).toBe("Box");
    expect(fileBase("Box.v2.json")).toBe("Box.v2");
    expect(fileBase("Box")).toBe("Box");
    expect(fileBase(".json")).toBe(".json");
  });
});

describe("backupFileName", () => {
  it("names the backup after the namespace", () => {
    expect(backupFileName("dovetail-designer")).toBe("dovetail-designer-backup.json");
  });
});
