import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { memoryStorage } from "../support/memoryStorage";

const storage = memoryStorage();
Object.defineProperty(window, "localStorage", { value: storage, configurable: true });
Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });

afterEach(() => {
  cleanup();
  storage.refuse(undefined);
  storage.items.clear();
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
