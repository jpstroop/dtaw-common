import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { backupFileName } from "../../../src/core/name/fileName";
import { designFileName } from "../../../src/core/name/fileName";
import { fileBase } from "../../../src/core/name/fileName";

describe("designFileName", () => {
  it.each([
    ["Blanket chest (2)", "blanket-chest-2.json"],
    ["  Crème brûlée, 5 tails ", "creme-brulee-5-tails.json"],
    ["  --Drawer (walnut)!  ", "drawer-walnut.json"],
    ["ＢＯＸ ２", "box-2.json"],
  ])("names the file of a design named %j %j", (name, file) => {
    expect(designFileName(name, "box")).toBe(file);
  });

  it.each(["", "   ", "…", "—", "日本"])(
    "falls back when nothing of the name %j is left",
    (name) => {
      expect(designFileName(name, "test-tool")).toBe("test-tool.json");
    },
  );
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
