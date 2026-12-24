import type { Locator } from "@playwright/test";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { test } from "@playwright/test";

function radio(page: Page, name: string): Locator {
  return page.getByRole("radio", { name });
}

/** Checks that the choice `name` is focused and is the only one chosen. */
async function expectChosen(page: Page, name: string): Promise<void> {
  await expect(radio(page, name)).toBeFocused();
  await expect(page.getByRole("radio", { checked: true })).toHaveText([name]);
}

/** The key that tabs to every button: on a Mac, Safari's Tab alone skips them. */
function tabKey(browserName: string): string {
  return browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
}

test.beforeEach(async ({ page }) => {
  await page.goto("/current/segmented.html");
  await expect(page.getByRole("radiogroup", { name: "Sides" })).toBeVisible();
});

test("moves to and chooses the next or previous choice with the arrow keys", async ({ page }) => {
  await radio(page, "Mirrored").focus();
  for (const [key, name] of [
    ["ArrowRight", "Two-sided"],
    ["ArrowRight", "One-sided"],
    ["ArrowDown", "Mirrored"],
    ["ArrowLeft", "One-sided"],
    ["ArrowLeft", "Two-sided"],
    ["ArrowUp", "Mirrored"],
  ] as const) {
    await page.keyboard.press(key);
    await expectChosen(page, name);
  }
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("is one tab stop, at the choice made", async ({ page, browserName }) => {
  const tab = tabKey(browserName);
  const before = page.getByRole("button", { name: "Before" });
  const after = page.getByRole("button", { name: "After" });
  await before.focus();
  await page.keyboard.press(tab);
  await expectChosen(page, "Mirrored");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press(tab);
  await expect(after).toBeFocused();
  await page.keyboard.press(`Shift+${tab}`);
  await expectChosen(page, "Two-sided");
  await page.keyboard.press(`Shift+${tab}`);
  await expect(before).toBeFocused();
});

test("shows the focus ring on the choice an arrow key moves to after a click", async ({ page }) => {
  await radio(page, "One-sided").click();
  await expect(page.getByRole("radio", { checked: true })).toHaveText(["One-sided"]);
  await radio(page, "One-sided").focus();
  await page.keyboard.press("ArrowRight");
  await expectChosen(page, "Mirrored");
  await expect(radio(page, "Mirrored")).toHaveCSS("outline-style", "solid");
});
