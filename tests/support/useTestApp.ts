import { useState } from "react";
import type { DesignStorage } from "../../src/hook/useDesignStorage";
import { useDesignStorage } from "../../src/hook/useDesignStorage";
import { APP } from "./testApp";
import type { Thing } from "./testApp";

/** The test app's document and its storage, as an app would hold them. */
export interface TestApp {
  readonly document: Thing;
  readonly setDocument: (document: Thing) => void;
  readonly storage: DesignStorage<Thing>;
}

/** The test app, keeping its designs in the browser's storage. */
export function useTestApp(): TestApp {
  const [document, setDocument] = useState<Thing>({ size: 0 });
  const storage = useDesignStorage({ app: APP, document, setDocument });
  return { document, setDocument, storage };
}
