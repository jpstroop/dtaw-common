/**
 * What the helpers use of Playwright's `Page`: running a function in the page with an argument.
 */
export interface BrowserPage<A> {
  readonly evaluate: <R>(run: (argument: A) => R, argument: A) => Promise<R>;
}
