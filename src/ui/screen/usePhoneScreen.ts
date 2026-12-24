import { useMediaQuery } from "./useMediaQuery";

/** The media query for a phone's screen, where the toolbar folds its file actions into a menu. */
export const PHONE_SCREEN = "(max-width: 600px)";

/**
 * The media query for a narrow phone's screen, where the open design's name takes a line of its own
 * above the toolbar's buttons.
 */
export const NARROW_PHONE_SCREEN = "(max-width: 359px)";

/**
 * True while the screen matches {@link PHONE_SCREEN}, following it as the window is resized or the
 * phone turned. Rendered on a server, it is false.
 */
export function usePhoneScreen(): boolean {
  return useMediaQuery(PHONE_SCREEN);
}
