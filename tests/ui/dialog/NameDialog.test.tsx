import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { NameDialog } from "../../../src/ui/dialog/NameDialog";
import { nameTitle } from "../../../src/ui/dialog/NameDialog";
import { WORDS } from "../../support/testApp";

function field(): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>("textbox", { name: "Name" });
}

describe("nameTitle", () => {
  it("names each purpose in the app's words", () => {
    expect(nameTitle("new", WORDS)).toBe("New design");
    expect(nameTitle("saveAs", WORDS)).toBe("Save design as");
    expect(nameTitle("rename", WORDS)).toBe("Rename design");
  });
});

describe("NameDialog", () => {
  it("opens with the name selected, and gives the trimmed name", () => {
    const onSubmit = vi.fn<(name: string) => void>();
    render(
      <NameDialog
        words={WORDS}
        purpose="rename"
        name="Box"
        onSubmit={onSubmit}
        onCancel={vi.fn<() => void>()}
      />,
    );
    expect(screen.getByRole("dialog", { name: "Rename design" }).className).toBe(
      "dtaw-dialog dtaw-name-dialog dtaw-dialog-narrow",
    );
    expect([field().className, screen.getByText("Name").className]).toEqual([
      "dtaw-input dtaw-name-field",
      "dtaw-label dtaw-name-label",
    ]);
    expect(document.activeElement).toBe(field());
    expect([field().selectionStart, field().selectionEnd]).toEqual([0, 3]);
    fireEvent.change(field(), { target: { value: "  Chest " } });
    fireEvent.click(screen.getByRole("button", { name: "Rename" }));
    expect(onSubmit).toHaveBeenCalledWith("Chest");
  });

  it("refuses an empty name", () => {
    const onSubmit = vi.fn<(name: string) => void>();
    render(
      <NameDialog
        words={WORDS}
        purpose="new"
        name=""
        onSubmit={onSubmit}
        onCancel={vi.fn<() => void>()}
      />,
    );
    const create = screen.getByRole<HTMLButtonElement>("button", { name: "Create" });
    expect(create.disabled).toBe(true);
    fireEvent.change(field(), { target: { value: "   " } });
    fireEvent.submit(field());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("cancels with Cancel or Escape", () => {
    const onCancel = vi.fn<() => void>();
    render(
      <NameDialog
        words={WORDS}
        purpose="saveAs"
        name="Box"
        onSubmit={vi.fn<(name: string) => void>()}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
});
