import { useState } from "react";
import type { FileTarget } from "../../src/core/backup/fileTarget";
import type { DesignStorage } from "../../src/ui/storage/useDesignStorage";
import { useDesignStorage } from "../../src/ui/storage/useDesignStorage";
import { APP } from "./testApp";
import type { Thing } from "./testApp";

/** The test app's document and its storage, as an app would hold them. */
export interface TestApp {
  readonly document: Thing;
  readonly setDocument: (document: Thing) => void;
  readonly storage: DesignStorage<Thing>;
}

/**
 * The test app, keeping its designs in the browser's storage and saving files through `target`,
 * or downloading them when it is left out.
 */
export function useTestApp(target?: FileTarget): TestApp {
  const [document, setDocument] = useState<Thing>({ size: 0 });
  const storage = useDesignStorage({ app: APP, document, setDocument, target });
  return { document, setDocument, storage };
}
