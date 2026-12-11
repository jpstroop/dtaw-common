import { vi } from "vitest";

/**
 * Stands in for the browser's media queries, which jsdom lacks, so the system prefers the light
 * color scheme or not. `vi.unstubAllGlobals` puts them back.
 */
export function systemPrefersLight(light: boolean): void {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: light && query === "(prefers-color-scheme: light)",
  }));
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
