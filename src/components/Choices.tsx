import type { JSX } from "react";

/** A button in a row of choices, and the value choosing it gives. */
export interface Choice<A> {
  /** The button's text. */
  readonly label: string;
  /** What choosing the button gives `onChoose`. */
  readonly value: A;
}

/** A dialog's row of buttons, one for each choice, giving the value of the one clicked. */
export function Choices<A>({
  choices,
  onChoose,
}: {
  readonly choices: ReadonlyArray<Choice<A>>;
  readonly onChoose: (value: A) => void;
}): JSX.Element {
  return (
    <div className="dtaw-dialog-buttons">
      {choices.map(({ label, value }) => (
        <button
          key={label}
          type="button"
          className="dtaw-button"
          onClick={() => {
            onChoose(value);
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
