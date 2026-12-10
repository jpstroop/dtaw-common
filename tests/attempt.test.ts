import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { attempt } from "../src/attempt";

describe("attempt", () => {
  it("returns the result, or an error of the given kind", () => {
    expect(attempt(() => 3, RangeError)).toBe(3);
    const error = attempt(() => {
      throw new RangeError("too big");
    }, RangeError);
    expect(error).toBeInstanceOf(RangeError);
  });

  it("rethrows any other error", () => {
    expect(() =>
      attempt(() => {
        throw new TypeError("a bug");
      }, RangeError),
    ).toThrow(/a bug/);
  });
});
