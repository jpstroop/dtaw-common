import { resolve } from "node:path";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { asJSONValue } from "../../src/core/index";
import { attempt } from "../../src/core/index";
import { designFileName } from "../../src/core/index";
import { DocumentError } from "../../src/core/index";
import { isJSONArray } from "../../src/core/index";
import { isJSONObject } from "../../src/core/index";
import { DocumentError as SavingDocumentError } from "../../src/index";
import { importsIn } from "../support/imports";
import { reachableImports } from "../support/imports";

const ENTRY = resolve(import.meta.dirname, "../../src/core/index.ts");

describe("the core entry point", () => {
  it("exports the React-free helpers", () => {
    const functions: ReadonlyArray<unknown> = [
      asJSONValue,
      attempt,
      designFileName,
      isJSONArray,
      isJSONObject,
    ];
    expect(functions.every((part) => typeof part === "function")).toBe(true);
  });

  it("exports the error that saving shows to the user", () => {
    expect(DocumentError).toBe(SavingDocumentError);
  });

  it("finds static, type, re-exported, side-effect and dynamic imports", () => {
    const text = [
      'import { a } from "./a";',
      'import type { B } from "./b";',
      'export { c } from "./c";',
      'import "react";',
      "import 'react-dom';",
      'const d = await import("../ui/d");',
      "const e = await import(`./e`);",
    ].join("\n");
    expect(importsIn(text)).toEqual(["./a", "./b", "./c", "react", "react-dom", "../ui/d", "./e"]);
  });

  it("imports nothing from React, the UI or the test helpers", () => {
    const sources = reachableImports(ENTRY);
    expect(sources.length).toBeGreaterThan(0);
    expect(sources.every((source) => source.startsWith("."))).toBe(true);
    expect(sources.some((source) => /\/(?:ui|testing)\//.test(source))).toBe(false);
  });
});
