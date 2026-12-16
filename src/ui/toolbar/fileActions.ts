import type { DesignControls } from "../storage/useDesignStorage";
import type { NamePurpose } from "../../core/design/question";
import type { Asking } from "./AskingDialog";

/** A toolbar button: its text, its description on hover, and what it does, if anything now. */
export interface FileAction {
  readonly label: string;
  readonly title: string;
  /** What the button does, or undefined to gray it out. */
  readonly onClick: (() => void) | undefined;
}

/** The toolbar's file actions, in the order they show. */
export interface FileActions {
  readonly create: FileAction;
  readonly open: FileAction;
  readonly save: FileAction;
  readonly saveAs: FileAction;
  readonly rename: FileAction;
  readonly remove: FileAction;
}

function when<T>(value: T | false | undefined, act: (value: T) => void): (() => void) | undefined {
  if (value === false || value === undefined) return undefined;
  return (): void => {
    act(value);
  };
}

/**
 * The file actions for the open design: New, Open, Save (grayed out while autosave is on or nothing
 * has changed), Save as, and Rename and Delete (grayed out until the design is saved). Those that
 * ask with a dialog call `ask`. New asks about unsaved changes first, then for a name, or calls
 * `onNew` when given.
 */
export function fileActions(
  storage: DesignControls,
  onNew: (() => void) | undefined,
  ask: (asking: Asking) => void,
): FileActions {
  const { words, id, name, unsaved, autosave } = storage;
  const { singular } = words;
  const naming = (purpose: NamePurpose): void => {
    ask({ kind: "naming", purpose });
  };
  return {
    create: {
      label: "New",
      title: `Start a new ${singular}`,
      onClick: (): void => {
        void storage.guard().then((go) => {
          if (!go) return;
          if (onNew === undefined) naming("new");
          else onNew();
        });
      },
    },
    open: {
      label: "Open",
      title: `Open a saved ${singular} or a file`,
      onClick: (): void => {
        ask({ kind: "opening" });
      },
    },
    save: {
      label: "Save",
      title: autosave ? "Changes save as you work" : `Save this ${singular}`,
      onClick: when(!autosave && unsaved, () => {
        void storage.save();
      }),
    },
    saveAs: {
      label: "Save as",
      title: `Save a copy of this ${singular} under a new name`,
      onClick: (): void => {
        naming("saveAs");
      },
    },
    rename: {
      label: "Rename",
      title: `Rename this ${singular}`,
      onClick: when(id, () => {
        naming("rename");
      }),
    },
    remove: {
      label: "Delete",
      title: `Delete this ${singular}`,
      onClick: when(id, (openId) => {
        ask({ kind: "deleting", id: openId, name });
      }),
    },
  };
}
