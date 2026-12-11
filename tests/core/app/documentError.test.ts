import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { DocumentError } from "../../../src/core/app/documentError";

describe("DocumentError", () => {
  it("is named for what it is", () => {
    expect(new DocumentError("That isn’t a box.").name).toBe("DocumentError");
  });
});
