import type { JSX } from "react";
import { useEffect } from "react";
import { Button } from "../control/controls";

/** How long a message that isn't an error stays, in milliseconds. */
export const MESSAGE_MS = 6000;

/** A message for the top of the page: green, or red when it is an error. */
export interface StatusMessage {
  readonly text: string;
  readonly error: boolean;
}

/**
 * A message at the top of the page: one that isn't an error goes after {@link MESSAGE_MS}, and an
 * error stays until Dismiss. Either way `onDismiss` is called to clear it.
 */
export function MessageBar({
  message,
  onDismiss,
}: {
  /** The message shown, or undefined for none. */
  readonly message: StatusMessage | undefined;
  /** Clears the message. */
  readonly onDismiss: () => void;
}): JSX.Element {
  useEffect(() => {
    if (message === undefined || message.error) return undefined;
    const timer = setTimeout(onDismiss, MESSAGE_MS);
    return (): void => {
      clearTimeout(timer);
    };
  }, [message, onDismiss]);
  const error = message?.error === true;
  return (
    <div className="dtaw-message-bar">
      <p className={`dtaw-message ${error ? "dtaw-level-err" : "dtaw-level-ok"}`} role="status">
        {message?.text}
      </p>
      {error && <Button label="Dismiss" onClick={onDismiss} />}
    </div>
  );
}
