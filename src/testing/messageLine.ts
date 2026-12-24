/** The message in the page's `MessageBar`. It throws when the page has no message bar. */
export function messageLine(): HTMLElement {
  const found = document.querySelector<HTMLElement>(".dtaw-message-bar .dtaw-message");
  if (found === null) throw new Error("The page has no message bar.");
  return found;
}
