import type { JSX } from "react";
import { JSON_TYPE } from "../../core/name/fileName";

const JSON_FILES = `.json,${JSON_TYPE}`;

/**
 * A button that picks a JSON file and gives its text and name to `onText`, or its name to
 * `onUnreadable` when it can't be read.
 */
export function FilePicker({
  label,
  onText,
  onUnreadable,
}: {
  readonly label: string;
  readonly onText: (text: string, fileName: string) => void;
  readonly onUnreadable: (fileName: string) => void;
}): JSX.Element {
  return (
    <label className="dtaw-button dtaw-file-picker">
      {label}
      <input
        type="file"
        className="dtaw-file-input"
        accept={JSON_FILES}
        onChange={(ev) => {
          const input = ev.currentTarget;
          const file = input.files?.[0];
          input.value = "";
          if (file === undefined) return;
          file.text().then(
            (text) => {
              onText(text, file.name);
            },
            () => {
              onUnreadable(file.name);
            },
          );
        }}
      />
    </label>
  );
}

/** The message for a file that couldn't be read. */
export function unreadable(fileName: string): string {
  return `Could not read ${fileName}.`;
}
