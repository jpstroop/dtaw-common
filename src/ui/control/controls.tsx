import type { JSX } from "react";

/** A button, grayed out while there is nothing for it to do. */
export function Button({
  label,
  title,
  ariaLabel,
  onClick,
}: {
  /** The button's text. */
  readonly label: string;
  /** A longer description, shown on hover. */
  readonly title?: string | undefined;
  /** The button's name for assistive technology, when its text alone is ambiguous. */
  readonly ariaLabel?: string | undefined;
  /** What the button does, or undefined to gray it out. */
  readonly onClick: (() => void) | undefined;
}): JSX.Element {
  return (
    <button
      type="button"
      className="dtaw-button"
      title={title}
      aria-label={ariaLabel}
      disabled={onClick === undefined}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

/** The problem shown, announced as an alert, or nothing while there is none. */
export function Problem({ problem }: { readonly problem: string | undefined }): JSX.Element {
  return (
    <>
      {problem !== undefined && (
        <p className="dtaw-problem" role="alert">
          {problem}
        </p>
      )}
    </>
  );
}
