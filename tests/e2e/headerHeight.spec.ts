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

/**
 * The edges of the header, the open design's name or its field, and everything around it, at each
 * of {@link SPACINGS}.
 */
function layouts(page: Page): Promise<ReadonlyArray<ReadonlyArray<string>>> {
  return page.evaluate(
    ({ property, spacings }) => {
      const around = Array.from(
        document.querySelectorAll(
          "header, h1, .dtaw-save-status, .dtaw-status, .dtaw-header-actions, .dtaw-header-actions *",
        ),
      );
      const name = document.querySelector("button.dtaw-open-name, header .dtaw-input");
      if (name === null) throw new Error("The header has no name.");
      return spacings.map((spacing) => {
        document.body.style.setProperty(property, `${spacing / 100}em`);
        return [name, ...around].map((el, index) => {
          const { left, top, width, height } = el.getBoundingClientRect();
          const box = [left, top, width, height].map((edge) => edge.toFixed(1)).join(" ");
          return `${index === 0 ? "name" : `${el.tagName} ${el.getAttribute("class") ?? ""}`}: ${box}`;
        });
      });
    },
    { property: LETTER_SPACING, spacings: SPACINGS },
  );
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
    test(`renaming moves nothing in the header at ${width} px with ${actions}`, async ({
      page,
    }) => {
      await setWidth(page, width);
      for (const name of ["Box", ...NAMES]) {
        await openHeader(page, { name, ...SAVE_STATES[0], themeOnly });
        const closed = await layouts(page);
        const field = await openField(page);
        expect(await layouts(page), `"${name}", field open`).toEqual(closed);
        await field.fill(`${name}, ${LONG_NAME}`);
        expect(await layouts(page), `"${name}", typing`).toEqual(closed);
        await field.blur();
        await expect(rename(page)).toBeVisible();
        expect(await layouts(page), `"${name}", field closed`).toEqual(closed);
      }
    });
  }
}
