import type { BrowserPage } from "../../src/testing/browserPage";

/** Stands in for Playwright's page with the test's own, running each function in it. */
export function thisPage<A>(): BrowserPage<A> {
  return {
    evaluate: async (run, argument) => Promise.resolve().then(() => run(argument)),
  };
}
