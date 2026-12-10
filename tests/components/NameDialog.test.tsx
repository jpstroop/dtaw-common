import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { NameDialog } from "../../src/components/NameDialog";
import { nameTitle } from "../../src/components/NameDialog";
import type { TakenQuestion } from "../../src/open/question";
import { WORDS } from "../support/memoryStorage";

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
    const onSubmit = vi.fn();
    render(
      <NameDialog
        words={WORDS}
        purpose="rename"
        name="Box"
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("dialog", { name: "Rename design" })).toBeTruthy();
    expect(document.activeElement).toBe(field());
    expect([field().selectionStart, field().selectionEnd]).toEqual([0, 3]);
    fireEvent.change(field(), { target: { value: "  Chest " } });
    fireEvent.click(screen.getByRole("button", { name: "Rename" }));
    expect(onSubmit).toHaveBeenCalledWith("Chest");
  });

  it("refuses an empty name", () => {
    const onSubmit = vi.fn();
    render(
      <NameDialog words={WORDS} purpose="new" name="" onSubmit={onSubmit} onCancel={vi.fn()} />,
    );
    const create = screen.getByRole<HTMLButtonElement>("button", { name: "Create" });
    expect(create.disabled).toBe(true);
    fireEvent.change(field(), { target: { value: "   " } });
    fireEvent.submit(field());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("cancels with Cancel or Escape", () => {
    const onCancel = vi.fn();
    render(
      <NameDialog
        words={WORDS}
        purpose="saveAs"
        name="Box"
        onSubmit={vi.fn()}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it("asks whether to replace a design with the name or keep both", () => {
    const answer = vi.fn();
    const taken: TakenQuestion = {
      kind: "taken",
      purpose: "new",
      name: "Box",
      kept: "Box (2)",
      answer,
    };
    render(
      <NameDialog
        words={WORDS}
        purpose="new"
        name="Box"
        taken={taken}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("dialog", { name: "New design" }).textContent).toContain(
      "There’s already a design named “Box”. Replace it, or keep both and name this one “Box (2)”?",
    );
    expect(screen.queryByRole("textbox")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Replace" }));
    fireEvent.click(screen.getByRole("button", { name: "Keep both" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    expect(answer.mock.calls).toEqual([["replace"], ["keep"], ["cancel"], ["cancel"]]);
  });
});
