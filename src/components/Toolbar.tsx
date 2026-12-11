import type { JSX } from "react";
import { useState } from "react";
import type { DesignStorage } from "../hook/useDesignStorage";
import type { NamePurpose } from "../open/question";
import { DeleteDialog } from "./DeleteDialog";
import { NameDialog } from "./NameDialog";
import { OpenDialog } from "./OpenDialog";
import { TakenDialog } from "./TakenDialog";
import { UnsavedDialog } from "./UnsavedDialog";

type Asking =
  | { readonly kind: "idle" }
  | { readonly kind: "naming"; readonly purpose: NamePurpose }
  | { readonly kind: "opening" }
  | { readonly kind: "deleting"; readonly id: string; readonly name: string };

const IDLE: Asking = { kind: "idle" };

function ToolButton({
  label,
  title,
  onClick,
}: {
  readonly label: string;
  readonly title: string;
  /** What the button does, or undefined to gray it out. */
  readonly onClick: (() => void) | undefined;
}): JSX.Element {
  return (
    <button
      type="button"
      className="dtaw-button"
      title={title}
      disabled={onClick === undefined}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

/**
 * The file actions for the open design: New, Open, Save (grayed out while autosave is on or nothing
 * has changed), Save as, Rename and Delete, and an Autosave checkbox, with any problem. It shows the
 * dialogs these ask with, and any question the storage is waiting on. {@link DesignStatus} shows the
 * open design's name and whether it is saved.
 *
 * New asks about unsaved changes first, then asks for a name, or calls `onNew` when given, for an
 * app that starts new designs its own way and then calls `storage.create`.
 */
export function Toolbar<D>({
  storage,
  onNew,
}: {
  readonly storage: DesignStorage<D>;
  readonly onNew?: (() => void) | undefined;
}): JSX.Element {
  const [asking, setAsking] = useState<Asking>(IDLE);
  const { words, id, name, unsaved, autosave, problem, question } = storage;
  const { singular } = words;
  const idle = (): void => {
    setAsking(IDLE);
  };
  const naming = (purpose: NamePurpose): void => {
    setAsking({ kind: "naming", purpose });
  };
  const questionDialog = (): JSX.Element | undefined => {
    switch (question?.kind) {
      case "unsaved":
        return <UnsavedDialog question={question} />;
      case "taken":
        return <TakenDialog words={words} question={question} />;
      case "name":
        return (
          <NameDialog
            words={words}
            purpose="saveAs"
            name={question.name}
            onSubmit={question.answer}
            onCancel={() => {
              question.answer(undefined);
            }}
          />
        );
      case undefined:
        return undefined;
    }
  };
  const actionDialog = (): JSX.Element | undefined => {
    switch (asking.kind) {
      case "idle":
        return undefined;
      case "opening":
        return <OpenDialog storage={storage} onClose={idle} />;
      case "naming": {
        const { purpose } = asking;
        return (
          <NameDialog
            words={words}
            purpose={purpose}
            name={purpose === "new" ? "" : name}
            onSubmit={(chosen) => {
              idle();
              const act = { new: storage.create, saveAs: storage.saveAs, rename: storage.rename };
              void act[purpose](chosen);
            }}
            onCancel={idle}
          />
        );
      }
      case "deleting":
        return (
          <DeleteDialog
            words={words}
            name={asking.name}
            onDelete={() => {
              idle();
              void storage.remove(asking.id);
            }}
            onCancel={idle}
          />
        );
    }
  };
  return (
    <div className="dtaw-toolbar">
      <div className="dtaw-toolbar-buttons">
        <ToolButton
          label="New"
          title={`Start a new ${singular}`}
          onClick={() => {
            void storage.guard().then((go) => {
              if (!go) return;
              if (onNew === undefined) naming("new");
              else onNew();
            });
          }}
        />
        <ToolButton
          label="Open"
          title={`Open a saved ${singular} or a file`}
          onClick={() => {
            setAsking({ kind: "opening" });
          }}
        />
        <ToolButton
          label="Save"
          title={autosave ? "Changes save as you work" : `Save this ${singular}`}
          onClick={
            autosave || !unsaved
              ? undefined
              : (): void => {
                  void storage.save();
                }
          }
        />
        <ToolButton
          label="Save as"
          title={`Save a copy of this ${singular} under a new name`}
          onClick={() => {
            naming("saveAs");
          }}
        />
        <ToolButton
          label="Rename"
          title={`Rename this ${singular}`}
          onClick={
            id === undefined
              ? undefined
              : (): void => {
                  naming("rename");
                }
          }
        />
        <ToolButton
          label="Delete"
          title={`Delete this ${singular}`}
          onClick={
            id === undefined
              ? undefined
              : (): void => {
                  setAsking({ kind: "deleting", id, name });
                }
          }
        />
        <label className="dtaw-autosave">
          <input
            type="checkbox"
            checked={autosave}
            onChange={(ev) => {
              storage.setAutosave(ev.currentTarget.checked);
            }}
          />
          Autosave
        </label>
      </div>
      {problem !== undefined && (
        <p className="dtaw-problem" role="alert">
          {problem}
        </p>
      )}
      {actionDialog()}
      {questionDialog()}
    </div>
  );
}
