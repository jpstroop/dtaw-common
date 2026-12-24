import { readFileSync } from "node:fs";
import { dirname } from "node:path";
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

const ENTRY = resolve(import.meta.dirname, "../../src/core/index.ts");
const IMPORT = /(?:\bfrom|\bimport\s*\(?)\s*["'`]([^"'`]+)["'`]/g;

function importsIn(text: string): ReadonlyArray<string> {
  return Array.from(text.matchAll(IMPORT), (match) => match[1] ?? "");
}

function reachableImports(entry: string): ReadonlyArray<string> {
  const seen = new Set<string>([entry]);
  const pending = [entry];
  const found: Array<string> = [];
  for (let file = pending.pop(); file !== undefined; file = pending.pop()) {
    for (const source of importsIn(readFileSync(file, "utf8"))) {
      found.push(source);
      if (!source.startsWith(".")) continue;
      const target = `${resolve(dirname(file), source)}.ts`;
      if (seen.has(target)) continue;
      seen.add(target);
      pending.push(target);
    }
  }
  return found;
}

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

  it("imports nothing from React or the UI", () => {
    const sources = reachableImports(ENTRY);
    expect(sources.length).toBeGreaterThan(0);
    expect(sources.every((source) => source.startsWith("."))).toBe(true);
    expect(sources.some((source) => source.includes("/ui/"))).toBe(false);
  });
});
