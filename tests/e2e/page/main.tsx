import { showPage } from "./showPage";
import { HeaderPage } from "./HeaderPage";
import { readScenario } from "./scenario";

showPage(<HeaderPage scenario={readScenario(window.location.search)} />);
