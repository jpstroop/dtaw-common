import type { JSX } from "react";
import { OpenDialog } from "../../src/components/OpenDialog";
import { useTestApp } from "./useTestApp";

/** The test app's Open dialog, shown once the app has started, and its open design's name. */
export function TestOpenDialog({ onClose }: { readonly onClose: () => void }): JSX.Element {
  const { storage } = useTestApp();
  return (
    <>
      <p className="test-open-name">{storage.name}</p>
      {storage.ready && <OpenDialog storage={storage} onClose={onClose} />}
    </>
  );
}
