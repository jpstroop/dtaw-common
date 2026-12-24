import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";

const CSS = readFileSync(resolve(import.meta.dirname, "../../src/style/tokens.css"), "utf8");

const COLORS: ReadonlyArray<string> = [
  "ink",
  "muted",
  "faint",
  "line",
  "line-soft",
  "line-strong",
  "page",
  "panel",
  "panel-soft",
  "blue",
  "blue-dark",
  "blue-tint",
  "ok",
  "warn",
  "err",
  "wood",
  "shadow",
];

const BRAND: Readonly<Record<string, string>> = {
  "brand-wood": "#8a6a45",
  "brand-blue": "#2f6fd6",
};

const SIZES: ReadonlyArray<string> = [
  "sans",
  "mono",
  "touch-target",
  ...Array.from({ length: 9 }, (_, step) => `space-${step + 1}`),
  ...["xs", "sm", "md", "lg", "xl", "2xl"].map((size) => `text-${size}`),
];

function declared(): ReadonlyMap<string, string> {
  return new Map(
    Array.from(CSS.matchAll(/^\s*--([a-z0-9-]+):\s*([^;]+);/gm), (match) => [
      match[1] ?? "",
      match[2] ?? "",
    ]),
  );
}

describe("the tokens", () => {
  it("declare each color once, with a light and a dark value", () => {
    const tokens = declared();
    expect(CSS.match(/^\s*--[a-z0-9-]+:/gm)).toHaveLength(tokens.size);
    expect([...tokens.keys()].sort()).toEqual([...COLORS, ...Object.keys(BRAND), ...SIZES].sort());
    for (const color of COLORS) {
      expect(tokens.get(color)).toMatch(
        /^light-dark\((#[0-9a-f]{6}|rgb\([^)]*\)), (#[0-9a-f]{6}|rgb\([^)]*\))\)$/,
      );
    }
  });

  it("keep the logo colors the same in both themes", () => {
    const tokens = declared();
    for (const [name, value] of Object.entries(BRAND)) {
      expect(tokens.get(name)).toBe(value);
    }
  });

  it("make a touch target 44 px", () => {
    expect(declared().get("touch-target")).toBe("44px");
  });

  it("are dark unless the html element or the system asks for light", () => {
    const rules = CSS.replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\s+/g, " ")
      .match(/[^{};]+\{ color-scheme: [a-z]+;/g)
      ?.map((rule) => rule.trim());
    expect(rules).toEqual([
      ":root { color-scheme: dark;",
      ":root:not([data-theme]) { color-scheme: light;",
      ':root[data-theme="light"] { color-scheme: light;',
    ]);
    expect(CSS).toContain("@media (prefers-color-scheme: light) {\n  :root:not([data-theme]) {");
  });
});
