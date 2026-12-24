import { onTestFinished } from "vitest";

/** A stand-in media query: whether it matches, and how many listen. */
export interface MediaStub {
  /** Makes the query match or not, telling every listener. */
  readonly change: (matches: boolean) => void;
  /** How many listeners are following the query. */
  readonly listeners: () => number;
}

/** The parts of a media query list that an app uses. */
export type MediaList = Pick<
  MediaQueryList,
  "media" | "matches" | "addEventListener" | "removeEventListener"
>;

type Listeners = Set<EventListenerOrEventListenerObject>;

function mediaList(media: string, matches: boolean, listeners: Listeners): MediaList {
  return {
    media,
    matches,
    addEventListener: (_type: string, listener: EventListenerOrEventListenerObject): void => {
      listeners.add(listener);
    },
    removeEventListener: (_type: string, listener: EventListenerOrEventListenerObject): void => {
      listeners.delete(listener);
    },
  };
}

/** Answers for any query in place of `window.matchMedia`: it doesn't match, nor ever changes. */
export function unmatchedQuery(media: string): MediaList {
  return mediaList(media, false, new Set());
}

/**
 * Makes `query` match while `matches`, for the rest of the test; any other query answers as it did
 * before, so stubs for different queries can be combined. It needs {@link setUpDom}, since jsdom
 * has no media queries.
 */
export function mediaQuery(query: string, matches: boolean): MediaStub {
  const original = Object.getOwnPropertyDescriptor(window, "matchMedia");
  if (original === undefined) {
    throw new Error("The page has no media queries: call setUpDom in the tests' setup file.");
  }
  const previous = window.matchMedia.bind(window);
  const listeners: Listeners = new Set();
  let matching = matches;
  Object.defineProperty(window, "matchMedia", {
    value: (asked: string): MediaList =>
      asked === query ? mediaList(asked, matching, listeners) : previous(asked),
    configurable: true,
  });
  onTestFinished(() => {
    Object.defineProperty(window, "matchMedia", original);
  });
  return {
    change: (next): void => {
      matching = next;
      for (const listener of [...listeners]) {
        if (typeof listener === "function") listener(new Event("change"));
        else listener.handleEvent(new Event("change"));
      }
    },
    listeners: () => listeners.size,
  };
}
