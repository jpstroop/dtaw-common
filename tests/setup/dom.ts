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
