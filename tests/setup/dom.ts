import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { pageStorage } from "../support/pageStorage";
import { screenSize } from "../support/screenSize";

const storage = pageStorage;
Object.defineProperty(window, "localStorage", { value: storage, configurable: true });
Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });

afterEach(() => {
  cleanup();
  storage.refuse(undefined);
  storage.items.clear();
  screenSize.setPhone(false);
});

/** jsdom has no media queries; the stand-in's screen is wide until a test makes it a phone's. */
Object.defineProperty(window, "matchMedia", { value: screenSize.matchMedia, configurable: true });
Object.defineProperty(globalThis, "matchMedia", {
  value: screenSize.matchMedia,
  configurable: true,
});

/** jsdom has no modal dialogs; opening and closing set and clear `open`, as browsers do. */
Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
  value(this: HTMLDialogElement) {
    this.open = true;
  },
  configurable: true,
});
Object.defineProperty(HTMLDialogElement.prototype, "close", {
  value(this: HTMLDialogElement) {
    this.open = false;
  },
  configurable: true,
});
