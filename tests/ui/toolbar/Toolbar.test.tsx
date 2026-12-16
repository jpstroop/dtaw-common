import type { JSX } from "react";
import type { ReactNode } from "react";
import { act } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { within } from "@testing-library/react";
import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { Toolbar } from "../../../src/ui/toolbar/Toolbar";
import { pageStorage } from "../../support/pageStorage";
import { screenSize } from "../../support/screenSize";
import { TestToolbar } from "../../support/TestToolbar";
import { useTestApp } from "../../support/useTestApp";

function button(name: string): HTMLButtonElement {
  return screen.getByRole<HTMLButtonElement>("button", { name });
}

function click(name: string): void {
  fireEvent.click(button(name));
}

function status(): string | null {
  return screen.getByRole("status").textContent;
}

async function shown(): Promise<void> {
  render(<TestToolbar />);
  await waitFor(() => {
    expect(screen.getByText("Untitled")).toBeTruthy();
  });
}

async function choose(dialog: string, choice: string): Promise<void> {
  const shownDialog = await screen.findByRole("dialog", { name: dialog });
  fireEvent.click(within(shownDialog).getByRole("button", { name: choice }));
}

async function nameField(dialog: string): Promise<HTMLInputElement> {
  const shownDialog = await screen.findByRole("dialog", { name: dialog });
  return within(shownDialog).getByRole<HTMLInputElement>("textbox");
}

async function named(dialog: string, name: string, submit: string): Promise<void> {
  fireEvent.change(await nameField(dialog), { target: { value: name } });
  await choose(dialog, submit);
}

async function opened(name: string): Promise<void> {
  await waitFor(() => {
    expect(screen.getByText(name)).toBeTruthy();
  });
}

