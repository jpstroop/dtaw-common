import type { BrowserPage } from "./browserPage";

/** A font for the part of the page that `selector` finds. */
export interface FontSetting {
  readonly selector: string;
  /** The font's family, or undefined for the part's own font. */
  readonly family: string | undefined;
}

/** Sets the font in the page this runs in. It throws when nothing matches the selector. */
export function applyFont({ selector, family }: FontSetting): void {
  const part = document.querySelector<HTMLElement>(selector);
  if (part === null) throw new Error(`The page has no ${selector}.`);
  part.style.setProperty("--sans", family ?? "");
}

/**
 * Sets the part of the page that `selector` finds in the font `family`, or back in its own font
 * when `family` is undefined.
 */
export function setFont(
  page: BrowserPage<FontSetting>,
  selector: string,
  family: string | undefined,
): Promise<void> {
  return page.evaluate(applyFont, { selector, family });
}
