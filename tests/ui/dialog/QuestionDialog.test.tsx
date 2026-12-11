import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Question } from "../../../src/core/design/question";
import { QuestionDialog } from "../../../src/ui/dialog/QuestionDialog";
import { WORDS } from "../../support/testApp";

function shown(question: Question | undefined): void {
  render(<QuestionDialog storage={{ words: WORDS, question }} />);
}

describe("QuestionDialog", () => {
  it("shows nothing with no question waiting", () => {
    shown(undefined);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("asks about unsaved changes", () => {
    const answer = vi.fn<(reply: "save" | "discard" | "cancel") => void>();
    shown({ kind: "unsaved", name: "Box", answer });
    fireEvent.click(screen.getByRole("button", { name: "Don’t save" }));
    expect(answer.mock.calls).toEqual([["discard"]]);
  });

  it("asks about a name that's taken", () => {
    const answer = vi.fn<(reply: "replace" | "keep" | "cancel") => void>();
    shown({ kind: "taken", purpose: "rename", name: "Box", kept: "Box (2)", answer });
    expect(screen.getByRole("dialog", { name: "Rename design" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Keep both" }));
    expect(answer.mock.calls).toEqual([["keep"]]);
  });

  it("asks for a name to save under, giving undefined on Cancel", () => {
    const answer = vi.fn<(name: string | undefined) => void>();
    shown({ kind: "name", name: "Untitled", answer });
    expect(screen.getByRole("dialog", { name: "Save design as" })).toBeTruthy();
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Name" }).value).toBe("Untitled");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(answer.mock.calls).toEqual([["Untitled"], [undefined]]);
  });
});
