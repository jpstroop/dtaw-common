import { promised } from "../../core/attempt";
import type { FileTarget } from "../../core/backup/fileTarget";
import { downloadFile } from "./download";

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
