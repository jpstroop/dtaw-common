import type { JSX } from "react";
import type { KeyboardEvent } from "react";

/** One choice of a {@link Segmented} control. An app's own choices can hold more. */
export interface Segment<T extends string> {
  readonly value: T;
  /** The button's text. */
  readonly label: string;
  /** A longer description, shown on hover. */
  readonly title?: string | undefined;
}

/** How far along the choices each arrow key moves. */
const ARROW_STEPS: ReadonlyMap<string, number> = new Map([
  ["ArrowRight", 1],
  ["ArrowDown", 1],
  ["ArrowLeft", -1],
  ["ArrowUp", -1],
]);

/**
 * A row of buttons choosing one of `choices`, as a radio group named `label`. The label isn't
 * shown. `value` is the one chosen, and `onChange` is given the whole choice picked in its place.
 * Only the chosen button is a tab stop, or the first while `value` is none of them; the arrow keys
 * move to the next or previous choice and choose it, wrapping around at the ends.
 */
export function Segmented<O extends Segment<string>>({
  label,
  choices,
  value,
  onChange,
}: {
  readonly label: string;
  readonly choices: ReadonlyArray<O>;
  readonly value: O["value"];
  readonly onChange: (choice: O) => void;
}): JSX.Element {
  const chosen = choices.findIndex((choice) => choice.value === value);
  const tabStop = Math.max(chosen, 0);
  const move = (ev: KeyboardEvent<HTMLButtonElement>, from: number): void => {
    const step = ARROW_STEPS.get(ev.key);
    if (step === undefined || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    ev.preventDefault();
    const to = (from + step + choices.length) % choices.length;
    const choice = choices[to];
    if (to === from || choice === undefined) return;
    ev.currentTarget.parentElement?.querySelectorAll("button")[to]?.focus();
    onChange(choice);
  };
  return (
    <div className="dtaw-segmented" role="radiogroup" aria-label={label}>
      {choices.map((choice, index) => (
        <button
          key={choice.value}
          type="button"
          role="radio"
          aria-checked={index === chosen}
          tabIndex={index === tabStop ? 0 : -1}
          className="dtaw-segment"
          title={choice.title}
          onClick={() => {
            onChange(choice);
          }}
          onKeyDown={(ev) => {
            move(ev, index);
          }}
        >
          {choice.label}
        </button>
      ))}
    </div>
  );
}
