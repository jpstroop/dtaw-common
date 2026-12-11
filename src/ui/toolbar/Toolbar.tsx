import type { JSX } from "react";
import { useState } from "react";
import type { DesignControls } from "../storage/useDesignStorage";
import type { NamePurpose } from "../../core/design/question";
import { Button } from "../control/controls";
import { Problem } from "../control/controls";
import { QuestionDialog } from "../dialog/QuestionDialog";
import type { Asking } from "./AskingDialog";
import { AskingDialog } from "./AskingDialog";
import { IDLE } from "./AskingDialog";

function when<T>(value: T | false | undefined, act: (value: T) => void): (() => void) | undefined {
  if (value === false || value === undefined) return undefined;
  return (): void => {
    act(value);
  };
}

function AutosaveBox({
  storage,
}: {
  readonly storage: Pick<DesignControls, "autosave" | "setAutosave">;
}): JSX.Element {
  return (
    <label className="dtaw-check dtaw-autosave">
      <input
        type="checkbox"
        checked={storage.autosave}
        onChange={(ev) => {
          storage.setAutosave(ev.currentTarget.checked);
        }}
      />
      Autosave
    </label>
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
export function Toolbar({
  storage,
  onNew,
}: {
  readonly storage: DesignControls;
  readonly onNew?: (() => void) | undefined;
}): JSX.Element {
  const [asking, setAsking] = useState<Asking>(IDLE);
  const { words, id, name, unsaved, autosave, problem } = storage;
  const { singular } = words;
  const idle = (): void => {
    setAsking(IDLE);
  };
  const naming = (purpose: NamePurpose): void => {
    setAsking({ kind: "naming", purpose });
  };
  return (
    <div className="dtaw-toolbar">
      <div className="dtaw-toolbar-buttons">
        <Button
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
        <Button
          label="Open"
          title={`Open a saved ${singular} or a file`}
          onClick={() => {
            setAsking({ kind: "opening" });
          }}
        />
        <Button
          label="Save"
          title={autosave ? "Changes save as you work" : `Save this ${singular}`}
          onClick={when(!autosave && unsaved, () => {
            void storage.save();
          })}
        />
        <Button
          label="Save as"
          title={`Save a copy of this ${singular} under a new name`}
          onClick={() => {
            naming("saveAs");
          }}
        />
        <Button
          label="Rename"
          title={`Rename this ${singular}`}
          onClick={when(id, () => {
            naming("rename");
          })}
        />
        <Button
          label="Delete"
          title={`Delete this ${singular}`}
          onClick={when(id, (openId) => {
            setAsking({ kind: "deleting", id: openId, name });
          })}
        />
        <AutosaveBox storage={storage} />
      </div>
      <Problem problem={problem} />
      <AskingDialog asking={asking} storage={storage} idle={idle} />
      <QuestionDialog storage={storage} />
    </div>
  );
}
