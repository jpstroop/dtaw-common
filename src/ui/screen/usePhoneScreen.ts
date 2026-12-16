import { useSyncExternalStore } from "react";

/** The media query for a phone's screen, where the toolbar folds its file actions into a menu. */
export const PHONE_SCREEN = "(max-width: 600px)";

function subscribe(onChange: () => void): () => void {
  const query = globalThis.matchMedia(PHONE_SCREEN);
  query.addEventListener("change", onChange);
  return () => {
    query.removeEventListener("change", onChange);
  };
}

function phone(): boolean {
  return globalThis.matchMedia(PHONE_SCREEN).matches;
}

function wide(): boolean {
  return false;
}

/**
 * True while the screen matches {@link PHONE_SCREEN}, following it as the window is resized or the
 * phone turned. Rendered on a server, it is false.
 */
export function usePhoneScreen(): boolean {
  return useSyncExternalStore(subscribe, phone, wide);
}
