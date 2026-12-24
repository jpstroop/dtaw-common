import type { JSX } from "react";
import { useState } from "react";
import { Modal } from "../../../src/ui/dialog/Modal";

function PageButton({
  label,
  onClick,
}: {
  readonly label: string;
  readonly onClick: () => void;
}): JSX.Element {
  return (
    <button type="button" className="dtaw-button" onClick={onClick}>
      {label}
    </button>
  );
}

/**
 * Two dialogs opened with `open`, each with a button that swaps it for the other. Guide closes on a
 * press outside and opens Question, which is open while it is rendered and doesn't, and Edit, which
 * counts the times it is asked to close and closes only with Done. The dialogs come from the working
 * tree in both builds, since releases up to 0.8.1 don't export them.
 */
export function DialogsPage(): JSX.Element {
  const [shown, setShown] = useState<"guide" | "steps" | undefined>();
  const [asking, setAsking] = useState(false);
  const [editing, setEditing] = useState(false);
  const [declined, setDeclined] = useState(0);
  const close = (): void => {
    setShown(undefined);
  };
  return (
    <main>
      <PageButton
        label="Show steps"
        onClick={() => {
          setShown("steps");
        }}
      />
      <PageButton
        label="Show guide"
        onClick={() => {
          setShown("guide");
        }}
      />
      <Modal className="dtaw-dialog-wide" title="Steps" open={shown === "steps"} onClose={close}>
        <PageButton
          label="Swap for guide"
          onClick={() => {
            setShown("guide");
          }}
        />
      </Modal>
      <Modal
        className="dtaw-dialog-narrow"
        title="Guide"
        head={<PageButton label="Close" onClick={close} />}
        hint={{ text: "How it works", describes: true }}
        open={shown === "guide"}
        pressOutsideCloses
        onClose={close}
      >
        <PageButton
          label="Ask"
          onClick={() => {
            setAsking(true);
          }}
        />
        <PageButton
          label="Swap for steps"
          onClick={() => {
            setShown("steps");
          }}
        />
        <PageButton
          label="Edit"
          onClick={() => {
            setEditing(true);
          }}
        />
        <Modal
          className="dtaw-dialog-narrow"
          title="Edit"
          open={editing}
          onClose={() => {
            setDeclined((count) => count + 1);
          }}
        >
          <p className="dtaw-dialog-text">Declined: {declined}</p>
          <PageButton
            label="Done"
            onClick={() => {
              setEditing(false);
            }}
          />
        </Modal>
        {asking && (
          <Modal
            className="dtaw-dialog-narrow"
            labelledBy="question"
            onClose={() => {
              setAsking(false);
            }}
          >
            <p id="question" className="dtaw-dialog-text">
              Keep going?
            </p>
          </Modal>
        )}
      </Modal>
    </main>
  );
}
