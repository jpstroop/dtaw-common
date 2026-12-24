import type { Locator } from "@playwright/test";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { test } from "@playwright/test";

/** A point outside every dialog's panel, in CSS pixels from the window's corner. */
const OUTSIDE_PX = 3;

/** Enough presses in a row for browsers to close the top dialog, then it and the one under it. */
const REPEATED_ESCAPES = 7;

function dialog(page: Page, name: string): Locator {
  return page.getByRole("dialog", { name });
}

function button(page: Page, name: string): Locator {
  return page.getByRole("button", { name, exact: true });
}

async function pressOutside(page: Page): Promise<void> {
  await page.mouse.click(OUTSIDE_PX, OUTSIDE_PX);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/current/dialogs.html");
});

test("closes only the top dialog on Escape", async ({ page }) => {
  await button(page, "Show guide").click();
  await expect(dialog(page, "Guide")).toHaveAccessibleDescription("How it works");
  await button(page, "Ask").click();
  await expect(dialog(page, "Keep going?")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog(page, "Keep going?")).toBeHidden();
  await expect(dialog(page, "Guide")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog(page, "Guide")).toBeHidden();
});

test("closes on a press outside only the dialogs that ask to", async ({ page }) => {
  await button(page, "Show guide").click();
  await button(page, "Ask").click();
  await pressOutside(page);
  await expect(dialog(page, "Keep going?")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog(page, "Keep going?")).toBeHidden();
  await dialog(page, "Guide").getByText("How it works").click();
  await expect(dialog(page, "Guide")).toBeVisible();
  await pressOutside(page);
  await expect(dialog(page, "Guide")).toBeHidden();
});

test("returns focus to the button that opened a dialog", async ({ page }) => {
  const opener = button(page, "Show guide");
  for (const close of [
    (): Promise<void> => page.keyboard.press("Escape"),
    (): Promise<void> => button(page, "Close").click(),
    (): Promise<void> => pressOutside(page),
  ]) {
    await opener.focus();
    await page.keyboard.press("Enter");
    await expect(button(page, "Close")).toBeFocused();
    await close();
    await expect(dialog(page, "Guide")).toBeHidden();
    await expect(opener).toBeFocused();
  }
});

test("keeps focus in the dialog that takes another's place", async ({ page }) => {
  await button(page, "Show guide").click();
  await button(page, "Swap for steps").click();
  await expect(dialog(page, "Guide")).toBeHidden();
  await expect(button(page, "Swap for guide")).toBeFocused();
  await button(page, "Swap for guide").click();
  await expect(dialog(page, "Steps")).toBeHidden();
  await expect(button(page, "Close")).toBeFocused();
});

test("keeps a dialog that declines to close open and on top through repeated Escapes", async ({
  page,
}) => {
  await button(page, "Show guide").click();
  await button(page, "Edit").click();
  const edit = dialog(page, "Edit");
  for (let presses = 1; presses <= REPEATED_ESCAPES; presses += 1) {
    await page.keyboard.press("Escape");
    await expect(edit.getByText(`Declined: ${presses}`)).toBeVisible();
    await expect(button(page, "Done")).toBeFocused();
  }
  await button(page, "Done").click();
  await expect(edit).toBeHidden();
  await expect(dialog(page, "Guide")).toBeVisible();
  await button(page, "Edit").click();
  await expect(edit).toBeVisible();
});
