import type { JSX } from "react";
import { useState } from "react";
import type { DesignControls } from "../storage/useDesignStorage";
import { Button } from "../control/controls";
import { Problem } from "../control/controls";
import { QuestionDialog } from "../dialog/QuestionDialog";
import { usePhoneScreen } from "../screen/usePhoneScreen";
import type { Asking } from "./AskingDialog";
import { AskingDialog } from "./AskingDialog";
import { IDLE } from "./AskingDialog";
import { AutosaveBox } from "./AutosaveBox";
import { fileActions } from "./fileActions";
import type { PhoneItems } from "./PhoneToolbar";
import { PhoneToolbar } from "./PhoneToolbar";

/**
 * The file actions for the open design: New, Open, Save (grayed out while autosave is on or nothing
 * has changed), Save as, Rename and Delete, and an Autosave checkbox, with any problem. It shows the
 * dialogs these ask with, and any question the storage is waiting on. {@link DesignStatus} shows the
 * open design's name and whether it is saved.
 *
 * New asks about unsaved changes first, then asks for a name, or calls `onNew` when given, for an
 * app that starts new designs its own way and then calls `storage.create`.
 *
 * On a phone's screen, as {@link usePhoneScreen} tells, it shows one row instead: the open design's
 * name and its unsaved mark, Save, the app's `phoneRow` buttons and Menu, which opens a sheet with
 * whether the design is saved, the other file actions, Autosave, the app's `phoneMenu` items and the
 * theme switch.
 */
export function Toolbar({
  storage,
  onNew,
  phoneName,
  phoneRow,
  phoneMenu,
}: PhoneItems & {
  readonly storage: DesignControls;
  readonly onNew?: (() => void) | undefined;
}): JSX.Element {
  const [asking, setAsking] = useState<Asking>(IDLE);
  const phone = usePhoneScreen();
  const actions = fileActions(storage, onNew, setAsking);
  const { create, open, save, saveAs, rename, remove } = actions;
  const idle = (): void => {
    setAsking(IDLE);
  };
  return (
    <div className={phone ? "dtaw-toolbar dtaw-toolbar-phone" : "dtaw-toolbar"}>
      {phone ? (
        <PhoneToolbar
          storage={storage}
          actions={actions}
          phoneName={phoneName}
          phoneRow={phoneRow}
          phoneMenu={phoneMenu}
        />
      ) : (
        <div className="dtaw-toolbar-buttons">
          {[create, open, save, saveAs, rename, remove].map((action) => (
            <Button key={action.label} {...action} />
          ))}
          <AutosaveBox storage={storage} />
        </div>
      )}
      <Problem problem={storage.problem} />
      <AskingDialog asking={asking} storage={storage} idle={idle} />
      <QuestionDialog storage={storage} />
    </div>
  );
}
