import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { choose } from "../../src/testing/index";
import { mediaQuery } from "../../src/testing/index";
import { memoryStorage } from "../../src/testing/index";
import { messageLine } from "../../src/testing/index";
import { named } from "../../src/testing/index";
import { pageStorage } from "../../src/testing/index";
import { savedNames } from "../../src/testing/index";
import { setFont } from "../../src/testing/index";
import { setUpDom } from "../../src/testing/index";
import { titleRowFit } from "../../src/testing/index";

describe("the entry point for tests", () => {
  it("exports the helpers", () => {
    const functions: ReadonlyArray<unknown> = [
      choose,
      mediaQuery,
      memoryStorage,
      messageLine,
      named,
      savedNames,
      setFont,
      setUpDom,
      titleRowFit,
    ];
    expect(functions.every((part) => typeof part === "function")).toBe(true);
    expect(pageStorage).toBe(window.localStorage);
  });
});
