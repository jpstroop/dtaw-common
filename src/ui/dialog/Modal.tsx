import type { JSX } from "react";
import type { ReactNode } from "react";
import { useId } from "react";

function showModal(dialog: HTMLDialogElement | null): void {
  if (dialog?.open === false) dialog.showModal();
}

/**
 * A modal dialog, open while it is rendered, titled by a heading in its head above its body, with
 * any `head` beside the heading, such as a Close button. Escape calls `onCancel`, so whoever renders
 * it decides when it closes.
 */
export function Modal({
  className,
  title,
  head,
  onCancel,
  children,
}: {
  /** A class name for this kind of dialog, beside `dtaw-dialog`. */
  readonly className: string;
  readonly title: string;
  readonly head?: ReactNode | undefined;
  readonly onCancel: () => void;
  readonly children: ReactNode;
}): JSX.Element {
  const titleId = useId();
  return (
    <dialog
      ref={showModal}
      className={`dtaw-dialog ${className}`}
      aria-labelledby={titleId}
      onCancel={(ev) => {
        ev.preventDefault();
        onCancel();
      }}
    >
      <div className="dtaw-dialog-body">
        <div className="dtaw-dialog-head">
          <h2 id={titleId} className="dtaw-dialog-title">
            {title}
          </h2>
          {head}
        </div>
        {children}
      </div>
    </dialog>
  );
}
