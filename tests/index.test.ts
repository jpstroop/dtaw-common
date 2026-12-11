import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { browserPreferences } from "../src/index";
import { browserStore } from "../src/index";
import { DesignStatus } from "../src/index";
import { FilePicker } from "../src/index";
import { localStorageArea } from "../src/index";
import { StoreError } from "../src/index";
import { Toolbar } from "../src/index";
import { unreadable } from "../src/index";
import { useDesignStorage } from "../src/index";

describe("the public API", () => {
  it("exports what the apps use", () => {
    const functions: ReadonlyArray<unknown> = [
      browserPreferences,
      browserStore,
      DesignStatus,
      FilePicker,
      StoreError,
      Toolbar,
      unreadable,
      useDesignStorage,
    ];
    expect(functions.every((part) => typeof part === "function")).toBe(true);
    expect(typeof localStorageArea.getItem).toBe("function");
  });
});
