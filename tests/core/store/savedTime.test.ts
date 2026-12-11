import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { savedTime } from "../../../src/core/store/savedTime";

describe("savedTime", () => {
  it("gives a time it can read as an ISO 8601 time", () => {
    expect(savedTime("2026-01-02T03:04:00.000Z")).toBe("2026-01-02T03:04:00.000Z");
    expect(savedTime("2026-01-02")).toBe("2026-01-02T00:00:00.000Z");
  });

  it("gives undefined for a time it can't read", () => {
    expect(savedTime("yesterday")).toBeUndefined();
    expect(savedTime("")).toBeUndefined();
  });
});
