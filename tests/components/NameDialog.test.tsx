import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { NameDialog } from "../../src/components/NameDialog";
import { nameTitle } from "../../src/components/NameDialog";
import { TakenDialog } from "../../src/components/NameDialog";
import type { TakenAnswer } from "../../src/open/question";
import type { TakenQuestion } from "../../src/open/question";
import { WORDS } from "../support/testApp";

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
    expect(screen.getByRole("dialog", { name: "Rename design" })).toBeTruthy();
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

describe("TakenDialog", () => {
  it("asks whether to replace a design with the name or keep both", () => {
    const answer = vi.fn<(reply: TakenAnswer) => void>();
    const question: TakenQuestion = {
      kind: "taken",
      purpose: "new",
      name: "Box",
      kept: "Box (2)",
      answer,
    };
    render(<TakenDialog words={WORDS} question={question} />);
    expect(screen.getByRole("dialog", { name: "New design" }).textContent).toContain(
      "There’s already a design named “Box”. Replace it, or keep both and name this one “Box (2)”?",
    );
    fireEvent.click(screen.getByRole("button", { name: "Replace" }));
    fireEvent.click(screen.getByRole("button", { name: "Keep both" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    expect(answer.mock.calls).toEqual([["replace"], ["keep"], ["cancel"], ["cancel"]]);
  });
});
