import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { uniqueName } from "../../src/names/uniqueName";

describe("uniqueName", () => {
  it("keeps a name that isn't taken", () => {
    expect(uniqueName("Box", [])).toBe("Box");
    expect(uniqueName("Box", ["Chest"])).toBe("Box");
  });

  it("numbers a taken name from 2, skipping numbers in use", () => {
    expect(uniqueName("Box", ["Box"])).toBe("Box (2)");
    expect(uniqueName("Box", ["Box", "Box (2)", "Box (3)"])).toBe("Box (4)");
  });

  it("numbers a taken numbered name afresh", () => {
    expect(uniqueName("Box (2)", ["Box", "Box (2)"])).toBe("Box (3)");
    expect(uniqueName("Box (7)", ["Box (7)"])).toBe("Box (2)");
  });

  it("keeps a number that isn't a trailing count", () => {
    expect(uniqueName("Box (2) lid", ["Box (2) lid"])).toBe("Box (2) lid (2)");
  });
});
