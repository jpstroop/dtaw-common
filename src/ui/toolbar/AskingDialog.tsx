import type { JSX } from "react";
import type { NamePurpose } from "../../core/design/question";
import { DeleteDialog } from "../dialog/DeleteDialog";
import { NameDialog } from "../dialog/NameDialog";
import { OpenDialog } from "../dialog/OpenDialog";
import type { DesignControls } from "../storage/useDesignStorage";

/** What a toolbar button is asking the user with: nothing, a name, the Open dialog or a delete. */
export type Asking =
  | { readonly kind: "idle" }
  | { readonly kind: "naming"; readonly purpose: NamePurpose }
  | { readonly kind: "opening" }
  | { readonly kind: "deleting"; readonly id: string; readonly name: string };

/** Asking nothing. */
export const IDLE: Asking = { kind: "idle" };

/** The dialog a toolbar button opened, acting on the answer; `idle` closes it. */
export function AskingDialog({
  asking,
  storage,
  idle,
}: {
  readonly asking: Asking;
  readonly storage: DesignControls;
  readonly idle: () => void;
}): JSX.Element | undefined {
  const { words, name } = storage;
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
}