describe("Toolbar", () => {
  it("starts untitled and not saved, with nothing to save, rename or delete", async () => {
    await shown();
    expect(status()).toBe("Not saved");
    expect(screen.queryByRole("img", { name: "Unsaved changes" })).toBeNull();
    expect(["Save", "Rename", "Delete"].map((name) => button(name).disabled)).toEqual([
      true,
      true,
      true,
    ]);
    expect([button("New").disabled, button("Save as").disabled]).toEqual([false, false]);
    expect(button("New").title).toBe("Start a new design");
    const autosave = screen.getByRole<HTMLInputElement>("checkbox", { name: "Autosave" });
    expect([autosave.checked, autosave.parentElement?.className]).toEqual([
      false,
      "dtaw-check dtaw-autosave",
    ]);
  });

  it("marks unsaved changes, and saves an untitled design under a name", async () => {
    await shown();
    click("Grow");
    expect(screen.getByRole("img", { name: "Unsaved changes" }).textContent).toBe("•");
    expect(status()).toBe("Not saved");
    click("Save");
    const field = await nameField("Save design as");
    expect(field.value).toBe("Untitled");
    await named("Save design as", "Box", "Save");
    await opened("Box");
    expect(status()).toBe("Saved");
    expect(screen.queryByRole("img", { name: "Unsaved changes" })).toBeNull();
    expect([button("Rename").disabled, button("Delete").disabled]).toEqual([false, false]);
  });

  it("stops saving an untitled design when the name is cancelled", async () => {
    await shown();
    click("Grow");
    click("Save");
    await screen.findByRole("dialog", { name: "Save design as" });
    click("Cancel");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    expect(status()).toBe("Not saved");
  });

  it("creates a design, asking about a name that's taken", async () => {
    await shown();
    click("New");
    const field = await nameField("New design");
    expect(field.value).toBe("");
    await named("New design", "Box", "Create");
    await opened("Box");
    click("New");
    await named("New design", "Box", "Create");
    await screen.findByText(/There’s already a design named “Box”/);
    await choose("New design", "Keep both");
    await opened("Box (2)");
  });

  it("asks before losing unsaved changes, then for the new design's name", async () => {
    await shown();
    click("Grow");
    click("New");
    await choose("Unsaved changes", "Cancel");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    click("New");
    await choose("Unsaved changes", "Don’t save");
    await named("New design", "Lid", "Create");
    await opened("Lid");
  });

  it("starts a new design the app's own way, after asking about unsaved changes", async () => {
    const onNew = vi.fn<() => void>();
    render(<TestToolbar onNew={onNew} />);
    await opened("Untitled");
    click("Grow");
    click("New");
    await choose("Unsaved changes", "Cancel");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    expect(onNew).not.toHaveBeenCalled();
    click("New");
    await choose("Unsaved changes", "Don’t save");
    await waitFor(() => {
      expect(onNew).toHaveBeenCalledOnce();
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("saves a copy, renames and deletes the open design", async () => {
    await shown();
    click("New");
    await named("New design", "Box", "Create");
    await opened("Box");
    click("Save as");
    await named("Save design as", "Copy", "Save");
    await opened("Copy");
    click("Rename");
    const field = await nameField("Rename design");
    expect(field.value).toBe("Copy");
    await named("Rename design", "Chest", "Rename");
    await opened("Chest");
    click("Delete");
    await screen.findByText("Delete “Chest”? This can’t be undone.");
    await choose("Delete design", "Cancel");
    expect(screen.queryByRole("dialog")).toBeNull();
    click("Delete");
    await choose("Delete design", "Delete");
    await opened("Untitled");
  });

  it("opens a saved design from the Open dialog", async () => {
    await shown();
    click("New");
    await named("New design", "Box", "Create");
    await opened("Box");
    click("New");
    await named("New design", "Lid", "Create");
    await opened("Lid");
    click("Open");
    await choose("Open design", "Open “Box”");
    await opened("Box");
    click("Open");
    await choose("Open design", "Close");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("keeps the Open dialog under a question it leads to", async () => {
    await shown();
    click("New");
    await named("New design", "Box", "Create");
    await opened("Box");
    click("Grow");
    click("Open");
    await choose("Open design", "Delete “Box”");
    await choose("Delete design", "Delete");
    await choose("Unsaved changes", "Don’t save");
    await opened("Untitled");
    expect(screen.getByRole("dialog", { name: "Open design" })).toBeTruthy();
  });

  it("closes a name dialog on Cancel", async () => {
    await shown();
    click("New");
    await screen.findByRole("dialog", { name: "New design" });
    click("Cancel");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("grays out Save while autosave is on", async () => {
    await shown();
    fireEvent.click(screen.getByRole("checkbox", { name: "Autosave" }));
    click("Grow");
    expect(button("Save").disabled).toBe(true);
    expect(button("Save").title).toBe("Changes save as you work");
    expect(status()).toBe("Saving…");
    await opened("Untitled");
    await waitFor(() => {
      expect(status()).toBe("Saved");
    });
  });

  it("shows a problem", async () => {
    await shown();
    pageStorage.refuse("SecurityError");
    click("New");
    await named("New design", "Box", "Create");
    expect((await screen.findByRole("alert")).textContent).toMatch(/blocks storage/);
  });
});

function PhoneApp({
  phoneMenu,
}: {
  readonly phoneMenu?: ((close: () => void) => ReactNode) | undefined;
}): JSX.Element {
  const { document, setDocument, storage } = useTestApp();
  return (
    <Toolbar
      storage={storage}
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
  );
}

async function onPhone(phoneMenu?: (close: () => void) => ReactNode): Promise<void> {
  screenSize.setPhone(true);
  render(<PhoneApp phoneMenu={phoneMenu} />);
  await waitFor(() => {
    expect(screen.getByText("Untitled").tagName).toBe("B");
  });
}

async function menu(): Promise<HTMLElement> {
  click("Menu");
  return screen.findByRole("dialog", { name: "Menu" });
}

function names(holder: HTMLElement): ReadonlyArray<string | null> {
  return within(holder)
    .getAllByRole("button")
    .map((each) => each.getAttribute("aria-label") ?? each.textContent);
}

async function closed(): Promise<void> {
  await waitFor(() => {
    expect(screen.queryByRole("dialog", { name: "Menu" })).toBeNull();
  });
}

describe("Toolbar on a wide screen", () => {
  it("leaves out the items for a phone's screen", async () => {
    render(<TestToolbar />);
    await opened("Untitled");
    const toolbar = button("New").closest(".dtaw-toolbar");
    expect(toolbar?.className).toBe("dtaw-toolbar");
    expect(toolbar?.firstElementChild?.className).toBe("dtaw-toolbar-buttons");
    expect(names(toolbar instanceof HTMLElement ? toolbar : document.body)).toEqual([
      "New",
      "Open",
      "Save",
      "Save as",
      "Rename",
      "Delete",
    ]);
    expect(screen.queryByRole("button", { name: "Menu" })).toBeNull();
  });

  it("ignores the items for a phone's screen", async () => {
    render(<PhoneApp phoneMenu={() => <button type="button">Print</button>} />);
    await screen.findByRole("checkbox", { name: "Autosave" });
    expect(screen.queryByText("Untitled")).toBeNull();
    expect(["Grow", "Print", "Menu"].map((name) => screen.queryByRole("button", { name }))).toEqual(
      [null, null, null],
    );
  });
});

describe("Toolbar on a phone's screen", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("data-theme");
  });

  it("folds the file actions into a menu, which closes for the dialog an action asks with", async () => {
    await onPhone();
    const toolbar = button("Menu").closest(".dtaw-toolbar");
    expect(toolbar?.className).toBe("dtaw-toolbar dtaw-toolbar-phone");
    expect(screen.queryByRole("button", { name: "New" })).toBeNull();
    fireEvent.click(within(await menu()).getByRole("button", { name: "New" }));
    await named("New design", "Box", "Create");
    await closed();
    await opened("Box");
    fireEvent.click(within(await menu()).getByRole("button", { name: "Rename" }));
    await named("Rename design", "Chest", "Rename");
    await opened("Chest");
    fireEvent.click(within(await menu()).getByRole("button", { name: "Delete" }));
    await closed();
    await choose("Delete design", "Delete");
    await opened("Untitled");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("keeps a dialog open as the screen widens and narrows again", async () => {
    await onPhone();
    fireEvent.click(within(await menu()).getByRole("button", { name: "New" }));
    await screen.findByRole("dialog", { name: "New design" });
    act(() => {
      screenSize.setPhone(false);
    });
    expect(screen.getByRole("dialog", { name: "New design" })).toBeTruthy();
    expect(button("Open")).toBeTruthy();
    act(() => {
      screenSize.setPhone(true);
    });
    await named("New design", "Box", "Create");
    await opened("Box");
    expect(screen.queryByRole("dialog", { name: "Menu" })).toBeNull();
  });
});
