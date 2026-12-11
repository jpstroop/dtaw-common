import type { JSX } from "react";
import type { UnsavedAnswer } from "../../core/design/question";
import type { UnsavedQuestion } from "../../core/design/question";
import { Choices } from "./Choices";
import type { Choice } from "./Choices";
import { Modal } from "./Modal";

const CHOICES: ReadonlyArray<Choice<UnsavedAnswer>> = [
  { label: "Save", value: "save" },
  { label: "Don’t save", value: "discard" },
  { label: "Cancel", value: "cancel" },
];

/**
 * Asks what to do with the open design's unsaved changes before they would be lost: Save,
 * Don't save or Cancel. Escape cancels.
 */
export function UnsavedDialog({ question }: { readonly question: UnsavedQuestion }): JSX.Element {
  const { name, answer } = question;
  return (
    <Modal
      className="dtaw-unsaved-prompt dtaw-dialog-narrow"
      title="Unsaved changes"
      onCancel={() => {
        answer("cancel");
      }}
    >
      <p className="dtaw-dialog-text">
        Save your changes to “{name}” first? If you don’t, they’ll be lost.
      </p>
      <Choices choices={CHOICES} onChoose={answer} />
    </Modal>
  );
}
