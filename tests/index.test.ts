import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { browserPreferences } from "../src/index";
import { browserStore } from "../src/index";
import { DesignStatus } from "../src/index";
import { DocumentError } from "../src/index";
import { FilePicker } from "../src/index";
import { localStorageArea } from "../src/index";
import { QuestionDialog } from "../src/index";
import { StoreError } from "../src/index";
import { Toolbar } from "../src/index";
import { unreadable } from "../src/index";
import { useDesignStorage } from "../src/index";

describe("the public API", () => {
  it("exports what the apps use, and the error their readers throw", () => {
    const functions: ReadonlyArray<unknown> = [
      browserPreferences,
      browserStore,
      DesignStatus,
      DocumentError,
      FilePicker,
      QuestionDialog,
      StoreError,
      Toolbar,
      unreadable,
      useDesignStorage,
    ];
    expect(functions.every((part) => typeof part === "function")).toBe(true);
    expect(typeof localStorageArea.getItem).toBe("function");
  });
});
