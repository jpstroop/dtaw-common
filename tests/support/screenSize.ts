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
  /** Makes the screen a phone's, or a wider one, telling the listeners when that changes. */
  readonly setPhone: (phone: boolean) => void;
  /** How many listeners are following the screen's size. */
  readonly listening: () => number;
}

function standInScreen(phoneQuery: string): ScreenSize {
  let phone = false;
  const listeners = new Set<() => void>();
  return {
    matchMedia: (media) => ({
      media,
      matches: phone && media === phoneQuery,
      addEventListener: (_type, listener): void => {
        listeners.add(listener);
      },
      removeEventListener: (_type, listener): void => {
        listeners.delete(listener);
      },
    }),
    setPhone: (next): void => {
      if (next === phone) return;
      phone = next;
      for (const listener of [...listeners]) listener();
    },
    listening: () => listeners.size,
  };
}

/**
 * jsdom has no media queries: this stands in for them on a wide screen, which `setPhone` narrows
 * to a phone's, which `(max-width: 600px)` matches. No other query matches.
 */
export const screenSize = standInScreen("(max-width: 600px)");
