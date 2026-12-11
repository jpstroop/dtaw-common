import { promised } from "../attempt";
import { downloadFile } from "./download";

/** A file an app exports, such as a backup or a layout drawing. */
export interface ExportFile {
  readonly name: string;
  readonly contents: string | Blob;
  /** The file's media type, such as "application/json" or "image/svg+xml". */
  readonly type: string;
}

/** Where exported files are saved. */
export interface FileTarget {
  /**
   * Saves a file. A target that can fail, such as a cloud drive, rejects with a `StoreError`
   * whose message is for the user; anything else it throws is a bug.
   */
  readonly save: (file: ExportFile) => Promise<void>;
}

/**
 * Saves an exported file by downloading it. The browser doesn't report whether a download worked,
 * so it rejects only when the download can't be started, which is a bug.
 */
export const downloadTarget: FileTarget = {
  save: (file) =>
    promised(() => {
      downloadFile(file);
    }),
};
