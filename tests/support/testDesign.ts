import type { DesignApp } from "../../src/core/app/designApp";
import type { OpenDesign } from "../../src/core/design/openDesign";
import { openDesign } from "../../src/core/design/openDesign";
import { browserPreferences } from "../../src/ui/storage/browserStorage";
import type { BrowserStorage } from "../../src/core/store/browserStorage";
import { browserStore } from "../../src/ui/storage/browserStorage";
import type { DesignStore } from "../../src/core/store/designStore";
import { fixedClock } from "./fixedClock";
import { memoryStorage } from "../../src/testing/memoryStorage";
import type { MemoryStorage } from "../../src/testing/memoryStorage";
import { APP } from "./testApp";
import type { Thing } from "./testApp";

/** An open design of the test app in fresh storage, and the things it has shown. */
export interface TestDesign {
  readonly storage: MemoryStorage;
  readonly design: OpenDesign<Thing>;
  readonly shown: Array<Thing>;
}

/** What an open test design is made with; each part has a plain default. */
export interface TestDesignOptions {
  /** The test app or a variant of it. */
  readonly app?: DesignApp<Thing> | undefined;
  /** Makes the store the design uses from a test store, such as one that refuses some calls. */
  readonly wrap?: ((store: DesignStore) => DesignStore) | undefined;
  /** The storage the designs and preferences are kept in; fresh when left out. */
  readonly storage?: MemoryStorage | undefined;
}

/** A browser store of the test app in this storage, with ids and times from a fixed clock. */
export function testStore(storage: BrowserStorage = memoryStorage()): DesignStore {
  return browserStore(storage, { namespace: APP.namespace, words: APP.words, ...fixedClock() });
}

/** An open design of the test app, made as the options say. */
export function openTestDesign({
  app = APP,
  wrap = (store): DesignStore => store,
  storage = memoryStorage(),
}: TestDesignOptions = {}): TestDesign {
  const preferences = browserPreferences(storage, app);
  const shown: Array<Thing> = [];
  const design = openDesign({ app, store: wrap(testStore(storage)), preferences });
  design.onShow((document) => {
    shown.push(document);
  });
  return { storage, design, shown };
}
