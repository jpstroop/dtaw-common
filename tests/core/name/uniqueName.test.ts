import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { uniqueName } from "../../../src/core/name/uniqueName";

function names(taken: ReadonlyArray<string>): ReadonlyArray<{ readonly name: string }> {
  return taken.map((name) => ({ name }));
}

describe("uniqueName", () => {
  it("keeps a name that isn't taken", () => {
    expect(uniqueName("Box", names([]))).toBe("Box");
    expect(uniqueName("Box", names(["Chest"]))).toBe("Box");
  });

  it("numbers a taken name from 2, skipping numbers in use", () => {
    expect(uniqueName("Box", names(["Box"]))).toBe("Box (2)");
    expect(uniqueName("Box", names(["Box", "Box (2)", "Box (3)"]))).toBe("Box (4)");
  });

  it("numbers a taken numbered name afresh", () => {
    expect(uniqueName("Box (2)", names(["Box", "Box (2)"]))).toBe("Box (3)");
    expect(uniqueName("Box (7)", names(["Box (7)"]))).toBe("Box (2)");
  });

  it("keeps a number that isn't a trailing count", () => {
    expect(uniqueName("Box (2) lid", names(["Box (2) lid"]))).toBe("Box (2) lid (2)");
  });
});
