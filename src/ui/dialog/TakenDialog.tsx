import type { JSX } from "react";
import type { Words } from "../../core/app/words";
import type { TakenAnswer } from "../../core/design/question";
import type { TakenQuestion } from "../../core/design/question";
import { Choices } from "./Choices";
import type { Choice } from "./Choices";
import { Modal } from "./Modal";
import { nameTitle } from "./NameDialog";

const CHOICES: ReadonlyArray<Choice<TakenAnswer>> = [
  { label: "Replace", value: "replace" },
  { label: "Keep both", value: "keep" },
  { label: "Cancel", value: "cancel" },
];

/**
 * Asks whether to replace the design that has a name already taken, or keep both and number the
 * new name. Escape cancels.
 */
export function TakenDialog({
  words,
  question,
}: {
  readonly words: Words;
  readonly question: TakenQuestion;
}): JSX.Element {
  const { purpose, name, kept, answer } = question;
  return (
    <Modal
      className="dtaw-name-dialog dtaw-dialog-narrow"
      title={nameTitle(purpose, words)}
      onCancel={() => {
        answer("cancel");
      }}
    >
      <p className="dtaw-dialog-text">
        There’s already a {words.singular} named “{name}”. Replace it, or keep both and name this
        one “{kept}”?
      </p>
      <Choices choices={CHOICES} onChoose={answer} />
    </Modal>
  );
}
