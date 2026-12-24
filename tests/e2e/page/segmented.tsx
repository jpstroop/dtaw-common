import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "dtaw-common/tokens.css";
import "dtaw-common/components.css";
import "./page.css";
import { SegmentedPage } from "./SegmentedPage";

const root = document.getElementById("root");
if (root === null) throw new Error("The page has no root element.");
createRoot(root).render(
  <StrictMode>
    <SegmentedPage />
  </StrictMode>,
);
