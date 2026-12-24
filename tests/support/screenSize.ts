/** A media query list as the stand-in gives it: what the package uses of one. */
export interface StandInQuery {
  readonly media: string;
  readonly matches: boolean;
  readonly addEventListener: (type: "change", listener: () => void) => void;
  readonly removeEventListener: (type: "change", listener: () => void) => void;
}

/** The browser's media queries as the component tests see them, on a screen that can be resized. */
export interface ScreenSize {
  /** Stands in for `window.matchMedia`. */
  readonly matchMedia: (media: string) => StandInQuery;
  /** Makes the query match or not, telling its listeners when that changes. */
  readonly setMatching: (media: string, matches: boolean) => void;
  /** Makes the screen a phone's, or a wider one, telling the listeners when that changes. */
  readonly setPhone: (phone: boolean) => void;
  /** How many listeners are following the query. */
  readonly listening: (media: string) => number;
  /** Makes every query stop matching, telling the listeners of each that did. */
  readonly reset: () => void;
}

function standInScreen(phoneQuery: string): ScreenSize {
  const matching = new Set<string>();
  const listeners = new Map<string, ReadonlySet<() => void>>();
  const following = (media: string): ReadonlySet<() => void> => listeners.get(media) ?? new Set();
  const setMatching = (media: string, matches: boolean): void => {
    if (matches === matching.has(media)) return;
    if (matches) matching.add(media);
    else matching.delete(media);
    for (const listener of following(media)) listener();
  };
  return {
    matchMedia: (media) => ({
      media,
      matches: matching.has(media),
      addEventListener: (_type, listener): void => {
        listeners.set(media, new Set([...following(media), listener]));
      },
      removeEventListener: (_type, listener): void => {
        listeners.set(media, new Set([...following(media)].filter((other) => other !== listener)));
      },
    }),
    setMatching,
    setPhone: (phone): void => {
      setMatching(phoneQuery, phone);
    },
    listening: (media) => following(media).size,
    reset: (): void => {
      for (const media of [...matching]) setMatching(media, false);
    },
  };
}

/**
 * jsdom has no media queries: this stands in for them on a wide screen, which `setPhone` narrows
 * to a phone's, which `(max-width: 600px)` matches. Any other query matches only once
 * `setMatching` makes it.
 */
export const screenSize = standInScreen("(max-width: 600px)");
