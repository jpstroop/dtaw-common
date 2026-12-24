import { StrictMode } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "dtaw-common/tokens.css";
import "dtaw-common/components.css";
import "./page.css";

/** Loads the shared styles and shows a test page in the document's root element. */
export function showPage(page: ReactNode): void {
  const root = document.getElementById("root");
  if (root === null) throw new Error("The page has no root element.");
  createRoot(root).render(<StrictMode>{page}</StrictMode>);
}
