import { DocumentError } from "../app/documentError";
import { attempt } from "../attempt";
import type { FileTarget } from "../files/fileTarget";
import type { DesignActions } from "../open/designActions";
import { designFileName } from "../names/fileName";
import type { OpenDesign } from "../open/openDesign";
import { BackupError } from "./backup";
import { backupEntries } from "./backup";
import { backupFileName } from "./backup";
import { restoreEntries } from "./backup";
import { restoreMessage } from "./backup";

/**
 * Saving designs to files: one design to a file of its own, or every design to one backup, and
 * restoring them from it.
 */
export interface BackupActions {
  /**
   * Saves the saved design with this id to a file of its own through the file target, named after
   * the design.
   */
  readonly download: (id: string) => Promise<void>;
  /** Saves every saved design to one file through the file target. */
  readonly backUp: () => Promise<void>;
  /**
   * Restores the designs in a backup's text, skipping those already saved and numbering taken
   * names. With no saved design open, the most recently saved one opens. Resolves to a message
   * saying what was added and skipped, or undefined when the backup couldn't be restored and the
   * problem says why.
   */
  readonly restore: (text: string, fileName: string) => Promise<string | undefined>;
}

/** Downloads, backup and restore for the open design's store, saving files through `target`. */
export function backupActions<D>(
  design: OpenDesign<D>,
  actions: DesignActions<D>,
  target: FileTarget,
): BackupActions {
  const { app, store } = design;
  return {
    download: design.action(async (id: string): Promise<void> => {
      await design.run(async () => {
        const { name, text } = await store.load(id);
        await target.save({
          name: designFileName(name, app.namespace),
          contents: text,
          type: "application/json",
        });
      });
    }),
    backUp: design.action(async (): Promise<void> => {
      try {
        await design.run(async () => {
          const entries = await backupEntries(store, app.codec);
          await target.save({
            name: backupFileName(app.namespace),
            contents: app.backup.serialize(entries),
            type: "application/json",
          });
        });
      } catch (err) {
        if (!(err instanceof BackupError)) throw err;
        design.report(`Could not back up: ${err.message}`);
      }
    }),
    restore: design.action(async (text: string, fileName: string): Promise<string | undefined> => {
      const entries = attempt(() => app.backup.parse(text), DocumentError);
      if (entries instanceof DocumentError) {
        design.report(`Could not restore ${fileName}: ${entries.message}`);
        return undefined;
      }
      const restored = await design.run(async () => {
        const report = await restoreEntries(store, app.codec, entries);
        const [newest] = await store.list();
        return { report, newest };
      });
      if (restored === undefined) return undefined;
      const { report, newest } = restored;
      if (design.state().id === undefined && report.added.length > 0 && newest !== undefined) {
        await actions.open(newest.id);
      }
      return restoreMessage(report, app.words);
    }),
  };
}
