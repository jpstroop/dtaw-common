import { memoryStorage } from "./memoryStorage";

/** The in-memory storage that component tests use as the browser's local storage. */
export const pageStorage = memoryStorage();
