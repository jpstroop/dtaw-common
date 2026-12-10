import type { JSX } from "react";
import { DesignStatus } from "../../src/components/DesignStatus";
import { Toolbar } from "../../src/components/Toolbar";
import { useTestApp } from "./useTestApp";

/** The test app with its toolbar and status, and a Grow button that changes its document. */
export function TestToolbar(): JSX.Element {
  const { document, setDocument, storage } = useTestApp();
  return (
    <>
      <Toolbar storage={storage} />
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
