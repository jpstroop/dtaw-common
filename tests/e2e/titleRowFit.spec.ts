import { expect } from "@playwright/test";
import { test } from "@playwright/test";
import { setFont } from "../../src/testing/index";
import { titleRowFit } from "../../src/testing/index";
import { LONG_NAME } from "./headerPage";
import { openField } from "./headerPage";
import { openHeader } from "./headerPage";
import { PHONE_WIDTHS } from "./headerPage";
import { setWidth } from "./headerPage";

/** The smallest width and height of a touch target, in CSS pixels. */
const TARGET_PX = 44;

/** How far the row is pushed past the window, and the page's main part up over the header. */
const PUSH_PX = 50;

/** The widest screen where the name takes a line of its own, in CSS pixels. */
const NARROW_PX = 359;

const UNSAVED = { name: LONG_NAME, status: "notSaved", unsaved: true } as const;

for (const width of PHONE_WIDTHS) {
  for (const family of [undefined, "monospace"]) {
    test(`fits the title row at ${width} px in ${family ?? "the page's"} font`, async ({
      page,
    }) => {
      await setWidth(page, width);
      await openHeader(page, UNSAVED);
      await setFont(page, "body", family);
      for (const open of [false, true]) {
        if (open) await openField(page);
        const fit = await titleRowFit(page, "main");
        expect(fit).toMatchObject({ overflow: 0, pageOverflow: 0, overlap: 0 });
        expect(fit.middles).toHaveLength(5);
        const [name = NaN, first = NaN, ...others] = fit.middles;
        expect(others).toEqual([first, first, first]);
        if (width <= NARROW_PX) expect(fit.nameBottom).toBeLessThanOrEqual(fit.buttonsTop);
        else expect(Math.abs(name - first)).toBeLessThanOrEqual(1);
        const sizes = [fit.narrowest, fit.lowest, fit.renameWidth, fit.renameHeight];
        expect(Math.min(...sizes)).toBeGreaterThanOrEqual(TARGET_PX);
      }
    });
  }
}

test("measures what reaches past the window and under the header", async ({ page }) => {
  await setWidth(page, PHONE_WIDTHS[0]);
  await openHeader(page, UNSAVED);
  const before = await page.locator("main").boundingBox();
  const header = await page.locator("header").boundingBox();
  if (before === null || header === null) throw new Error("The page isn't laid out.");
  const gap = before.y - header.y - header.height;
  await page.evaluate((push) => {
    const main = document.querySelector("main");
    const row = document.querySelector<HTMLElement>("header");
    if (main === null || row === null) throw new Error("The page isn't laid out.");
    main.style.marginTop = `${-push}px`;
    row.style.width = `${innerWidth + push}px`;
  }, PUSH_PX);
  const fit = await titleRowFit(page, "main");
  expect(fit.overlap).toBeCloseTo(PUSH_PX - gap, 1);
  expect(fit.pageOverflow).toBeGreaterThanOrEqual(PUSH_PX);
});

test("sets the page in a font and puts its own back", async ({ page }) => {
  const font = (): Promise<string> =>
    page.locator("body").evaluate((body) => getComputedStyle(body).fontFamily);
  await openHeader(page, UNSAVED);
  const own = await font();
  await setFont(page, "body", "monospace");
  expect(await font()).toBe("monospace");
  await setFont(page, "body", undefined);
  expect(await font()).toBe(own);
});
