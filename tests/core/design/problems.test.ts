import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { problems } from "../../../src/core/design/problems";
import type { Problems } from "../../../src/core/design/problems";
import { StoreError } from "../../../src/core/store/storeError";

function shown(): {
  readonly seen: Array<string | undefined>;
  readonly made: Problems;
} {
  const seen: Array<string | undefined> = [];
  return {
    seen,
    made: problems((problem) => {
      seen.push(problem);
    }),
  };
}

describe("problems", () => {
  it("shows a problem reported, and clears it before an action", async () => {
    const { seen, made } = shown();
    made.report("old");
    const double = made.action((by: number) => Promise.resolve(by * 2));
    await expect(double(3)).resolves.toBe(6);
    expect(seen).toEqual(["old", undefined]);
  });

  it("shows a store's refusal and gives undefined for it, now or later", async () => {
    const { seen, made } = shown();
    await expect(made.run(() => Promise.resolve(3))).resolves.toBe(3);
    await expect(made.run(() => Promise.reject(new StoreError("Full.")))).resolves.toBeUndefined();
    expect(made.runSync(() => 4)).toBe(4);
    expect(
      made.runSync((): number => {
        throw new StoreError("Blocked.");
      }),
    ).toBeUndefined();
    expect(seen).toEqual(["Full.", "Blocked."]);
  });

  it("lets any other error through", async () => {
    const { seen, made } = shown();
    await expect(made.run(() => Promise.reject(new TypeError("a bug")))).rejects.toThrow(/a bug/);
    expect(() =>
      made.runSync((): number => {
        throw new TypeError("a bug");
      }),
    ).toThrow(/a bug/);
    expect(seen).toEqual([]);
  });
});
