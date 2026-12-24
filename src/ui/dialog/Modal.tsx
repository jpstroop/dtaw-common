import type { JSX } from "react";
import type { ReactNode } from "react";
import { useCallback } from "react";
import { useId } from "react";

/** A line above a dialog's contents, and whether it describes the dialog to assistive technology. */
export interface ModalHint {
  readonly text: string;
  readonly describes: boolean;
}

type ModalName =
  | {
      /** The text of the heading that names the dialog. */
      readonly title: string;
      /** What goes beside the heading, such as a Close button. */
      readonly head?: ReactNode | undefined;
      readonly labelledBy?: undefined;
    }
  | {
      /** The id of the element among the contents that names the dialog, in place of a heading. */
      readonly labelledBy: string;
      readonly title?: undefined;
      readonly head?: undefined;
    };

const CLOSED_BY_BROWSER = 'dialog[data-held-open="true"]:not([open])';

/**
 * A modal dialog, named by its heading or by an element among its contents, with an optional hint
 * above them. Escape calls `onClose`, and so does a press outside the panel with
 * `pressOutsideCloses`; whoever renders it then closes it. One opened from another dialog keeps
 * both to itself.
 *
 * Browsers close a dialog themselves when Escape is pressed repeatedly. One that should still be
 * open then opens again, under any opened from it.
 *
 * It is open while it is rendered, or while `open` is true. Closing it with `open` keeps its
 * contents and returns focus to what had it before; removing it does neither.
 */
export function Modal({
  className,
  title,
  head,
  labelledBy,
  hint,
  open = true,
  pressOutsideCloses = false,
  onClose,
  children,
}: ModalName & {
  /** Class names for this kind of dialog and its width, beside `dtaw-dialog`. */
  readonly className: string;
  readonly hint?: ModalHint | undefined;
  readonly open?: boolean | undefined;
  readonly pressOutsideCloses?: boolean | undefined;
  readonly onClose: () => void;
  readonly children: ReactNode;
}): JSX.Element {
  const id = useId();
  const hintId = `${id}-hint`;
  const keepInStep = useCallback(
    (dialog: HTMLDialogElement): (() => void) => {
      const show = (): void => {
        if (dialog.open === open) return;
        if (open) dialog.showModal();
        else dialog.close();
      };
      show();
      dialog.addEventListener("close", show, { capture: true });
      return () => {
        dialog.removeEventListener("close", show, { capture: true });
      };
    },
    [open],
  );
  return (
    <dialog
      ref={keepInStep}
      className={`dtaw-dialog ${className}`}
      data-held-open={open}
      aria-labelledby={labelledBy ?? id}
      aria-describedby={hint?.describes === true ? hintId : undefined}
      onCancel={(ev) => {
        ev.stopPropagation();
        if (ev.target !== ev.currentTarget) return;
        ev.preventDefault();
        if (ev.currentTarget.querySelector(CLOSED_BY_BROWSER) === null) onClose();
      }}
      onClick={(ev) => {
        if (pressOutsideCloses && ev.target === ev.currentTarget) onClose();
      }}
    >
      <div className="dtaw-dialog-body">
        {title !== undefined && (
          <div className="dtaw-dialog-head">
            <h2 id={id} className="dtaw-dialog-title">
              {title}
            </h2>
            {head}
          </div>
        )}
        {hint !== undefined && (
          <p id={hintId} className="dtaw-hint">
            {hint.text}
          </p>
        )}
        {children}
      </div>
    </dialog>
  );
}
