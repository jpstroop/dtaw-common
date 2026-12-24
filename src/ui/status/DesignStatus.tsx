import type { JSX } from "react";
import type { ReactNode } from "react";
import type { DesignStorage } from "../storage/useDesignStorage";
import type { SaveStatus } from "../../core/design/openState";

const STATUS: Readonly<Record<SaveStatus, string>> = {
  saved: "Saved",
  saving: "Saving…",
  notSaved: "Not saved",
};

const LABELS = Object.values(STATUS);

const MARK = "•";

function UnsavedMark(): JSX.Element {
  return (
    <span className="dtaw-unsaved-mark" role="img" aria-label="Unsaved changes">
      {MARK}
    </span>
  );
}

function NamePlace({
  name,
  children,
}: {
  readonly name: string;
  readonly children: ReactNode;
}): JSX.Element {
  return (
    <span className="dtaw-name-place">
      {children}
      <span className="dtaw-open-name dtaw-name-sizer" data-name={name} aria-hidden="true" />
    </span>
  );
}

/**
 * The open design's name, with a mark while it has unsaved changes, and whether it is saved.
 * `name` takes the place of the name's text, such as a button that renames the design when clicked.
 * `showStatus` false leaves out whether it is saved.
 *
 * With the status shown, a `dtaw-input` given as `name` takes the place of a `dtaw-open-name` button
 * holding the open design's name and a 14 px wide `dtaw-icon`, and is as tall. In a
 * `dtaw-header-title` it widens to 18rem, or as far as there is room, and the status slides right to
 * make way. It is never narrower than the name, and nothing else moves when one replaces the other.
 *
 * The mark and the status share a line that keeps room for the widest of them, so the layout around
 * it stays put as the status changes.
 */
export function DesignStatus({
  storage,
  name,
  showStatus = true,
}: {
  readonly storage: Pick<DesignStorage<unknown>, "name" | "unsaved" | "status">;
  readonly name?: ReactNode | undefined;
  readonly showStatus?: boolean | undefined;
}): JSX.Element {
  const shown = name ?? <span className="dtaw-open-name">{storage.name}</span>;
  return (
    <p className="dtaw-open-design">
      {showStatus && name !== undefined ? (
        <NamePlace name={storage.name}>{shown}</NamePlace>
      ) : (
        shown
      )}
      {showStatus ? (
        <span className="dtaw-save-status">
          <span className="dtaw-save-line">
            {storage.unsaved && <UnsavedMark />}
            <span className="dtaw-status" role="status">
              {STATUS[storage.status]}
            </span>
          </span>
          {LABELS.map((label) => (
            <span key={label} className="dtaw-save-line dtaw-save-sizer" aria-hidden="true">
              <span className="dtaw-unsaved-mark">{MARK}</span>
              {label}
            </span>
          ))}
        </span>
      ) : (
        storage.unsaved && <UnsavedMark />
      )}
    </p>
  );
}
