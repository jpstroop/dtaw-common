import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { BackupError } from "../../../src/core/backup/backup";
import { StoreError } from "../../../src/core/store/storeError";
import { backupEntries } from "../../../src/core/backup/backup";
import { backupFileName } from "../../../src/core/backup/backup";
import { restoreEntries } from "../../../src/core/backup/backup";
import { restoreMessage } from "../../../src/core/backup/backup";
import { WORDS } from "../../support/testApp";
import { APP } from "../../support/testApp";
import { sized } from "../../support/testApp";
import { testStore } from "../../support/testDesign";

describe("backupFileName", () => {
  it("names the backup after the namespace", () => {
    expect(backupFileName("dovetail-designer")).toBe("dovetail-designer-backup.json");
  });
});

describe("backupEntries", () => {
  it("gives every saved design, the most recently saved first", async () => {
    const saved = testStore();
    await saved.save({ name: "Box", text: sized(2) });
    await saved.save({ name: "Lid", text: sized(3) });
    expect(await backupEntries(saved, APP.codec)).toEqual([
      { name: "Lid", saved: "2026-12-01T10:02:00.000Z", document: { size: 3 } },
      { name: "Box", saved: "2026-12-01T10:01:00.000Z", document: { size: 2 } },
    ]);
  });

  it("names a design that can't be read", async () => {
    const saved = testStore();
    await saved.save({ name: "Box", text: "{}" });
    const error = await backupEntries(saved, APP.codec).catch((err: unknown) => err);
    expect(error).toBeInstanceOf(BackupError);
    expect(error).toBeInstanceOf(StoreError);
    expect(error).toHaveProperty("name", "BackupError");
    await expect(backupEntries(saved, APP.codec)).rejects.toThrow(
      /^Could not back up: “Box” can’t be read: That isn’t a thing\.$/,
    );
  });

  it("lets a bug in the app's reader through", async () => {
    const saved = testStore();
    await saved.save({ name: "Box", text: "{}" });
    const codec = {
      ...APP.codec,
      parse: (): never => {
        throw new TypeError("a bug");
      },
    };
    await expect(backupEntries(saved, codec)).rejects.toThrow(/a bug/);
  });
});

describe("restoreEntries", () => {
  it("adds designs with their times, skipping those saved and numbering taken names", async () => {
    const saved = testStore();
    await saved.save({ name: "Box", text: sized(2) });
    await saved.save({ name: "Lid", text: sized(3) });
    const report = await restoreEntries(saved, APP.codec, [
      { name: "Box", saved: "2020-01-01T00:00:00.000Z", document: { size: 2 } },
      { name: "Lid", saved: "2020-01-01T00:00:00.000Z", document: { size: 9 } },
      { name: "Top", saved: "2020-01-02T00:00:00.000Z", document: { size: 4 } },
      { name: "Top", saved: "2020-01-02T00:00:00.000Z", document: { size: 4 } },
    ]);
    expect(report).toEqual({ added: ["Lid (2)", "Top"], skipped: ["Box", "Top"] });
    const top = (await saved.list()).find(({ name }) => name === "Top");
    expect(top?.saved).toBe("2020-01-02T00:00:00.000Z");
  });

  it("numbers a name taken by a design restored before it", async () => {
    const report = await restoreEntries(testStore(), APP.codec, [
      { name: "Box", saved: "2020-01-01T00:00:00.000Z", document: { size: 2 } },
      { name: "Box", saved: "2020-01-01T00:00:00.000Z", document: { size: 3 } },
    ]);
    expect(report).toEqual({ added: ["Box", "Box (2)"], skipped: [] });
  });

  it("skips a design matching any saved design of its name", async () => {
    const saved = testStore();
    await saved.save({ name: "Box", text: sized(2) });
    await saved.save({ name: "Box", text: sized(3) });
    const report = await restoreEntries(saved, APP.codec, [
      { name: "Box", saved: "2020-01-01T00:00:00.000Z", document: { size: 2 } },
      { name: "Box", saved: "2020-01-01T00:00:00.000Z", document: { size: 3 } },
    ]);
    expect(report).toEqual({ added: [], skipped: ["Box", "Box"] });
  });

  it("keeps a readable time as an ISO time and saves an unreadable one as now", async () => {
    const saved = testStore();
    await restoreEntries(saved, APP.codec, [
      { name: "Box", saved: "yesterday", document: { size: 2 } },
      { name: "Lid", saved: "2020-01-02", document: { size: 3 } },
    ]);
    expect((await saved.list()).map(({ name, saved: when }) => [name, when])).toEqual([
      ["Box", "2026-12-01T10:01:00.000Z"],
      ["Lid", "2020-01-02T00:00:00.000Z"],
    ]);
  });
});

describe("restoreMessage", () => {
  it("names up to three designs added and skipped, in the app's words", () => {
    expect(restoreMessage({ added: [], skipped: [] }, WORDS)).toBe("The file holds no designs.");
    expect(restoreMessage({ added: ["Box"], skipped: [] }, WORDS)).toBe("Added 1 design: “Box”.");
    expect(restoreMessage({ added: ["A", "B"], skipped: ["C"] }, WORDS)).toBe(
      "Added 2 designs: “A” and “B”. Skipped 1 design already saved: “C”.",
    );
    expect(restoreMessage({ added: [], skipped: ["A", "B", "C"] }, WORDS)).toBe(
      "No designs added. Skipped 3 designs already saved: “A”, “B”, and “C”.",
    );
  });

  it("counts more than three", () => {
    const four = ["A", "B", "C", "D"];
    expect(restoreMessage({ added: four, skipped: four }, WORDS)).toBe(
      "Added 4 designs. Skipped 4 already saved.",
    );
  });
});
