import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { backupActions } from "../../../src/core/backup/backupActions";
import type { BackupActions } from "../../../src/core/backup/backupActions";
import type { ExportFile } from "../../../src/core/backup/fileTarget";
import type { FileTarget } from "../../../src/core/backup/fileTarget";
import { designActions } from "../../../src/core/design/designActions";
import type { DesignActions } from "../../../src/core/design/designActions";
import type { DesignStore } from "../../../src/core/store/designStore";
import { StoreError } from "../../../src/core/store/storeError";
import { answering } from "../../support/answers";
import type { Script } from "../../support/answers";
import { recordingTarget } from "../../support/recordingTarget";
import { openTestDesign } from "../../support/testDesign";
import type { TestDesign } from "../../support/testDesign";
import { APP } from "../../support/testApp";
import type { Thing } from "../../support/testApp";
import { sized } from "../../support/testApp";

function backup(entries: ReadonlyArray<{ name: string; saved: string; size: number }>): string {
  return APP.backup.serialize(
    entries.map(({ name, saved, size }) => ({ name, saved, document: { size } })),
  );
}

interface Started extends TestDesign {
  readonly actions: DesignActions<Thing>;
  readonly backups: BackupActions;
  readonly files: ReadonlyArray<ExportFile>;
  readonly store: DesignStore;
}

async function started(script: Script = {}, target?: FileTarget): Promise<Started> {
  const test = openTestDesign();
  const { actions, start } = designActions(test.design);
  answering(test.design, script);
  const recording = recordingTarget();
  const files = recording.files;
  const backups = backupActions(test.design, actions, target ?? recording.target);
  await start();
  return { ...test, actions, backups, files, store: test.design.store };
}

describe("backupActions", () => {
  it("downloads a saved design through the file target, named after it", async () => {
    const { design, backups, files, store } = await started();
    const { id } = await store.save({ name: "Blanket chest", text: sized(2) });
    const { id: dots } = await store.save({ name: "…", text: sized(3) });
    design.report("old");
    await backups.download(id);
    await backups.download(dots);
    expect(design.state().problem).toBeUndefined();
    expect(files).toEqual([
      { name: "blanket-chest.json", contents: sized(2), type: "application/json" },
      { name: "test-tool.json", contents: sized(3), type: "application/json" },
    ]);
    await backups.download("gone");
    expect(design.state().problem).toMatch(/no longer saved/);
  });

  it("clears the problem shown before backing up or restoring", async () => {
    const { design, backups } = await started();
    design.report("old");
    await backups.backUp();
    expect(design.state().problem).toBeUndefined();
    design.report("old");
    await backups.restore(backup([]), "backup.json");
    expect(design.state().problem).toBeUndefined();
  });

  it("backs up every saved design through the file target", async () => {
    const { backups, files, store } = await started();
    await store.save({ name: "Box", text: sized(2) });
    await backups.backUp();
    expect(files).toEqual([
      {
        name: "test-tool-backup.json",
        contents: backup([{ name: "Box", saved: "2026-12-01T10:01:00.000Z", size: 2 }]),
        type: "application/json",
      },
    ]);
  });

  it("names a design that can't be backed up", async () => {
    const { design, backups, files, store } = await started();
    await store.save({ name: "Box", text: "{}" });
    await backups.backUp();
    expect(design.state().problem).toBe(
      "Could not back up: “Box” can’t be read: That isn’t a thing.",
    );
    expect(files).toEqual([]);
  });

  it("shows a file target's refusal, and lets other errors through", async () => {
    const save = vi.fn<FileTarget["save"]>(() => Promise.reject(new StoreError("Offline.")));
    const { design, backups } = await started({}, { save });
    await backups.backUp();
    expect(design.state().problem).toBe("Offline.");
    save.mockImplementationOnce(() => Promise.reject(new TypeError("a bug")));
    await expect(backups.backUp()).rejects.toThrow(/a bug/);
  });

  it("restores a backup and opens the newest design when none is open", async () => {
    const { design, backups, shown } = await started();
    const message = await backups.restore(
      backup([
        { name: "Box", saved: "2026-01-01T00:00:00.000Z", size: 2 },
        { name: "Lid", saved: "2026-02-01T00:00:00.000Z", size: 3 },
      ]),
      "backup.json",
    );
    expect(message).toBe("Added 2 designs: “Box” and “Lid”.");
    expect(design.state().name).toBe("Lid");
    expect(shown.at(-1)).toEqual({ size: 3 });
  });

  it("leaves the open design open, and asks before losing changes to an untitled one", async () => {
    const { design, actions, backups } = await started({ unsaved: ["cancel", "discard"] });
    const text = backup([{ name: "Box", saved: "2026-01-01T00:00:00.000Z", size: 2 }]);
    design.change({ size: 5 });
    await expect(backups.restore(text, "backup.json")).resolves.toBe("Added 1 design: “Box”.");
    expect(design.state()).toMatchObject({ id: undefined, current: sized(5) });
    await actions.create("Lid");
    await expect(backups.restore(text, "backup.json")).resolves.toBe(
      "No designs added. Skipped 1 design already saved: “Box”.",
    );
    expect(design.state().name).toBe("Lid");
  });

  it("says why a backup can't be restored", async () => {
    const { storage, design, backups } = await started();
    await expect(backups.restore("[1]", "old.json")).resolves.toBeUndefined();
    expect(design.state().problem).toBe("Could not restore old.json: That isn’t a backup.");
    storage.refuse("SecurityError");
    await expect(backups.restore("[]", "old.json")).resolves.toBeUndefined();
    expect(design.state().problem).toMatch(/blocks storage/);
  });

  it("lets a bug in the app's reader through", async () => {
    const test = openTestDesign({
      app: {
        ...APP,
        backup: {
          ...APP.backup,
          parse: () => {
            throw new TypeError("a bug");
          },
        },
      },
    });
    const backups = backupActions(test.design, designActions(test.design).actions, {
      save: () => Promise.resolve(),
    });
    await expect(backups.restore("[]", "old.json")).rejects.toThrow(/a bug/);
  });
});
