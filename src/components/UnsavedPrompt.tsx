import type { JSX } from "react";
import type { UnsavedQuestion } from "../open/question";
import { Choices } from "./Choices";
import { Modal } from "./Modal";

/**
 * Asks what to do with the open design's unsaved changes before they would be lost: Save,
 * Don't save or Cancel. Escape cancels.
 */
export function UnsavedPrompt({ question }: { readonly question: UnsavedQuestion }): JSX.Element {
  const { name, answer } = question;
  return (
    <Modal
      className="dtaw-unsaved-prompt"
      title="Unsaved changes"
      onCancel={() => {
        answer("cancel");
      }}
    >
      <p className="dtaw-dialog-text">
        Save your changes to “{name}” first? If you don’t, they’ll be lost.
      </p>
      <Choices
        choices={[
          {
            label: "Save",
            choose: (): void => {
              answer("save");
            },
          },
          {
            label: "Don’t save",
            choose: (): void => {
              answer("discard");
            },
          },
          {
            label: "Cancel",
            choose: (): void => {
              answer("cancel");
            },
          },
        ]}
      />
    </Modal>
  );
}
