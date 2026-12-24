import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { browserPreferences } from "../src/index";
import { browserStore } from "../src/index";
import { DesignStatus } from "../src/index";
import { DocumentError } from "../src/index";
import { FilePicker } from "../src/index";
import { localStorageArea } from "../src/index";
import { MessageBar } from "../src/index";
import { Modal } from "../src/index";
import { NARROW_PHONE_SCREEN } from "../src/index";
import { PHONE_SCREEN } from "../src/index";
import { QuestionDialog } from "../src/index";
import { RenameField } from "../src/index";
import { Segmented } from "../src/index";
import { StoreError } from "../src/index";
import { THEME_SCRIPT } from "../src/index";
import { ThemeSwitch } from "../src/index";
import { Toolbar } from "../src/index";
import { unreadable } from "../src/index";
import { useDesignStorage } from "../src/index";
import { useMediaQuery } from "../src/index";
import { usePhoneScreen } from "../src/index";
import { usePrintTitle } from "../src/index";
import { reachableImports } from "./support/imports";
import packageJson from "../package.json";

describe("the public API", () => {
  it("exports what the apps use, and the error their readers throw", () => {
    const functions: ReadonlyArray<unknown> = [
      browserPreferences,
      browserStore,
      DesignStatus,
      DocumentError,
      FilePicker,
      MessageBar,
      Modal,
      QuestionDialog,
      RenameField,
      Segmented,
      StoreError,
      ThemeSwitch,
      Toolbar,
      unreadable,
      useDesignStorage,
      useMediaQuery,
      usePhoneScreen,
      usePrintTitle,
    ];
    expect(functions.every((part) => typeof part === "function")).toBe(true);
    expect(typeof localStorageArea.getItem).toBe("function");
    expect(THEME_SCRIPT).toContain("data-theme");
    expect(PHONE_SCREEN).toBe("(max-width: 600px)");
    expect(NARROW_PHONE_SCREEN).toBe("(max-width: 359px)");
  });
});

describe("the package's entry points", () => {
  it("declares the React parts, the core and test helpers and the two stylesheets", () => {
    expect(packageJson.exports).toEqual({
      ".": { types: "./lib/types/index.d.ts", default: "./lib/dtaw-common.js" },
      "./core": { types: "./lib/types/core/index.d.ts", default: "./lib/core.js" },
      "./testing": { types: "./lib/types/testing/index.d.ts", default: "./lib/testing.js" },
      "./tokens.css": "./lib/tokens.css",
      "./components.css": "./lib/components.css",
    });
  });

  it("keeps the test helpers out of the React parts", () => {
    const sources = reachableImports(resolve(import.meta.dirname, "../src/index.ts"));
    expect(sources).toContain("./ui/toolbar/Toolbar");
    expect(sources.filter((source) => source.includes("/testing/"))).toEqual([]);
    expect(new Set(sources.filter((source) => !source.startsWith(".")))).toEqual(
      new Set(["react"]),
    );
  });

  it("has a source for each stylesheet", () => {
    for (const sheet of ["tokens.css", "components.css"]) {
      expect(existsSync(resolve(import.meta.dirname, "../src/style", sheet))).toBe(true);
    }
  });
});
