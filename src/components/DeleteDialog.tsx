import type { JSX } from "react";
import type { Words } from "../app/words";
import { Choices } from "./Choices";
import { Modal } from "./Modal";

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
    <Modal className="dtaw-delete-dialog" title={`Delete ${words.singular}`} onCancel={onCancel}>
      <p className="dtaw-dialog-text">Delete “{name}”? This can’t be undone.</p>
      <Choices
        choices={[
          { label: "Delete", value: onDelete },
          { label: "Cancel", value: onCancel },
        ]}
        onChoose={(choose) => {
          choose();
        }}
      />
    </Modal>
  );
}
