import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "dtaw-common/tokens.css";
import "dtaw-common/components.css";
import "./page.css";
import { HeaderPage } from "./HeaderPage";
import { readScenario } from "./scenario";

const root = document.getElementById("root");
if (root === null) throw new Error("The page has no root element.");
createRoot(root).render(
  <StrictMode>
    <HeaderPage scenario={readScenario(window.location.search)} />
  </StrictMode>,
);
