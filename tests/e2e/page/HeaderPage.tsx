import type { JSX } from "react";
import { useState } from "react";
import { DesignStatus } from "dtaw-common";
import { ThemeSwitch } from "dtaw-common";
import { Toolbar } from "dtaw-common";
import { useDesignStorage } from "dtaw-common";
import { usePhoneScreen } from "dtaw-common";
import { APP } from "../../support/testApp";
import { RenameField } from "../../../src/ui/status/RenameField";
import type { Scenario } from "./scenario";

function AppButton({ label }: { readonly label: string }): JSX.Element {
  return (
    <button type="button" className="dtaw-button">
      {label}
    </button>
  );
}

/**
 * The toolbar and status in the README's header layout, showing the open design as `scenario`, above
 * the page's main part. The rename field comes from the working tree in both builds, since releases
 * up to 0.8.1 have none.
 */
export function HeaderPage({ scenario }: { readonly scenario: Scenario }): JSX.Element {
  const [document, setDocument] = useState(APP.defaults);
  const stored = useDesignStorage({ app: APP, document, setDocument });
  const { themeOnly, ...shown } = scenario;
  const storage = { ...stored, ...shown };
  const phone = usePhoneScreen();
  const name = <RenameField name={scenario.name} words={APP.words} onRename={() => undefined} />;
  return (
    <>
      <header className="dtaw-header">
        <div className="dtaw-header-title">
          <h1>Box Designer</h1>
          {!phone && <DesignStatus storage={storage} name={name} />}
        </div>
        <div className="dtaw-header-actions">
          {(phone || !themeOnly) && (
            <Toolbar
              storage={storage}
              phoneName={name}
              phoneRow={
                <>
                  <AppButton label="Undo" />
                  <AppButton label="Redo" />
                </>
              }
              phoneMenu={() => <AppButton label="Help" />}
            />
          )}
          {!phone && !themeOnly && <AppButton label="Help" />}
          {!phone && <ThemeSwitch />}
        </div>
      </header>
      <main>The box</main>
    </>
  );
}
