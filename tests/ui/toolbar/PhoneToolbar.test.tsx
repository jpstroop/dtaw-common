import type { JSX } from "react";
import type { ReactNode } from "react";
import { useState } from "react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { within } from "@testing-library/react";
import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Asking } from "../../../src/ui/toolbar/AskingDialog";
import { IDLE } from "../../../src/ui/toolbar/AskingDialog";
import { fileActions } from "../../../src/ui/toolbar/fileActions";
import { PhoneToolbar } from "../../../src/ui/toolbar/PhoneToolbar";
import { useTestApp } from "../../support/useTestApp";

function Phone({
  phoneMenu,
}: {
  readonly phoneMenu?: ((close: () => void) => ReactNode) | undefined;
}): JSX.Element {
  const { document, setDocument, storage } = useTestApp();
  const [asking, setAsking] = useState<Asking>(IDLE);
  return (
    <>
      <PhoneToolbar
        storage={storage}
        actions={fileActions(storage, undefined, setAsking)}
        phoneName={<b>{storage.name}</b>}
        phoneRow={
          <button
            type="button"
            onClick={() => {
              setDocument({ size: document.size + 1 });
            }}
          >
            Grow
          </button>
        }
        phoneMenu={phoneMenu}
      />
      <p>Asking: {asking.kind}</p>
    </>
  );
}

function button(name: string): HTMLButtonElement {
  return screen.getByRole<HTMLButtonElement>("button", { name });
}

function names(holder: HTMLElement): ReadonlyArray<string | null> {
  return within(holder)
    .getAllByRole("button")
    .map((each) => each.getAttribute("aria-label") ?? each.textContent);
}

async function shown(phoneMenu?: (close: () => void) => ReactNode): Promise<void> {
  render(<Phone phoneMenu={phoneMenu} />);
  await waitFor(() => {
    expect(screen.getByText("Untitled").tagName).toBe("B");
  });
}

async function menu(): Promise<HTMLElement> {
  fireEvent.click(button("Menu"));
  return screen.findByRole("dialog", { name: "Menu" });
}

async function closed(): Promise<void> {
  await waitFor(() => {
    expect(screen.queryByRole("dialog", { name: "Menu" })).toBeNull();
  });
}

afterEach(() => {
  document.documentElement.removeAttribute("data-theme");
});

describe("PhoneToolbar", () => {
  it("shows one row: the name and its unsaved mark, Save, the app's buttons and Menu", async () => {
    await shown();
    const row = button("Menu").parentElement;
    expect(row?.className).toBe("dtaw-toolbar-row");
    expect(names(row ?? document.body)).toEqual(["Save", "Grow", "Menu"]);
    expect(button("Menu").getAttribute("aria-haspopup")).toBe("dialog");
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByText("Not saved")).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("button", { name: /mode$/ })).toBeNull();
    expect(button("Save").disabled).toBe(true);
    fireEvent.click(button("Grow"));
    expect(screen.getByRole("img", { name: "Unsaved changes" })).toBeTruthy();
    expect(button("Save").disabled).toBe(false);
  });

  it("shows no name until the storage is ready, in the row or the menu", () => {
    render(<Phone />);
    expect(screen.queryByText("Untitled")).toBeNull();
    fireEvent.click(button("Menu"));
    const sheet = screen.getByRole("dialog", { name: "Menu" });
    expect(within(sheet).queryByRole("status")).toBeNull();
  });

  it("shows the whole name and whether it is saved under the menu's title", async () => {
    await shown();
    fireEvent.click(button("Grow"));
    const sheet = await menu();
    const status = within(sheet).getByRole("status");
    expect(status.textContent).toBe("Not saved");
    const design = status.closest<HTMLElement>(".dtaw-open-design");
    expect(design?.parentElement).toBe(sheet.querySelector(".dtaw-dialog-body"));
    expect(design?.previousElementSibling?.className).toBe("dtaw-dialog-head");
    expect(within(design ?? sheet).getByText("Untitled").className).toBe("dtaw-open-name");
    expect(sheet.closest(".dtaw-toolbar-row")).toBeNull();
    expect(sheet.previousElementSibling?.className).toBe("dtaw-toolbar-row");
    expect(within(design ?? sheet).getByRole("img", { name: "Unsaved changes" })).toBeTruthy();
  });

  it("opens a menu with the other file actions, Autosave, the app's items and the theme", async () => {
    await shown(() => <button type="button">Print</button>);
    const sheet = await menu();
    expect(sheet.className).toBe("dtaw-dialog dtaw-sheet");
    expect(names(sheet)).toEqual([
      "Close",
      "New",
      "Open",
      "Save as",
      "Rename",
      "Delete",
      "Print",
      "Light mode",
    ]);
    const items = within(sheet).getByRole("button", { name: "New" }).parentElement;
    expect(items?.className).toBe("dtaw-sheet-items");
    expect(within(sheet).getByRole("button", { name: "New" }).title).toBe("Start a new design");
    expect(
      ["Rename", "Delete"].map(
        (name) => within(sheet).getByRole<HTMLButtonElement>("button", { name }).disabled,
      ),
    ).toEqual([true, true]);
    expect(within(sheet).getByRole("checkbox", { name: "Autosave" })).toBeTruthy();
  });

  it("closes the menu on Close and on Escape", async () => {
    await shown();
    fireEvent.click(within(await menu()).getByRole("button", { name: "Close" }));
    await closed();
    fireEvent(await menu(), new Event("cancel", { cancelable: true }));
    await closed();
  });

  it("keeps the menu open while autosave is turned on, graying out Save in the row", async () => {
    await shown();
    fireEvent.click(button("Grow"));
    const sheet = await menu();
    fireEvent.click(within(sheet).getByRole("checkbox", { name: "Autosave" }));
    expect(screen.getByRole("dialog", { name: "Menu" })).toBe(sheet);
    expect([button("Save").disabled, button("Save").title]).toEqual([
      true,
      "Changes save as you work",
    ]);
  });

  it("closes the menu before a file action asks", async () => {
    await shown();
    const asks: ReadonlyArray<readonly [string, Asking["kind"]]> = [
      ["Open", "opening"],
      ["Save as", "naming"],
    ];
    for (const [action, kind] of asks) {
      fireEvent.click(within(await menu()).getByRole("button", { name: action }));
      await closed();
      expect(screen.getByText(`Asking: ${kind}`)).toBeTruthy();
    }
  });

  it("gives the app's items a way to close the menu", async () => {
    await shown((close) => (
      <button type="button" onClick={close}>
        Print
      </button>
    ));
    fireEvent.click(within(await menu()).getByRole("button", { name: "Print" }));
    await closed();
  });
});
