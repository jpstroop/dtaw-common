import type { JSX } from "react";
import type { ReactNode } from "react";
import { useState } from "react";
import { Button } from "../control/controls";
import { Modal } from "../dialog/Modal";
import { DesignStatus } from "../status/DesignStatus";
import type { DesignControls } from "../storage/useDesignStorage";
import { ThemeSwitch } from "../theme/ThemeSwitch";
import { AutosaveBox } from "./AutosaveBox";
import type { FileAction } from "./fileActions";
import type { FileActions } from "./fileActions";

/** What an app adds to the toolbar on a phone's screen. */
export interface PhoneItems {
  /**
   * Takes the place of the open design's plain name in the row, as `DesignStatus`'s `name`: a
   * `dtaw-open-name` is cut short to fit, keeping a trailing `dtaw-icon` in view, and a `dtaw-input`
   * takes the room the buttons leave. A `dtaw-open-name` button and the field are at least 44 px
   * tall and wide.
   */
  readonly phoneName?: ReactNode | undefined;
  /** The app's own buttons, in the row between Save and Menu. */
  readonly phoneRow?: ReactNode | undefined;
  /** The app's own items for the menu, after Autosave, given a way to close the menu. */
  readonly phoneMenu?: ((close: () => void) => ReactNode) | undefined;
}

function closing(close: () => void, { label, title, onClick }: FileAction): FileAction {
  return {
    label,
    title,
    onClick:
      onClick === undefined
        ? undefined
        : (): void => {
            close();
            onClick();
          },
  };
}

function MenuSheet({
  storage,
  actions,
  phoneMenu,
  close,
}: {
  readonly storage: DesignControls;
  readonly actions: FileActions;
  readonly phoneMenu: PhoneItems["phoneMenu"];
  readonly close: () => void;
}): JSX.Element {
  const { create, open, saveAs, rename, remove } = actions;
  return (
    <Modal
      className="dtaw-sheet"
      title="Menu"
      head={<Button label="Close" onClick={close} />}
      onCancel={close}
    >
      {storage.ready && <DesignStatus storage={storage} />}
      <div className="dtaw-sheet-items">
        {[create, open, saveAs, rename, remove].map((action) => (
          <Button key={action.label} {...closing(close, action)} />
        ))}
        <AutosaveBox storage={storage} />
        {phoneMenu?.(close)}
        <ThemeSwitch />
      </div>
    </Modal>
  );
}

/**
 * The toolbar on a phone's screen: one row with the open design's name, cut short to fit, and its
 * unsaved mark, Save, the app's own buttons and Menu, which opens a sheet with the open design's
 * whole name and whether it is saved, the other file actions, Autosave, the app's own items and the
 * theme switch. Choosing a file action closes the sheet. On a screen that matches
 * `NARROW_PHONE_SCREEN` the name takes a line of its own above the buttons.
 */
export function PhoneToolbar({
  storage,
  actions,
  phoneName,
  phoneRow,
  phoneMenu,
}: PhoneItems & {
  readonly storage: DesignControls;
  readonly actions: FileActions;
}): JSX.Element {
  const [menu, setMenu] = useState(false);
  const close = (): void => {
    setMenu(false);
  };
  return (
    <>
      <div className="dtaw-toolbar-row">
        {storage.ready && <DesignStatus storage={storage} name={phoneName} showStatus={false} />}
        <Button {...actions.save} />
        {phoneRow}
        <button
          type="button"
          className="dtaw-button"
          aria-haspopup="dialog"
          onClick={() => {
            setMenu(true);
          }}
        >
          Menu
        </button>
      </div>
      {menu && (
        <MenuSheet storage={storage} actions={actions} phoneMenu={phoneMenu} close={close} />
      )}
    </>
  );
}
