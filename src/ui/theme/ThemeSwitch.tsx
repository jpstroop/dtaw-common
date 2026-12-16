import type { JSX } from "react";
import { useTheme } from "./theme";

function Sun(): JSX.Element {
  return (
    <svg className="dtaw-icon" viewBox="0 0 16 16" width={16} height={16} aria-hidden="true">
      <circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6L13 13M3 13l1.4-1.4M11.6 4.4L13 3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Moon(): JSX.Element {
  return (
    <svg className="dtaw-icon" viewBox="0 0 16 16" width={16} height={16} aria-hidden="true">
      <path
        d="M13.5 10A6 6 0 0 1 6 2.5a6 6 0 1 0 7.5 7.5z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * An icon button switching the whole site between the dark theme and the light one, and saving the
 * choice. It reads the theme the page shows, the saved theme and the system's while it renders,
 * through {@link useTheme}, so it renders in the browser only (with Astro's `client:only`, for
 * example); on a server it throws.
 */
export function ThemeSwitch(): JSX.Element {
  const [theme, setTheme] = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  const label = next === "light" ? "Light mode" : "Dark mode";
  return (
    <button
      type="button"
      className="dtaw-button dtaw-icon-button dtaw-theme-switch"
      aria-label={label}
      title={label}
      onClick={() => {
        setTheme(next);
      }}
    >
      {next === "light" ? <Sun /> : <Moon />}
    </button>
  );
}
