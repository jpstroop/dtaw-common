import type { DesignApp } from "../../src/app/designApp";
import type { OpenDesign } from "../../src/open/openDesign";
import { openDesign } from "../../src/open/openDesign";
import { browserPreferences } from "../../src/preferences/preferences";
import { browserStore } from "../../src/store/browserStore";
import { fixedClock } from "./memoryStorage";
import { memoryStorage } from "./memoryStorage";
import type { MemoryStorage } from "./memoryStorage";
import { APP } from "./testApp";
import type { Thing } from "./testApp";

/** An open design of the test app in fresh storage, and the things it has shown. */
export interface TestDesign {
  readonly storage: MemoryStorage;
  readonly design: OpenDesign<Thing>;
  readonly shown: Array<Thing>;
}

/** A fresh open design of the test app, or of a variant of it. */
export function openTestDesign(app: DesignApp<Thing> = APP): TestDesign {
  const storage = memoryStorage();
  const store = browserStore(storage, {
    namespace: app.namespace,
    words: app.words,
    ...fixedClock(),
  });
  const preferences = browserPreferences(storage, app);
  const shown: Array<Thing> = [];
  const design = openDesign({
    app,
    store,
    preferences,
    show: (document) => {
      shown.push(document);
    },
  });
  return { storage, design, shown };
}
