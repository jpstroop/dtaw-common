import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { unmatchedQuery } from "./mediaQuery";
import { memoryStorage } from "./memoryStorage";

/** The page's local storage once {@link setUpDom} has run. */
export const pageStorage = memoryStorage();

const sessionStorage = memoryStorage();

function define(target: object, name: string, value: unknown): void {
  Object.defineProperty(target, name, { value, configurable: true });
}

/**
 * Stands in for what jsdom lacks, and clears the page after each test. Call it once, in a setup
 * file for tests that run in jsdom.
 *
 * - Local and session storage are in memory; Node's own would otherwise shadow jsdom's.
 * - Opening a dialog as a modal and closing it set and clear `open`.
 * - No media query matches until {@link mediaQuery} makes one match.
 * - Capturing a pointer and releasing it do nothing.
 *
 * After each test it unmounts what was rendered, lets saves that were waiting finish, empties both
 * storages, and takes the chosen theme off the page.
 */
export function setUpDom(): void {
  define(window, "localStorage", pageStorage);
  define(window, "sessionStorage", sessionStorage);
  define(window, "matchMedia", unmatchedQuery);
  for (const method of ["setPointerCapture", "releasePointerCapture"]) {
    define(Element.prototype, method, () => undefined);
  }
  define(HTMLDialogElement.prototype, "showModal", function (this: HTMLDialogElement): void {
    this.open = true;
  });
  define(HTMLDialogElement.prototype, "close", function (this: HTMLDialogElement): void {
    this.open = false;
  });
  const realTimeout = globalThis.setTimeout;
  afterEach(async () => {
    cleanup();
    await new Promise((resolve) => realTimeout(resolve, 0));
    for (const storage of [pageStorage, sessionStorage]) {
      storage.refuse(undefined);
      storage.clear();
    }
    document.documentElement.removeAttribute("data-theme");
  });
}
