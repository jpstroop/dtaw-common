import type { BrowserPage } from "./browserPage";

/** How the toolbar's title row is laid out on a phone's screen, in CSS pixels. */
export interface TitleRowFit {
  /** The vertical middles of the open design's name and of each button, from the row's top. */
  readonly middles: ReadonlyArray<number>;
  /** The bottom of the open design's name, from the row's top. */
  readonly nameBottom: number;
  /** The top of the highest button, from the row's top. */
  readonly buttonsTop: number;
  /** The smallest width of the row's buttons. */
  readonly narrowest: number;
  /** The smallest height of the row's buttons. */
  readonly lowest: number;
  /** The width of the button that renames the design, or of the field while it is open. */
  readonly renameWidth: number;
  /** The height of the button that renames the design, or of the field while it is open. */
  readonly renameHeight: number;
  /** How far the row's parts reach past its sides. */
  readonly overflow: number;
  /** How far the page, or its header, reaches past the window's sides. */
  readonly pageOverflow: number;
  /** How far the header reaches below the top of the element under it. */
  readonly overlap: number;
}

/**
 * Measures the title row in the page this runs in, with the element that `below` finds under the
 * header. It throws when any of them is missing.
 */
export function measureTitleRow(below: string): TitleRowFit {
  const find = (selector: string): Element => {
    const found = document.querySelector(selector);
    if (found === null) throw new Error(`The page has no ${selector}.`);
    return found;
  };
  const row = find(".dtaw-toolbar-row");
  const name = find(".dtaw-toolbar-row .dtaw-open-design");
  const rename = find(
    ".dtaw-toolbar-row .dtaw-open-design :is(button.dtaw-open-name, .dtaw-input)",
  ).getBoundingClientRect();
  const header = find(".dtaw-header");
  const { left, right, bottom } = header.getBoundingClientRect();
  const origin = row.getBoundingClientRect().top;
  const buttons = Array.from(row.querySelectorAll(":scope > button"), (el) =>
    el.getBoundingClientRect(),
  );
  const named = name.getBoundingClientRect();
  const middle = (box: DOMRect): number => Math.round(box.top + box.height / 2 - origin);
  const page = document.documentElement;
  return {
    middles: [named, ...buttons].map(middle),
    nameBottom: Math.round(named.bottom - origin),
    buttonsTop: Math.round(Math.min(...buttons.map((box) => box.top)) - origin),
    narrowest: Math.min(...buttons.map((box) => box.width)),
    lowest: Math.min(...buttons.map((box) => box.height)),
    renameWidth: rename.width,
    renameHeight: rename.height,
    overflow: Math.max(row.scrollWidth - row.clientWidth, name.scrollWidth - name.clientWidth),
    pageOverflow: Math.max(
      0,
      page.scrollWidth - page.clientWidth,
      header.scrollWidth - header.clientWidth,
      -left,
      right - innerWidth,
    ),
    overlap: Math.max(0, bottom - find(below).getBoundingClientRect().top),
  };
}

/**
 * Measures the title row on the page as it is now. `below` is a selector for the element under the
 * header, such as the app's workspace.
 */
export function titleRowFit(page: BrowserPage<string>, below: string): Promise<TitleRowFit> {
  return page.evaluate(measureTitleRow, below);
}
