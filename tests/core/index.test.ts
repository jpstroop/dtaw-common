import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { resolve } from "node:path";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { asJSONValue } from "../../src/core/index";
import { attempt } from "../../src/core/index";
import { isJSONArray } from "../../src/core/index";
import { isJSONObject } from "../../src/core/index";
import { isJSONValue } from "../../src/core/index";

const ENTRY = resolve(import.meta.dirname, "../../src/core/index.ts");
const IMPORT = /(?:import|export)\s[^;]*?\sfrom\s+"([^"]+)"/g;

function importsOf(file: string): ReadonlyArray<string> {
  return Array.from(readFileSync(file, "utf8").matchAll(IMPORT), (match) => match[1] ?? "");
}

function reachableImports(entry: string): ReadonlyArray<string> {
  const seen = new Set<string>([entry]);
  const pending = [entry];
  const found: Array<string> = [];
  for (let file = pending.pop(); file !== undefined; file = pending.pop()) {
    for (const source of importsOf(file)) {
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
      isJSONArray,
      isJSONObject,
      isJSONValue,
    ];
    expect(functions.every((part) => typeof part === "function")).toBe(true);
  });

  it("imports nothing from React or the UI", () => {
    const sources = reachableImports(ENTRY);
    expect(sources.length).toBeGreaterThan(0);
    expect(sources.every((source) => source.startsWith("."))).toBe(true);
    expect(sources.some((source) => source.includes("/ui/"))).toBe(false);
  });
});
