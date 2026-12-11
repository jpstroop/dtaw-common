import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { TakenDialog } from "../../../src/ui/dialog/TakenDialog";
import type { TakenAnswer } from "../../../src/core/design/question";
import type { TakenQuestion } from "../../../src/core/design/question";
import { WORDS } from "../../support/testApp";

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
    expect(screen.getByRole("dialog").className).toBe(
      "dtaw-dialog dtaw-name-dialog dtaw-dialog-narrow",
    );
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
