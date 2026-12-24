import type { Locator } from "@playwright/test";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { test } from "@playwright/test";
import { LETTER_SPACING } from "./headerPage";
import { LONG_NAME } from "./headerPage";
import { openField } from "./headerPage";
import { openHeader } from "./headerPage";
import { PHONE_WIDTHS } from "./headerPage";
import { rename } from "./headerPage";
import { setWidth } from "./headerPage";

/** The smallest width and height of a touch target, in CSS pixels. */
const TARGET_PX = 44;

/**
 * The least of the name that is still of use, about four letters, in CSS pixels. The buttons' labels
 * take more of the row in a wider font, so this leaves room for the widest.
 */
const USABLE_NAME_PX = 32;

/** Rounding allowed between the edges of neighboring boxes, in CSS pixels. */
const ROUNDING_PX = 0.5;

/** The floating-point error allowed in a measured size, in CSS pixels. */
const MEASURING_PX = 0.01;

/** How far the pencil's middle may be from the name's, in CSS pixels. */
const CENTERING_PX = 1;

/** The page's own font, and spacing that makes it about as wide as Verdana. */
const FONTS = [
  { font: "the page's font", spacing: "normal" },
  { font: "a wide font", spacing: "0.1em" },
] as const;

/** A box's edges in the window, in CSS pixels. */
interface Edges {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

async function edges(target: Locator): Promise<Edges> {
  const box = await target.boundingBox();
  if (box === null) throw new Error("The target isn't laid out.");
  return { left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height };
}

function inside(inner: Edges, outer: Edges): boolean {
  return (
    inner.left >= outer.left - ROUNDING_PX &&
    inner.top >= outer.top - ROUNDING_PX &&
    inner.right <= outer.right + ROUNDING_PX &&
    inner.bottom <= outer.bottom + ROUNDING_PX
  );
}

function overlap(a: Edges, b: Edges): boolean {
  return (
    a.left < b.right - ROUNDING_PX &&
    b.left < a.right - ROUNDING_PX &&
    a.top < b.bottom - ROUNDING_PX &&
    b.top < a.bottom - ROUNDING_PX
  );
}

function row(page: Page): Locator {
  return page.locator(".dtaw-toolbar-row");
}

/** The row's Save, Undo, Redo and Menu. */
async function rowButtons(page: Page): Promise<ReadonlyArray<Locator>> {
  const buttons = row(page).locator(".dtaw-button");
  await expect(buttons).toHaveText(["Save", "Undo", "Redo", "Menu"]);
  return buttons.all();
}

async function openMenu(page: Page): Promise<Locator> {
  await row(page).getByRole("button", { name: "Menu" }).click();
  const sheet = page.getByRole("dialog", { name: "Menu" });
  await expect(sheet).toBeVisible();
  return sheet;
}

/** Checks that neither the page nor the header, its row or an open sheet scrolls sideways. */
async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const scrolling = await page.evaluate(() =>
    Array.from(document.querySelectorAll("html, .dtaw-header, .dtaw-toolbar-row, dialog"))
      .filter((el) => el.scrollWidth > el.clientWidth)
      .map((el) => `${el.tagName} ${el.className}: ${el.scrollWidth} in ${el.clientWidth}`),
  );
  expect(scrolling).toEqual([]);
}

async function expectTarget(target: Locator): Promise<void> {
  const { left, top, right, bottom } = await edges(target);
  const least = TARGET_PX - MEASURING_PX;
  expect(right - left, `width of ${target.toString()}`).toBeGreaterThanOrEqual(least);
  expect(bottom - top, `height of ${target.toString()}`).toBeGreaterThanOrEqual(least);
}

for (const width of PHONE_WIDTHS) {
  for (const { font, spacing } of FONTS) {
    test.describe(`the phone toolbar at ${width} px in ${font}`, () => {
      test.beforeEach(async ({ page }) => {
        await setWidth(page, width);
        await openHeader(page, { name: LONG_NAME, status: "notSaved", unsaved: true });
        await page.evaluate(
          ([property, value]) => {
            document.body.style.setProperty(property, value);
          },
          [LETTER_SPACING, spacing] as const,
        );
      });

      test("never scrolls sideways", async ({ page }) => {
        await expectNoSidewaysScroll(page);
        await openMenu(page);
        await expectNoSidewaysScroll(page);
        await page.getByRole("button", { name: "Close" }).click();
        await openField(page);
        await expectNoSidewaysScroll(page);
      });

      test("cuts the name with an ellipsis, leaving a usable width and the pencil", async ({
        page,
      }) => {
        const name = await rename(page).evaluate((el) => {
          const style = getComputedStyle(el);
          const left = parseFloat(style.paddingLeft);
          const right = parseFloat(style.paddingRight);
          return {
            ending: style.textOverflow,
            cut: el.scrollWidth > el.clientWidth,
            room: el.clientWidth - left - right,
            textRight: el.getBoundingClientRect().right - right,
          };
        });
        expect(name.ending).toBe("ellipsis");
        expect(name.cut).toBe(true);
        expect(name.room).toBeGreaterThanOrEqual(USABLE_NAME_PX);
        const pencil = await edges(rename(page).locator("svg"));
        expect(inside(pencil, await edges(rename(page)))).toBe(true);
        expect(pencil.left).toBeGreaterThanOrEqual(name.textRight - ROUNDING_PX);
      });

      test("keeps the rename button and field clear of the mark and the buttons", async ({
        page,
      }) => {
        const mark = row(page).getByRole("img", { name: "Unsaved changes" });
        const neighbors = [mark, ...(await rowButtons(page))];
        for (const find of [rename, openField]) {
          const name = await edges(await find(page));
          const { left, right } = await edges(row(page));
          expect(name.left).toBeGreaterThanOrEqual(left - ROUNDING_PX);
          expect(name.right).toBeLessThanOrEqual(right + ROUNDING_PX);
          for (const neighbor of neighbors) {
            expect(overlap(name, await edges(neighbor)), neighbor.toString()).toBe(false);
          }
        }
      });

      test("centers the pencil on the name", async ({ page }) => {
        const pencil = await edges(rename(page).locator("svg"));
        const text = await rename(page).evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el.firstChild ?? el);
          const { top, bottom } = range.getBoundingClientRect();
          return { top, bottom };
        });
        const offset = (pencil.top + pencil.bottom - text.top - text.bottom) / 2;
        expect(Math.abs(offset)).toBeLessThanOrEqual(CENTERING_PX);
      });

      test("gives a one-letter name a 44 px target", async ({ page }) => {
        await openHeader(page, { name: "I", status: "notSaved", unsaved: true });
        await expectTarget(rename(page));
      });

      test("gives a one-letter button in the row a 44 px target", async ({ page }) => {
        const undo = (await rowButtons(page))[1];
        if (undo === undefined) throw new Error("The row has no second button.");
        await undo.evaluate((el) => {
          el.textContent = "I";
        });
        await expectTarget(row(page).getByRole("button", { name: "I", exact: true }));
      });

      test("gives everything in the row and the sheet 44 px targets", async ({ page }) => {
        for (const button of await rowButtons(page)) await expectTarget(button);
        await expectTarget(rename(page));
        await expectTarget(await openField(page));
        const sheet = await openMenu(page);
        const targets = sheet.locator("button, label");
        await expect(targets).toHaveCount(9);
        for (const target of await targets.all()) await expectTarget(target);
      });
    });
  }
}
