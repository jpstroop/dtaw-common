import type { JSX } from "react";
import { useRef } from "react";
import { useState } from "react";
import type { Words } from "../../core/app/words";
import { Pencil } from "./Pencil";

function fieldLabel({ singular }: Words): string {
  return `${singular.charAt(0).toUpperCase()}${singular.slice(1)} name`;
}

function NameInput({
  name,
  label,
  onRename,
  onClose,
}: {
  readonly name: string;
  readonly label: string;
  readonly onRename: (name: string) => void;
  readonly onClose: () => void;
}): JSX.Element {
  const [draft, setDraft] = useState(name);
  const cancelled = useRef(false);
  return (
    <input
      type="text"
      className="dtaw-input"
      aria-label={label}
      value={draft}
      autoFocus
      onFocus={(ev) => {
        ev.currentTarget.select();
      }}
      onChange={(ev) => {
        setDraft(ev.currentTarget.value);
      }}
      onKeyDown={(ev) => {
        if (ev.key === "Enter" && draft.trim() !== "") ev.currentTarget.blur();
        if (ev.key === "Escape") {
          ev.preventDefault();
          cancelled.current = true;
          ev.currentTarget.blur();
        }
      }}
      onBlur={(ev) => {
        const trimmed = ev.currentTarget.value.trim();
        onClose();
        if (!cancelled.current && trimmed !== "" && trimmed !== name) onRename(trimmed);
      }}
    />
  );
}

/**
 * The open design's name as a button with a pencil that renames it, in the app's `words`: "Rename
 * this design" and "Design name". A click turns the name into a field with its text selected. Enter
 * or leaving the field calls `onRename` with the new name, trimmed, and Escape cancels. Enter does
 * nothing while the field is empty, and leaving it empty or unchanged keeps the name.
 *
 * It is made to be `DesignStatus`'s `name` and the toolbar's `phoneName`. Give it the open design's
 * id as its `key`, so opening another design closes the field.
 */
export function RenameField({
  name,
  words,
  onRename,
}: {
  /** The open design's name. */
  readonly name: string;
  readonly words: Words;
  readonly onRename: (name: string) => void;
}): JSX.Element {
  const [renaming, setRenaming] = useState(false);
  if (renaming) {
    return (
      <NameInput
        name={name}
        label={fieldLabel(words)}
        onRename={onRename}
        onClose={() => {
          setRenaming(false);
        }}
      />
    );
  }
  return (
    <button
      type="button"
      className="dtaw-open-name"
      aria-label={`Rename ${name}`}
      title={`Rename this ${words.singular}`}
      onClick={() => {
        setRenaming(true);
      }}
    >
      {name}
      <Pencil />
    </button>
  );
}
