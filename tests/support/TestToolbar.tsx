import type { JSX } from "react";
import { DesignStatus } from "../../src/components/DesignStatus";
import { Toolbar } from "../../src/components/Toolbar";
import { useTestApp } from "./useTestApp";

/**
 * The test app with its toolbar and status, and a Grow button that changes its document. `onNew`
 * goes to the toolbar.
 */
export function TestToolbar({ onNew }: { readonly onNew?: () => void }): JSX.Element {
  const { document, setDocument, storage } = useTestApp();
  return (
    <>
      {onNew === undefined ? (
        <Toolbar storage={storage} />
      ) : (
        <Toolbar storage={storage} onNew={onNew} />
      )}
      <DesignStatus storage={storage} />
      <button
        type="button"
        onClick={() => {
          setDocument({ size: document.size + 1 });
        }}
      >
        Grow
      </button>
    </>
  );
}
