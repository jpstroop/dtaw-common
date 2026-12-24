import { afterEach } from "vitest";
import { beforeEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { titleRowFit } from "../../src/testing/titleRowFit";
import type { TitleRowFit } from "../../src/testing/titleRowFit";
import { thisPage } from "../support/thisPage";

const PAGE = `
  <header class="dtaw-header">
    <div class="dtaw-toolbar-row">
      <span class="dtaw-open-design"><button class="dtaw-open-name">Box</button></span>
      <button id="save">Save</button>
      <button id="menu">Menu</button>
    </div>
  </header>
  <main></main>
`;

function find(selector: string): Element {
  const found = document.querySelector(selector);
  if (found === null) throw new Error(`No ${selector}.`);
  return found;
}

/** Puts an element at these edges and sizes, which jsdom doesn't lay out. */
function place(selector: string, x: number, y: number, width: number, height: number): void {
  Object.defineProperty(find(selector), "getBoundingClientRect", {
    value: () => new DOMRect(x, y, width, height),
    configurable: true,
  });
}

/** Makes an element's contents this much wider than it is. */
function overfill(selector: string, by: number): void {
  Object.defineProperty(find(selector), "scrollWidth", { value: by, configurable: true });
}

function measure(): Promise<TitleRowFit> {
  return titleRowFit(thisPage(), "main");
}

beforeEach(() => {
  document.body.innerHTML = PAGE;
  place(".dtaw-header", 0, 0, innerWidth, 60);
  place(".dtaw-toolbar-row", 10, 10, 300, 46);
  place(".dtaw-open-design", 10, 11, 100, 44);
  place(".dtaw-open-name", 10, 11, 90, 45);
  place("#save", 120, 12, 50, 44);
  place("#menu", 180, 14, 60, 48);
  place("main", 0, 60, 320, 500);
});

afterEach(() => {
  document.body.innerHTML = "";
  Reflect.deleteProperty(document.documentElement, "scrollWidth");
});

describe("titleRowFit", () => {
  it("measures the row's parts from its top", async () => {
    expect(await measure()).toEqual({
      middles: [23, 24, 28],
      nameBottom: 45,
      buttonsTop: 2,
      narrowest: 50,
      lowest: 44,
      renameWidth: 90,
      renameHeight: 45,
      overflow: 0,
      pageOverflow: 0,
      overlap: 0,
    });
  });

  it("measures the field while the design is being renamed", async () => {
    find(".dtaw-open-design").innerHTML = '<input class="dtaw-input" />';
    place(".dtaw-input", 10, 11, 80, 46);
    expect(await measure()).toMatchObject({ renameWidth: 80, renameHeight: 46 });
  });

  it.each([".dtaw-toolbar-row", ".dtaw-open-design"])(
    "measures how far %s overflows",
    async (selector) => {
      overfill(selector, 7);
      expect((await measure()).overflow).toBe(7);
    },
  );

  it.each(["html", ".dtaw-header"])("measures how far %s scrolls sideways", async (selector) => {
    overfill(selector, 9);
    expect((await measure()).pageOverflow).toBe(9);
  });

  it("measures how far the header reaches past either side of the window", async () => {
    place(".dtaw-header", -5, 0, innerWidth, 60);
    expect((await measure()).pageOverflow).toBe(5);
    place(".dtaw-header", 6, 0, innerWidth, 60);
    expect((await measure()).pageOverflow).toBe(6);
  });

  it("measures how far the header covers the element under it", async () => {
    place("main", 0, 52, 320, 500);
    expect((await measure()).overlap).toBe(8);
  });

  it.each([".dtaw-toolbar-row", ".dtaw-open-design", ".dtaw-open-name", ".dtaw-header", "main"])(
    "fails when the page has no %s",
    async (selector) => {
      find(selector).remove();
      await expect(measure()).rejects.toThrow(/The page has no /);
    },
  );
});
