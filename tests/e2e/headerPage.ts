import type { Locator } from "@playwright/test";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import type { Scenario } from "./page/scenario";
import { scenarioQuery } from "./page/scenario";

/** The build of the package that a page shows: the working tree's or the latest release's. */
export type Build = "current" | "previous";

/** A name too long for a phone's screen in any font. */
export const LONG_NAME =
  "Walnut blanket chest with a sliding till, bracket feet and half-blind dovetails throughout";

/** The custom property the page takes its letter spacing from, to stand in for wider fonts. */
export const LETTER_SPACING = "--test-letter-spacing";

/** Every way the header shows whether a design is saved, starting with a saved one. */
export const SAVE_STATES = [
  { status: "saved", unsaved: false },
  { status: "notSaved", unsaved: false },
  { status: "notSaved", unsaved: true },
  { status: "saving", unsaved: true },
] as const satisfies ReadonlyArray<Omit<Scenario, "name">>;

/** The widths of phones' screens, in CSS pixels. */
export const PHONE_WIDTHS = [320, 375, 412] as const;

/** Widths past a phone's screen, in CSS pixels, from the narrowest. */
export const WIDE_WIDTHS = [601, 768, 1280] as const;

const HEIGHT = 700;

/** Sets the window's width in CSS pixels, before the page opens. */
export async function setWidth(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: HEIGHT });
}

/** Opens the page with the header showing `scenario`, and waits for the design's name. */
export async function openHeader(
  page: Page,
  scenario: Scenario,
  build: Build = "current",
): Promise<void> {
  await page.goto(`/${build}/${scenarioQuery(scenario)}`);
  await expect(page.getByRole("button", { name: `Rename ${scenario.name}` })).toBeVisible();
}

/** The phone row's button that shows the open design's name and renames it. */
export function rename(page: Page): Locator {
  return page.locator(".dtaw-toolbar-row").getByRole("button", { name: /^Rename / });
}

/** Clicks {@link rename}'s button and returns the field that takes its place. */
export async function openField(page: Page): Promise<Locator> {
  await rename(page).click();
  const field = page.locator(".dtaw-toolbar-row").getByRole("textbox", { name: "Design name" });
  await expect(field).toBeVisible();
  return field;
}
