import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { browserPreferences } from "../src/index";
import { browserStore } from "../src/index";
import { localStorageArea } from "../src/index";
import { StoreError } from "../src/index";
import { uniqueName } from "../src/index";
import { UNTITLED } from "../src/index";

describe("the public API", () => {
  it("exports each part", () => {
    const parts: ReadonlyArray<unknown> = [
      browserPreferences,
      browserStore,
      localStorageArea,
      StoreError,
      uniqueName,
      UNTITLED,
    ];
    expect(parts.every((part) => part !== undefined)).toBe(true);
  });
});
