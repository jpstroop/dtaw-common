import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { onTestFinished } from "vitest";
import { vi } from "vitest";
import { mediaQuery } from "../../src/testing/mediaQuery";

const COARSE = "(pointer: coarse)";
const LIGHT = "(prefers-color-scheme: light)";

function matching(): ReadonlyArray<boolean> {
  return [COARSE, LIGHT].map((query) => window.matchMedia(query).matches);
}

function stub(): unknown {
  return Object.getOwnPropertyDescriptor(window, "matchMedia")?.value;
}

describe("mediaQuery", () => {
  it("answers for its own query, and leaves others as they were", () => {
    expect(matching()).toEqual([false, false]);
    const coarse = mediaQuery(COARSE, true);
    expect(matching()).toEqual([true, false]);
    mediaQuery(LIGHT, true);
    expect(matching()).toEqual([true, true]);
    coarse.change(false);
    expect(matching()).toEqual([false, true]);
    expect(window.matchMedia(COARSE).media).toBe(COARSE);
  });

  it("tells the listeners of either kind as the query changes, until they stop following", () => {
    const coarse = mediaQuery(COARSE, false);
    const listener = vi.fn<(event: Event) => void>();
    const holder = { handleEvent: vi.fn<(event: Event) => void>() };
    const list = window.matchMedia(COARSE);
    list.addEventListener("change", listener);
    list.addEventListener("change", holder);
    expect(coarse.listeners()).toBe(2);
    coarse.change(true);
    for (const heard of [listener, holder.handleEvent]) {
      expect(heard).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: "change" }));
    }
    window.matchMedia(COARSE).removeEventListener("change", listener);
    list.removeEventListener("change", holder);
    expect(coarse.listeners()).toBe(0);
    coarse.change(false);
    expect(listener).toHaveBeenCalledOnce();
  });

  it("puts the page's media queries back when the test finishes, however many it stubbed", () => {
    const before = stub();
    onTestFinished(() => {
      expect(stub()).toBe(before);
    });
    mediaQuery(COARSE, true);
    mediaQuery(COARSE, false);
    expect(stub()).not.toBe(before);
  });

  it("says what to do when the page has no media queries", () => {
    const original = Object.getOwnPropertyDescriptor(window, "matchMedia");
    if (original === undefined) throw new Error("The page has no media queries.");
    onTestFinished(() => {
      Object.defineProperty(window, "matchMedia", original);
    });
    Reflect.deleteProperty(window, "matchMedia");
    expect(() => mediaQuery(COARSE, true)).toThrow(/call setUpDom/);
  });
});
