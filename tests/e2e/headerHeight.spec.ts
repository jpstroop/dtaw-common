import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { test } from "@playwright/test";
import type { Build } from "./headerPage";
import { LETTER_SPACING } from "./headerPage";
import { LONG_NAME } from "./headerPage";
import { openField } from "./headerPage";
import { openHeader } from "./headerPage";
import { PHONE_WIDTHS } from "./headerPage";
import { rename } from "./headerPage";
import { SAVE_STATES } from "./headerPage";
import { setWidth } from "./headerPage";
import { WIDE_WIDTHS } from "./headerPage";

/**
 * Letter spacings, in hundredths of an em, from the page's own font to one wider than Verdana. A
 * name that wraps does so at a different width in each font, so the sweep finds a change in height
 * whatever fonts the system has.
 */
const SPACINGS = Array.from({ length: 61 }, (_, step) => step / 2);

/** Names from one that fits the title's line to one that never does. */
const NAMES = ["Walnut chest", "Walnut chest with a sliding till", LONG_NAME] as const;

/**
 * Widths past a phone's screen where the actions sit beside the title or wrap below it, in CSS
 * pixels.
 */
const RENAMING_WIDTHS = [601, 620, 768, 900, 1024, 1280, 1600] as const;

/** The field's width where there is room, in CSS pixels: 18rem. */
const FIELD_WIDTH = 288;

/** How far apart two edges in the same place can be measured, in CSS pixels. */
const TOLERANCE = 0.1;

/** The header's height at each of {@link SPACINGS}. */
function heights(page: Page): Promise<ReadonlyArray<number>> {
  return page.evaluate(
    ({ property, spacings }) => {
      const header = document.querySelector("header");
      if (header === null) throw new Error("The page has no header.");
      return spacings.map((spacing) => {
        document.body.style.setProperty(property, `${spacing / 100}em`);
        return header.getBoundingClientRect().height;
      });
    },
    { property: LETTER_SPACING, spacings: SPACINGS },
  );
}

/** Where an element is, in CSS pixels. */
interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Where everything in the header is. */
interface Layout {
  /** The open design's name, or the field in its place. */
  readonly name: Box;
  /** The save status's room, then its text. */
  readonly status: ReadonlyArray<Box>;
  /** The header itself, the page's title, and the actions with everything in them. */
  readonly still: ReadonlyArray<Box>;
  /** How far right the name and the save status can reach. */
  readonly limit: number;
}

/** The header's layout at each of {@link SPACINGS}. */
function layouts(page: Page): Promise<ReadonlyArray<Layout>> {
  return page.evaluate(
    ({ property, spacings }) => {
      const find = (selector: string): Element => {
        const found = document.querySelector(selector);
        if (found === null) throw new Error(`The page has no ${selector}.`);
        return found;
      };
      const box = (el: Element): Box => {
        const { left, top, width, height } = el.getBoundingClientRect();
        return { left, top, width, height };
      };
      const header = find("header");
      const title = find(".dtaw-header-title");
      const actions = find(".dtaw-header-actions");
      const name = find("button.dtaw-open-name, header .dtaw-input");
      const status = [find(".dtaw-save-status"), find(".dtaw-status")];
      const still = [header, find("h1"), actions, ...actions.querySelectorAll("*")];
      const gap = parseFloat(getComputedStyle(header).columnGap);
      return spacings.map((spacing) => {
        document.body.style.setProperty(property, `${spacing / 100}em`);
        const beside = box(actions).top < title.getBoundingClientRect().bottom;
        return {
          name: box(name),
          status: status.map(box),
          still: still.map(box),
          limit: beside ? box(actions).left - gap : header.getBoundingClientRect().right,
        };
      });
    },
    { property: LETTER_SPACING, spacings: SPACINGS },
  );
}

/** The header's layout with the field open, worked out from its `closed` layout. */
function withField(closed: Layout): Layout {
  const { name, status, limit } = closed;
  const right = name.left + name.width;
  const beside = status.filter(({ left }) => left >= right);
  const reach = Math.max(right, ...beside.map(({ left, width }) => left + width));
  const width = Math.max(name.width, Math.min(FIELD_WIDTH, name.width + limit - reach));
  const slide = beside.length > 0 ? width - name.width : 0;
  return {
    ...closed,
    name: { ...name, width },
    status: status.map((box) => ({ ...box, left: box.left + slide })),
  };
}

/** Whether two layouts are the same to within {@link TOLERANCE}. */
function matches(one: Layout, other: Layout): boolean {
  const edges = ({ name, status, still, limit }: Layout): ReadonlyArray<number> => [
    limit,
    ...[name, ...status, ...still].flatMap(({ left, top, width, height }) => [
      left,
      top,
      width,
      height,
    ]),
  ];
  const others = edges(other);
  const all = edges(one);
  return (
    all.length === others.length &&
    all.every((edge, index) => Math.abs(edge - (others[index] ?? NaN)) <= TOLERANCE)
  );
}

/** Expects the header to be laid out as `expected` at each of {@link SPACINGS}. */
async function expectLayouts(
  page: Page,
  expected: ReadonlyArray<Layout>,
  shown: string,
): Promise<void> {
  const found = await layouts(page);
  const at = expected.findIndex((layout, index) => {
    const other = found[index];
    return other === undefined || !matches(layout, other);
  });
  expect(found[at], `${shown}, letter spacing ${String(SPACINGS[at])}`).toEqual(expected[at]);
}

for (const width of [...PHONE_WIDTHS, ...WIDE_WIDTHS]) {
  test(`the header keeps its height as the save status changes at ${width} px`, async ({
    page,
  }) => {
    await setWidth(page, width);
    const [saved, ...others] = SAVE_STATES;
    for (const name of NAMES) {
      await openHeader(page, { name, ...saved });
      const steady = await heights(page);
      for (const state of others) {
        await openHeader(page, { name, ...state });
        const shown = `"${name}", ${state.status}, ${state.unsaved ? "marked" : "plain"}`;
        expect(await heights(page), shown).toEqual(steady);
      }
    }
  });
}

for (const width of PHONE_WIDTHS) {
  test(`the header is as tall as in the previous release at ${width} px`, async ({ page }) => {
    await setWidth(page, width);
    const measured = async (build: Build): Promise<ReadonlyArray<ReadonlyArray<number>>> => {
      await openHeader(page, { name: LONG_NAME, ...SAVE_STATES[0] }, build);
      const named = await heights(page);
      await openField(page);
      return [named, await heights(page)];
    };
    expect(await measured("current")).toEqual(await measured("previous"));
  });
}

for (const width of RENAMING_WIDTHS) {
  for (const themeOnly of [false, true]) {
    const actions = themeOnly ? "only the theme switch" : "every action";
    test(`renaming moves only the save status, sideways, at ${width} px with ${actions}`, async ({
      page,
    }) => {
      await setWidth(page, width);
      for (const name of ["Box", ...NAMES]) {
        await openHeader(page, { name, ...SAVE_STATES[0], themeOnly });
        const closed = await layouts(page);
        const field = await openField(page);
        const open = closed.map(withField);
        await expectLayouts(page, open, `"${name}", field open`);
        await field.fill(`${name}, ${LONG_NAME}`);
        await expectLayouts(page, open, `"${name}", typing`);
        await field.blur();
        await expect(rename(page)).toBeVisible();
        await expectLayouts(page, closed, `"${name}", field closed`);
      }
    });
  }
}
