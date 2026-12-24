import type { JSX } from "react";

/** The pencil after a name that a click renames, hidden from assistive technology. */
export function Pencil(): JSX.Element {
  return (
    <svg className="dtaw-icon" viewBox="0 0 16 16" width={14} height={14} aria-hidden="true">
      <path
        d="M11.5 1.5l3 3L5 14H2v-3z M9.5 3.5l3 3"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </svg>
  );
}
