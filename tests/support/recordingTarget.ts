import type { ExportFile } from "../../src/core/backup/fileTarget";
import type { FileTarget } from "../../src/core/backup/fileTarget";

/** A file target that keeps each file it is given, and the files it has kept. */
export interface RecordingTarget {
  readonly target: FileTarget;
  readonly files: ReadonlyArray<ExportFile>;
}

/** A fresh file target that keeps the files it is given. */
export function recordingTarget(): RecordingTarget {
  const files: Array<ExportFile> = [];
  return {
    target: {
      save: (file): Promise<void> => {
        files.push(file);
        return Promise.resolve();
      },
    },
    files,
  };
}
