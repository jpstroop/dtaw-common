import { vi } from "vitest";
import { mediaQuery } from "../../src/testing/mediaQuery";

/** Makes the system prefer the light color scheme or not, for the rest of the test. */
export function systemPrefersLight(light: boolean): void {
  mediaQuery("(prefers-color-scheme: light)", light);
}

/**
 * Makes reaching the browser's local storage at all throw `error`, as a sandboxed page does.
 * `vi.unstubAllGlobals` puts it back.
 */
export function unreachableStorage(error: Error): void {
  vi.stubGlobal("localStorage", undefined);
  Object.defineProperty(globalThis, "localStorage", {
    get(): never {
      throw error;
    },
    configurable: true,
  });
}
