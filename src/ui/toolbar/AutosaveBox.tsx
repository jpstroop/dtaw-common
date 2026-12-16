import type { JSX } from "react";
import type { DesignControls } from "../storage/useDesignStorage";

/** The toolbar's Autosave checkbox, turning autosave on and off. */
export function AutosaveBox({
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
