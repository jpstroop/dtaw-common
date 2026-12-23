import { mkdir } from "node:fs/promises";
import { writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { expect } from "@playwright/test";
import { test } from "@playwright/test";
import { LONG_NAME } from "./headerPage";
import { openHeader } from "./headerPage";
import { SAVE_STATES } from "./headerPage";
import { setWidth } from "./headerPage";
import { WIDE_WIDTHS } from "./headerPage";

const NAMES = ["Box", LONG_NAME] as const;

for (const width of WIDE_WIDTHS) {
  test(`the header looks as it did in the previous release at ${width} px`, async ({
    page,
  }, testInfo) => {
    await setWidth(page, width);
    for (const [index, name] of NAMES.entries()) {
      for (const state of SAVE_STATES) {
        const picture = `${index}-${state.status}-${state.unsaved ? "marked" : "plain"}.png`;
        const previous = testInfo.snapshotPath(picture);
        await openHeader(page, { name, ...state }, "previous");
        await mkdir(dirname(previous), { recursive: true });
        await writeFile(previous, await page.screenshot());
        await openHeader(page, { name, ...state });
        expect(await page.screenshot()).toMatchSnapshot(picture, { threshold: 0 });
      }
    }
  });
}
