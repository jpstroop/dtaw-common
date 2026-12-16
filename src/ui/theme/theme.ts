import { useCallback } from "react";
import { useEffect } from "react";
import { useState } from "react";
import { attempt } from "../../core/attempt";
import { localStorageArea } from "../storage/localStorageArea";

/** The color scheme of the site and the tools. */
export type Theme = "dark" | "light";

const THEME_KEY = "dtaw-theme";

function readTheme(key: string): Theme {
  let saved: string | null = null;
  try {
    saved = globalThis.localStorage.getItem(key);
  } catch (err) {
    if (!(err instanceof DOMException)) throw err;
  }
  if (saved === "dark" || saved === "light") return saved;
  return globalThis.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

/**
 * A script for a page's head that sets the theme on the html element before the page draws: the
 * theme saved for the whole site, or else light when the system prefers it, or else dark. A browser
 * that refuses storage with a `DOMException` counts as having none saved; any other error is a bug
 * and is thrown.
 */
export const THEME_SCRIPT = `document.documentElement.setAttribute("data-theme", (${readTheme.toString()})(${JSON.stringify(THEME_KEY)}));`;

function shownTheme(): Theme {
  const shown = document.documentElement.getAttribute("data-theme");
  return shown === "dark" || shown === "light" ? shown : readTheme(THEME_KEY);
}

/**
 * The theme shown, set on the html element, with a way to change it that saves the choice for the
 * whole site. It starts from the theme the html element already shows, as {@link THEME_SCRIPT} or
 * an earlier choice set it, or else chooses as the script does. A browser that refuses storage
 * with a `DOMException` leaves the choice unsaved, still shown; any other error is a bug and is
 * thrown. It reads the page, storage and the system's color scheme while it renders, so it runs in
 * the browser only, and it keeps the theme it starts with when the system's color scheme changes.
 */
export function useTheme(): readonly [Theme, (theme: Theme) => void] {
  const [theme, setTheme] = useState(shownTheme);
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);
  const choose = useCallback((next: Theme): void => {
    attempt(() => {
      localStorageArea.setItem(THEME_KEY, next);
    }, DOMException);
    setTheme(next);
  }, []);
  return [theme, choose];
}
