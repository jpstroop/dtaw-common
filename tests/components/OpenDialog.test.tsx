import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { within } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { browserPreferences } from "../../src/preferences/preferences";
import { browserStore } from "../../src/store/browserStore";
import { file } from "../support/files";
import { pick } from "../support/files";
import { pageStorage } from "../support/pageStorage";
import { APP } from "../support/testApp";
import { sized } from "../support/testApp";
import { TestOpenDialog } from "../support/TestOpenDialog";

const store = () => browserStore(pageStorage, APP);

async function shown() {
  const onClose = vi.fn();
  render(<TestOpenDialog onClose={onClose} />);
  const dialog = await screen.findByRole("dialog", { name: "Open design" });
  return { onClose, dialog };
}

function openName(): string | null | undefined {
  return document.querySelector(".test-open-name")?.textContent;
}

describe("OpenDialog", () => {
  it("says when nothing is saved yet", async () => {
    await shown();
    expect(await screen.findByText("No saved designs yet.")).toBeTruthy();
  });

  it("lists saved designs, newest first, with when each was saved", async () => {
    await store().save({ name: "Old", text: sized(2), saved: "2026-01-02T03:04:00.000Z" });
    await store().save({ name: "New", text: sized(3) });
    await shown();
    const list = await screen.findByRole("list", { name: "Saved designs" });
    const items = within(list).getAllByRole("listitem");
    expect(items.map((item) => item.querySelector(".dtaw-saved-name")?.textContent)).toEqual([
      "New",
      "Old",
    ]);
    const time = items[1]?.querySelector("time");
    expect(time?.dateTime).toBe("2026-01-02T03:04:00.000Z");
    expect(time?.textContent).toMatch(/^Saved .*2026/);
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

  it("closes with Close or Escape, and shows a problem", async () => {
    pageStorage.refuse("SecurityError");
    const { onClose, dialog } = await shown();
    expect((await within(dialog).findByRole("alert")).textContent).toMatch(/blocks storage/);
    expect(within(dialog).queryByRole("list")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
