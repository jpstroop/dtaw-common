import type { JSX } from "react";
import { useState } from "react";

/**
 * The open design's name as a button with a pencil, which a click turns into a field until it loses
 * focus.
 */
export function RenameName({ name }: { readonly name: string }): JSX.Element {
  const [renaming, setRenaming] = useState(false);
  if (renaming) {
    return (
      <input
        type="text"
        className="dtaw-input"
        aria-label="Design name"
        defaultValue={name}
        autoFocus
        onBlur={() => {
          setRenaming(false);
        }}
      />
    );
  }
  return (
    <button
      type="button"
      className="dtaw-open-name"
      aria-label={`Rename ${name}`}
      onClick={() => {
        setRenaming(true);
      }}
    >
      {name}
      <svg
        className="dtaw-icon"
        data-testid="pencil"
        aria-hidden="true"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M4 20l1-5L16 4l4 4L9 19z" />
      </svg>
    </button>
  );
}
