import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { DocumentError } from "../../../src/core/app/documentError";
import { attempt } from "../../../src/core/attempt";

class FieldError extends DocumentError {
  readonly field: string;

  constructor(problem: string, field: string) {
    super(`${field}: ${problem}`);
    this.field = field;
  }
}

describe("DocumentError", () => {
  it("is named for what it is", () => {
    expect(new DocumentError("That isn’t a box.").name).toBe("DocumentError");
  });

  it("can be extended to hold more, and is still caught as one", () => {
    const caught = attempt((): never => {
      throw new FieldError("required", "width");
    }, DocumentError);
    expect(caught).toBeInstanceOf(FieldError);
    expect(caught).toMatchObject({
      name: "DocumentError",
      message: "width: required",
      field: "width",
    });
  });
});
