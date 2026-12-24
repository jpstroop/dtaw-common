import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { NARROW_PHONE_SCREEN } from "../../src/ui/screen/usePhoneScreen";
import { PHONE_SCREEN } from "../../src/ui/screen/usePhoneScreen";

function sheet(name: string): string {
  return readFileSync(resolve(import.meta.dirname, "../../src/style", name), "utf8").replace(
    /\/\*[\s\S]*?\*\//g,
    "",
  );
}

const CSS = sheet("components.css");
const TOKENS = sheet("tokens.css");

interface Rule {
  readonly selector: string;
  readonly declarations: ReadonlyArray<readonly [string, string]>;
}

function rules(): ReadonlyArray<Rule> {
  return Array.from(CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g), (match) => ({
    selector: (match[1] ?? "").trim(),
    declarations: (match[2] ?? "")
      .split(";")
      .map((declaration) => declaration.trim())
      .filter((declaration) => declaration !== "")
      .map((declaration): readonly [string, string] => {
        const colon = declaration.indexOf(":");
        return [declaration.slice(0, colon).trim(), declaration.slice(colon + 1).trim()];
      }),
  }));
}

function declarations(property: RegExp): ReadonlyArray<string> {
  return rules().flatMap(({ declarations: all }) =>
    all.filter(([name]) => property.test(name)).map(([, value]) => value),
  );
}

function rule(selector: string): ReadonlyArray<readonly [string, string]> {
  return rules().find((found) => found.selector === selector)?.declarations ?? [];
}

/** The spaces in a value: each word, or each token added up or taken away in a `calc()`. */
function spacesIn(value: string): ReadonlyArray<string> {
  return value
    .replace(/calc\(((?:[^()]|\([^()]*\))*)\)/g, (_, sum: string) =>
      sum.replace(/^-1 \* /, "").replaceAll(" + ", " "),
    )
    .split(/\s+/);
}

