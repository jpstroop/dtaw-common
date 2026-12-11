import type { JSX } from "react";
import type { Words } from "../../core/app/words";
import { Choices } from "./Choices";
import type { Choice } from "./Choices";
import { Modal } from "./Modal";

type DeleteAnswer = "delete" | "cancel";

const CHOICES: ReadonlyArray<Choice<DeleteAnswer>> = [
  { label: "Delete", value: "delete" },
  { label: "Cancel", value: "cancel" },
];

/** Asks before deleting a saved design, which can't be undone. Escape cancels. */
export function DeleteDialog({
  words,
  name,
  onDelete,
  onCancel,
}: {
  readonly words: Words;
  /** The name of the design to delete. */
  readonly name: string;
  readonly onDelete: () => void;
  readonly onCancel: () => void;
}): JSX.Element {
  return (
    <Modal
      className="dtaw-delete-dialog dtaw-dialog-narrow"
      title={`Delete ${words.singular}`}
      onCancel={onCancel}
    >
      <p className="dtaw-dialog-text">Delete “{name}”? This can’t be undone.</p>
      <Choices
        choices={CHOICES}
        onChoose={(reply) => {
          switch (reply) {
            case "delete":
              onDelete();
              return;
            case "cancel":
              onCancel();
              return;
          }
        }}
      />
    </Modal>
  );
}
