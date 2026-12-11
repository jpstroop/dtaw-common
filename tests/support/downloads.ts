import { vi } from "vitest";

/** The names of the files downloaded while the browser's downloads are stood in for. */
export interface CaughtDownloads {
  readonly names: ReadonlyArray<string>;
  /** Puts the browser's object URLs and link clicks back. */
  readonly restore: () => void;
}

/**
 * Stands in for the browser's object URLs, which jsdom lacks, and for link clicks, keeping the
 * name of each file downloaded. `createObjectURL` makes the URL for a file's contents.
 */
export function catchDownloads(
  createObjectURL: (blob: Blob) => string = (): string => "blob:file",
): CaughtDownloads {
  const names: Array<string> = [];
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    names.push(this.download);
  });
  Object.defineProperty(URL, "createObjectURL", { value: createObjectURL, configurable: true });
  Object.defineProperty(URL, "revokeObjectURL", {
    value: vi.fn<(url: string) => void>(),
    configurable: true,
  });
  return {
    names,
    restore: (): void => {
      click.mockRestore();
      Reflect.deleteProperty(URL, "createObjectURL");
      Reflect.deleteProperty(URL, "revokeObjectURL");
    },
  };
}
