import type { JSX } from "react";
import { OpenDialog } from "../../src/ui/dialog/OpenDialog";
import type { FileTarget } from "../../src/core/backup/fileTarget";
import { useTestApp } from "./useTestApp";

/**
 * The test app's Open dialog, shown once the app has started, saving files through `target`, with
 * its open design's name as the page's heading.
 */
export function TestOpenDialog({
  onClose,
  target,
}: {
  readonly onClose: () => void;
  readonly target: FileTarget;
}): JSX.Element {
  const { storage } = useTestApp(target);
  return (
    <>
      <h1>{storage.name}</h1>
      {storage.ready && <OpenDialog storage={storage} onClose={onClose} />}
    </>
  );
}
