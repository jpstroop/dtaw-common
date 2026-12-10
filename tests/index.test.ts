import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { browserPreferences } from "../src/index";
import { DeleteDialog } from "../src/index";
import { DesignStatus } from "../src/index";
import { downloadTarget } from "../src/index";
import { FilePicker } from "../src/index";
import { NameDialog } from "../src/index";
import { OpenDialog } from "../src/index";
import { TakenDialog } from "../src/index";
import { Toolbar } from "../src/index";
import { UnsavedPrompt } from "../src/index";
import { browserStore } from "../src/index";
import { localStorageArea } from "../src/index";
import { StoreError } from "../src/index";
import { uniqueName } from "../src/index";
import { unreadable } from "../src/index";
import { UNTITLED } from "../src/index";
import { useDesignStorage } from "../src/index";

describe("the public API", () => {
  it("exports each part", () => {
    const parts: ReadonlyArray<unknown> = [
      browserPreferences,
      DeleteDialog,
      DesignStatus,
      downloadTarget,
      FilePicker,
      NameDialog,
      OpenDialog,
      TakenDialog,
      Toolbar,
      UnsavedPrompt,
      browserStore,
      localStorageArea,
      StoreError,
      uniqueName,
      unreadable,
      UNTITLED,
      useDesignStorage,
    ];
    expect(parts.every((part) => part !== undefined)).toBe(true);
  });
});
