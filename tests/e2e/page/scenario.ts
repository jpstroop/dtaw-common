import type { SaveStatus } from "dtaw-common";

/** What the header shows of the open design. */
export interface Scenario {
  readonly name: string;
  readonly status: SaveStatus;
  readonly unsaved: boolean;
  /** Whether the header's only action on a wide screen is the theme switch. */
  readonly themeOnly?: boolean | undefined;
}

/** The scenario as a page address's query. */
export function scenarioQuery({ name, status, unsaved, themeOnly = false }: Scenario): string {
  const query = { name, status, unsaved: String(unsaved), themeOnly: String(themeOnly) };
  return `?${new URLSearchParams(query).toString()}`;
}

function isStatus(value: string | null): value is SaveStatus {
  return value === "saved" || value === "saving" || value === "notSaved";
}

/** The scenario in a page address's query. It throws when the query isn't a whole scenario. */
export function readScenario(query: string): Scenario {
  const params = new URLSearchParams(query);
  const name = params.get("name");
  const status = params.get("status");
  if (name === null || !isStatus(status)) {
    throw new Error(`The address needs a name and a status: "${query}"`);
  }
  return {
    name,
    status,
    unsaved: params.get("unsaved") === "true",
    themeOnly: params.get("themeOnly") === "true",
  };
}
