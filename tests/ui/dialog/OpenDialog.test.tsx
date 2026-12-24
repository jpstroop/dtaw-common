import { cleanup } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { within } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Mock } from "vitest";
import type { ExportFile } from "../../../src/core/backup/fileTarget";
import type { JSX } from "react";
import { useState } from "react";
import { OpenDialog } from "../../../src/ui/dialog/OpenDialog";
import { useDesignStorage } from "../../../src/ui/storage/useDesignStorage";
import { browserPreferences } from "../../../src/ui/storage/browserStorage";
import { browserStore } from "../../../src/ui/storage/browserStorage";
import type { DesignStore } from "../../../src/core/store/designStore";
import { file } from "../../support/files";
import { pick } from "../../support/files";
import { pageStorage } from "../../../src/testing/setUpDom";
import { recordingTarget } from "../../support/recordingTarget";
import { APP } from "../../support/testApp";
import { sized } from "../../support/testApp";
import { TestOpenDialog } from "../../support/TestOpenDialog";

const store = (): DesignStore => browserStore(pageStorage, APP);

interface Shown {
  readonly onClose: Mock<() => void>;
  readonly dialog: HTMLElement;
  readonly files: ReadonlyArray<ExportFile>;
}

async function shown(): Promise<Shown> {
  const onClose = vi.fn<() => void>();
  const { target, files } = recordingTarget();
  render(<TestOpenDialog onClose={onClose} target={target} />);
  const dialog = await screen.findByRole("dialog", { name: "Open design" });
  return { onClose, dialog, files };
}

function StoreOpenDialog({ store: given }: { readonly store: DesignStore }): JSX.Element {
  const [document, setDocument] = useState(APP.defaults);
  const storage = useDesignStorage({ app: APP, document, setDocument, store: given });
  return storage.ready ? <OpenDialog storage={storage} onClose={vi.fn<() => void>()} /> : <></>;
}

function openName(): string | null {
  return screen.getByRole("heading", { level: 1 }).textContent;
}

