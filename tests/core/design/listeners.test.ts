import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { listeners } from "../../../src/core/design/listeners";

describe("listeners", () => {
  it("tells each listener of every value until it stops listening", () => {
    const set = listeners<number>();
    const first = vi.fn<(value: number) => void>();
    const second = vi.fn<(value: number) => void>();
    const stop = set.add(first);
    set.add(second);
    set.notify(1);
    stop();
    set.notify(2);
    expect(first.mock.calls).toEqual([[1]]);
    expect(second.mock.calls).toEqual([[1], [2]]);
  });
});
