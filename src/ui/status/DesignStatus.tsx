import type { JSX } from "react";
import type { ReactNode } from "react";
import type { DesignStorage } from "../storage/useDesignStorage";
import type { SaveStatus } from "../../core/design/openState";

const STATUS: Readonly<Record<SaveStatus, string>> = {
  saved: "Saved",
  saving: "Saving…",
  notSaved: "Not saved",
};

/**
 * The open design's name, with a mark while it has unsaved changes, and whether it is saved.
 * `name` takes the place of the name, such as a button that renames the design when clicked, with the
 * name's text in a `dtaw-open-name-text` span so it can be cut short to fit.
 * `showStatus` false leaves out whether it is saved.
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
  return (
    <p className="dtaw-open-design">
      {name ?? (
        <span className="dtaw-open-name">
          <span className="dtaw-open-name-text">{storage.name}</span>
        </span>
      )}
      {storage.unsaved && (
        <span className="dtaw-unsaved-mark" role="img" aria-label="Unsaved changes">
          •
        </span>
      )}
      {showStatus && (
        <span className="dtaw-status" role="status">
          {STATUS[storage.status]}
        </span>
      )}
    </p>
  );
}
