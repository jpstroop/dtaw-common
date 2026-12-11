import type { JSX } from "react";

/** A button in a row of choices. */
export interface Choice {
  /** The button's text. */
  readonly label: string;
  /** Called when the button is clicked. */
  readonly choose: () => void;
}

/** A dialog's row of buttons, one for each choice. */
export function Choices({ choices }: { readonly choices: ReadonlyArray<Choice> }): JSX.Element {
  return (
    <div className="dtaw-dialog-buttons">
      {choices.map(({ label, choose }) => (
        <button key={label} type="button" className="dtaw-button" onClick={choose}>
          {label}
        </button>
      ))}
    </div>
  );
}
