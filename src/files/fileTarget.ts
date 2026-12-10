import { downloadFile } from "./download";

/** A file an app exports, such as a backup or a layout drawing. */
export interface ExportFile {
  readonly name: string;
  readonly contents: string | Blob;
  /** The file's media type, such as "application/json" or "image/svg+xml". */
  readonly type: string;
}

/** Where exported files are saved. It rejects with a `StoreError` when a file can't be saved. */
export interface FileTarget {
  readonly save: (file: ExportFile) => Promise<void>;
}

/** Saves an exported file by downloading it. */
export const downloadTarget: FileTarget = {
  save: (file) =>
    new Promise((resolve) => {
      downloadFile(file);
      resolve();
    }),
};
