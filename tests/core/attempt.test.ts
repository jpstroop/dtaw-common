import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { attempt } from "../../src/core/attempt";
import { attemptAsync } from "../../src/core/attempt";
import { promised } from "../../src/core/attempt";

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

describe("attemptAsync", () => {
  it("resolves to the result, or an error of the given kind", async () => {
    await expect(attemptAsync(() => Promise.resolve(3), RangeError)).resolves.toBe(3);
    const error = await attemptAsync(() => Promise.reject(new RangeError("too big")), RangeError);
    expect(error).toBeInstanceOf(RangeError);
  });

  it("rethrows any other error", async () => {
    await expect(
      attemptAsync(() => Promise.reject(new TypeError("a bug")), RangeError),
    ).rejects.toThrow(/a bug/);
  });
});

describe("promised", () => {
  it("resolves to the result, or rejects with what is thrown", async () => {
    await expect(promised(() => 3)).resolves.toBe(3);
    await expect(
      promised(() => {
        throw new RangeError("too big");
      }),
    ).rejects.toThrow(/too big/);
  });
});