describe("OpenDialog", () => {
  it("says when nothing is saved yet, with a class for the app to style", async () => {
    await shown();
    expect((await screen.findByText("No saved designs yet.")).className).toBe("dtaw-empty");
    expect(screen.getByRole("dialog", { name: "Open design" }).className).toBe(
      "dtaw-dialog dtaw-open-dialog",
    );
  });

  it("lists saved designs, newest first, with when each was saved", async () => {
    await store().save({ name: "Old", text: sized(2), saved: "2026-01-02T03:04:00.000Z" });
    await store().save({ name: "New", text: sized(3) });
    await shown();
    const list = await screen.findByRole("list", { name: "Saved designs" });
    const items = within(list).getAllByRole("listitem");
    const opens = within(list).getAllByRole("button", { name: /^Open “/ });
    expect(opens.map((open) => open.getAttribute("aria-label"))).toEqual([
      "Open “New”",
      "Open “Old”",
    ]);
    const time = within(items[1] ?? list).getByRole("time");
    expect(time.getAttribute("datetime")).toBe("2026-01-02T03:04:00.000Z");
    expect(time.textContent).toMatch(/^Saved Jan [12], 2026, \d{1,2}:\d{2}\s[AP]M$/);
  });

  it("writes save times in American English, whatever the browser's locale", async () => {
    const locales: Array<Intl.LocalesArgument> = [];
    class RecordingFormat extends Intl.DateTimeFormat {
      constructor(locale?: Intl.LocalesArgument, options?: Intl.DateTimeFormatOptions) {
        super(locale, options);
        locales.push(locale);
      }
    }
    vi.stubGlobal("Intl", Object.create(Intl, { DateTimeFormat: { value: RecordingFormat } }));
    try {
      vi.resetModules();
      await import("../../../src/ui/dialog/OpenDialog");
    } finally {
      vi.unstubAllGlobals();
    }
    expect(locales).toEqual(["en-US"]);
  });

  it("leaves out a save time it can't read", async () => {
    const record = { id: "a", name: "Box", saved: "yesterday", version: 1, synced: false };
    render(<StoreOpenDialog store={{ ...store(), list: () => Promise.resolve([record]) }} />);
    const list = await screen.findByRole("list", { name: "Saved designs" });
    expect(within(list).getByText("Box")).toBeTruthy();
    expect(within(list).queryByRole("time")).toBeNull();
  });

  it("opens a design, closing first, and marks the one open", async () => {
    const box = await store().save({ name: "Box", text: sized(2) });
    await store().save({ name: "Lid", text: sized(3) });
    browserPreferences(pageStorage, APP).setOpenId(box.id);
    const { onClose } = await shown();
    const opened = await screen.findByRole<HTMLButtonElement>("button", { name: "Open “Box”" });
    expect([opened.textContent, opened.disabled]).toEqual(["Opened", true]);
    expect(opened.closest("li")?.getAttribute("aria-current")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Open “Lid”" }));
    expect(onClose).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(openName()).toBe("Lid");
    });
  });

  it("deletes a design after asking, and lists the rest", async () => {
    await store().save({ name: "Box", text: sized(2) });
    await store().save({ name: "Lid", text: sized(3) });
    await shown();
    fireEvent.click(await screen.findByRole("button", { name: "Delete “Box”" }));
    const confirm = screen.getByRole("dialog", { name: "Delete design" });
    fireEvent.click(within(confirm).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog", { name: "Delete design" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Delete “Box”" }));
    const again = screen.getByRole("dialog", { name: "Delete design" });
    fireEvent.click(within(again).getByRole("button", { name: "Delete" }));
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Delete “Box”" })).toBeNull();
    });
    expect(screen.getByRole("button", { name: "Delete “Lid”" })).toBeTruthy();
  });

  it("opens a design file, closing first, or says it can't be read", async () => {
    const { onClose } = await shown();
    pick("Open file…", [file("Bad.json", undefined)]);
    expect((await screen.findByRole("status")).textContent).toBe("Could not read Bad.json.");
    expect(onClose).not.toHaveBeenCalled();
    pick("Open file…", [file("Four.json", sized(4))]);
    await waitFor(() => {
      expect(openName()).toBe("Four");
    });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("downloads a saved design", async () => {
    await store().save({ name: "Box", text: sized(2) });
    const { files } = await shown();
    const download = await screen.findByRole("button", { name: "Download “Box”" });
    expect(download.title).toBe("Save this design as a file to keep or share");
    fireEvent.click(download);
    await waitFor(() => {
      expect(files).toEqual([{ name: "box.json", contents: sized(2), type: "application/json" }]);
    });
  });

  it("backs up every saved design, once there are any", async () => {
    await shown();
    await screen.findByText("No saved designs yet.");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Back up" }).disabled).toBe(true);
    cleanup();
    await store().save({ name: "Box", text: sized(2) });
    const { files } = await shown();
    await screen.findByRole("list", { name: "Saved designs" });
    fireEvent.click(screen.getByRole("button", { name: "Back up" }));
    await waitFor(() => {
      expect(files).toEqual([
        expect.objectContaining({ name: "test-tool-backup.json", type: "application/json" }),
      ]);
    });
  });

  it("restores a backup, saying what it added, and lists the designs", async () => {
    await store().save({ name: "Box", text: sized(2) });
    await shown();
    const text = APP.backup.serialize([
      { name: "Box", saved: "2026-01-01T00:00:00.000Z", document: { size: 2 } },
      { name: "Lid", saved: "2026-01-01T00:00:00.000Z", document: { size: 3 } },
    ]);
    pick("Restore…", [file("backup.json", text)]);
    expect(await screen.findByText(/^Added 1 design: “Lid”\. Skipped 1 design/)).toBeTruthy();
    expect(await screen.findByRole("button", { name: "Delete “Lid”" })).toBeTruthy();
  });

  it("shows why a backup can't be restored or read", async () => {
    const { dialog } = await shown();
    pick("Restore…", [file("old.json", "{}")]);
    expect((await within(dialog).findByRole("alert")).textContent).toBe(
      "Could not restore old.json: That isn’t a backup.",
    );
    expect(within(dialog).queryByRole("status")).toBeNull();
    pick("Restore…", [file("bad.json", undefined)]);
    expect((await within(dialog).findByRole("status")).textContent).toBe(
      "Could not read bad.json.",
    );
  });

  it("closes with Close or Escape, and shows a problem", async () => {
    pageStorage.refuse("SecurityError");
    const { onClose, dialog } = await shown();
    expect((await within(dialog).findByRole("alert")).textContent).toMatch(/blocks storage/);
    expect(within(dialog).queryByRole("list")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("stays open when Escape cancels a delete or a file chooser closes with nothing picked", async () => {
    await store().save({ name: "Box", text: sized(2) });
    const { onClose, dialog } = await shown();
    fireEvent.click(await screen.findByRole("button", { name: "Delete “Box”" }));
    const asking = screen.getByRole("dialog", { name: "Delete design" });
    fireEvent(asking, new Event("cancel", { cancelable: true }));
    expect(screen.queryByRole("dialog", { name: "Delete design" })).toBeNull();
    fireEvent(screen.getByLabelText("Open file…"), new Event("cancel", { bubbles: true }));
    expect(onClose).not.toHaveBeenCalled();
    expect(dialog.isConnected).toBe(true);
  });
});