describe("the component styles", () => {
  it("are rules of plain declarations", () => {
    expect(rules().length).toBeGreaterThan(50);
    for (const { declarations: all } of rules()) {
      for (const [name, value] of all) {
        expect(name).toMatch(/^[a-z-]+$/);
        expect(value).not.toBe("");
      }
    }
  });

  it("use only the tokens' custom properties, and declare none of their own", () => {
    const declared = new Set(Array.from(TOKENS.matchAll(/^\s*(--[a-z0-9-]+):/gm), (m) => m[1]));
    const used = Array.from(CSS.matchAll(/var\((--[a-z0-9-]+)\)/g), (match) => match[1]);
    expect(used.length).toBeGreaterThan(0);
    expect(used.filter((name) => !declared.has(name))).toEqual([]);
    expect(CSS).not.toMatch(/^\s*--/m);
  });

  it("take every color from the tokens, but for the dialog's backdrop", () => {
    expect(CSS).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(CSS).not.toMatch(/\b(hsl|hwb|lab|lch|oklab|oklch)\(/);
    const literal = rules().filter(({ declarations: all }) =>
      all.some(([, value]) => /\brgba?\(/.test(value)),
    );
    expect(literal.map(({ selector }) => selector)).toEqual([".dtaw-dialog::backdrop"]);
  });

  it("take every font, type size and space from the tokens", () => {
    const fonts = declarations(/^font-family$/);
    const sizes = declarations(/^font-size$/);
    const spaces = declarations(/^((padding|margin|gap)(-[a-z]+)?|top|right|bottom|left)$/).flatMap(
      spacesIn,
    );
    expect([fonts.length, sizes.length, spaces.length].every((count) => count > 0)).toBe(true);
    expect(fonts.filter((value) => value !== "var(--sans)")).toEqual([]);
    expect(sizes.filter((value) => !/^var\(--text-[a-z0-9]+\)$/.test(value))).toEqual([]);
    expect(spaces.filter((value) => !/^(0|auto|var\(--space-[1-9]\))$/.test(value))).toEqual([]);
  });

  it("take the size of every touch target from the token", () => {
    expect(CSS).not.toMatch(/\b44px\b/);
    const targets = rules().flatMap(({ selector, declarations: all }) =>
      all
        .filter(([, value]) => value === "var(--touch-target)")
        .map(([name]) => `${selector.replace(/\s+/g, " ")}: ${name}`),
    );
    expect(targets).toEqual([
      ".dtaw-toolbar-row > .dtaw-open-design > button.dtaw-open-name: min-width",
      ".dtaw-toolbar-row > .dtaw-open-design > button.dtaw-open-name: min-height",
      ".dtaw-toolbar-row > .dtaw-open-design > .dtaw-input: min-width",
      ".dtaw-toolbar-row > .dtaw-open-design > .dtaw-input: min-height",
      ".dtaw-toolbar-row .dtaw-button, .dtaw-sheet .dtaw-button: min-height",
      ".dtaw-toolbar-row .dtaw-button: min-width",
      ".dtaw-sheet-items .dtaw-autosave: min-height",
      ".dtaw-sheet-items .dtaw-icon-button: min-width",
    ]);
  });

  it("change only at the widths of the phone's and the narrow phone's media queries", () => {
    const queries = Array.from(CSS.matchAll(/@media\s+([^{]+?)\s*\{/g), (match) => match[1]);
    expect(new Set(queries)).toEqual(new Set([PHONE_SCREEN, NARROW_PHONE_SCREEN]));
  });

  it("inset from the viewport's edges by the space tokens", () => {
    const viewport = rules().flatMap(({ declarations: all }) =>
      all.flatMap(([, value]) => value.match(/100v[wh][^,)]*\)?/g) ?? []),
    );
    expect(viewport.length).toBeGreaterThan(0);
    expect(
      viewport.filter((value) => !/^100v[wh]( - \d \* var\(--space-[1-9]\))?$/.test(value)),
    ).toEqual([]);
  });

  it("keep room for the widest save status, so the header keeps its height", () => {
    expect(rule(".dtaw-save-status")).toContainEqual(["display", "inline-grid"]);
    expect(rule(".dtaw-save-line")).toEqual(
      expect.arrayContaining([
        ["grid-area", "1 / 1"],
        ["display", "flex"],
        ["align-items", "center"],
        ["gap", "var(--space-4)"],
      ]),
    );
    expect(rule(".dtaw-save-line").map(([name]) => name)).not.toContain("flex-wrap");
    expect(rule(".dtaw-save-sizer")).toEqual(
      expect.arrayContaining([
        ["visibility", "hidden"],
        ["font-size", "var(--text-sm)"],
      ]),
    );
  });

  it("widen the field that renames a design to 18rem, without counting it as the name's room", () => {
    expect(rule(".dtaw-name-place:has(> .dtaw-input)")).toEqual(
      expect.arrayContaining([
        ["flex-grow", "1"],
        ["min-width", "fit-content"],
        ["max-width", "min(18rem, 100%)"],
      ]),
    );
  });

  it("name every class with the dtaw- prefix", () => {
    const classes = Array.from(
      new Set(rules().flatMap(({ selector }) => selector.match(/\.[a-zA-Z][\w-]*/g) ?? [])),
    );
    expect(classes.length).toBeGreaterThan(30);
    expect(classes.filter((name) => !name.startsWith(".dtaw-"))).toEqual([]);
  });

  it("style the header, panels, buttons, choices, fields, dialogs and the message bar", () => {
    const selectors = new Set(rules().map(({ selector }) => selector));
    for (const selector of [
      ".dtaw-header",
      ".dtaw-header-title",
      ".dtaw-header-actions",
      ".dtaw-panel",
      ".dtaw-heading",
      ".dtaw-button",
      ".dtaw-button-primary",
      ".dtaw-icon-button",
      ".dtaw-segmented",
      ".dtaw-segment",
      ".dtaw-field",
      ".dtaw-field-row",
      ".dtaw-label",
      ".dtaw-input",
      ".dtaw-hint",
      ".dtaw-problem",
      ".dtaw-check",
      ".dtaw-dialog",
      ".dtaw-dialog-narrow",
      ".dtaw-dialog-wide",
      ".dtaw-dialog-body",
      ".dtaw-dialog-head",
      ".dtaw-dialog-title",
      ".dtaw-dialog-text",
      ".dtaw-dialog-buttons",
      ".dtaw-message-bar",
      ".dtaw-message",
      ".dtaw-level-ok",
      ".dtaw-level-err",
      ".dtaw-toolbar",
      ".dtaw-toolbar-buttons",
      ".dtaw-toolbar-phone",
      ".dtaw-toolbar-row",
      ".dtaw-header-actions:has(.dtaw-toolbar-phone)",
      ".dtaw-toolbar-row > .dtaw-open-design > .dtaw-open-name",
      ".dtaw-toolbar-row > .dtaw-open-design > button.dtaw-open-name",
      ".dtaw-toolbar-row .dtaw-open-name > .dtaw-icon",
      ".dtaw-toolbar-row > .dtaw-open-design > .dtaw-input",
      ".dtaw-toolbar-row .dtaw-button",
      ".dtaw-sheet-items .dtaw-autosave",
      ".dtaw-sheet-items",
      ".dtaw-autosave",
      ".dtaw-open-design",
      ".dtaw-open-name",
      ".dtaw-name-place",
      ".dtaw-name-place:has(> .dtaw-input)",
      ".dtaw-name-place > .dtaw-input",
      ".dtaw-name-sizer",
      ".dtaw-unsaved-mark",
      ".dtaw-status",
      ".dtaw-save-status",
      ".dtaw-save-line",
      ".dtaw-save-sizer",
      ".dtaw-file-input",
      ".dtaw-saved-list",
      ".dtaw-saved-item",
    ]) {
      expect(selectors).toContain(selector);
    }
  });
});
