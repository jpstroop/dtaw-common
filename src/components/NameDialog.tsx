import type { JSX } from "react";
import { useId } from "react";
import { useState } from "react";
import type { Words } from "../app/words";
import type { NamePurpose } from "../open/question";
import type { TakenQuestion } from "../open/question";
import { Modal } from "./Modal";

const SUBMIT: Readonly<Record<NamePurpose, string>> = {
  new: "Create",
  saveAs: "Save",
  rename: "Rename",
};

/** The title of a name dialog, in the app's words: "New design", "Save design as", "Rename design". */
export function nameTitle(purpose: NamePurpose, { singular }: Words): string {
  switch (purpose) {
    case "new":
      return `New ${singular}`;
    case "saveAs":
      return `Save ${singular} as`;
    case "rename":
      return `Rename ${singular}`;
  }
}

/**
 * Asks for a design's name for New, Save as or Rename: a name field that opens with its text
 * selected, refusing an empty name. Given a name that's taken, it asks instead whether to replace
 * the design that has it or keep both.
 */
export function NameDialog({
  words,
  purpose,
  name,
  taken,
  onSubmit,
  onCancel,
}: {
  readonly words: Words;
  readonly purpose: NamePurpose;
  /** The name the field starts with. */
  readonly name: string;
  readonly taken?: TakenQuestion | undefined;
  readonly onSubmit: (name: string) => void;
  readonly onCancel: () => void;
}): JSX.Element {
  const [draft, setDraft] = useState(name);
  const fieldId = useId();
  const trimmed = draft.trim();
  if (taken !== undefined) {
    return (
      <Modal
        className="dtaw-name-dialog"
        title={nameTitle(purpose, words)}
        onCancel={() => {
          taken.answer("cancel");
        }}
      >
        <p className="dtaw-dialog-text">
          There’s already a {words.singular} named “{taken.name}”. Replace it, or keep both and name
          this one “{taken.kept}”?
        </p>
        <div className="dtaw-dialog-buttons">
          <button
            type="button"
            className="dtaw-button"
            onClick={() => {
              taken.answer("replace");
            }}
          >
            Replace
          </button>
          <button
            type="button"
            className="dtaw-button"
            onClick={() => {
              taken.answer("keep");
            }}
          >
            Keep both
          </button>
          <button
            type="button"
            className="dtaw-button"
            onClick={() => {
              taken.answer("cancel");
            }}
          >
            Cancel
          </button>
        </div>
      </Modal>
    );
  }
  return (
    <Modal className="dtaw-name-dialog" title={nameTitle(purpose, words)} onCancel={onCancel}>
      <form
        className="dtaw-name-form"
        onSubmit={(ev) => {
          ev.preventDefault();
          if (trimmed !== "") onSubmit(trimmed);
        }}
      >
        <label className="dtaw-name-label" htmlFor={fieldId}>
          Name
        </label>
        <input
          id={fieldId}
          type="text"
          className="dtaw-name-field"
          value={draft}
          autoFocus
          onFocus={(ev) => {
            ev.currentTarget.select();
          }}
          onChange={(ev) => {
            setDraft(ev.currentTarget.value);
          }}
        />
        <div className="dtaw-dialog-buttons">
          <button type="submit" className="dtaw-button" disabled={trimmed === ""}>
            {SUBMIT[purpose]}
          </button>
          <button type="button" className="dtaw-button" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}
