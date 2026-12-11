import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { UnsavedPrompt } from "../../src/components/UnsavedPrompt";
import type { UnsavedAnswer } from "../../src/open/question";

describe("UnsavedPrompt", () => {
  it("offers Save, Don't save and Cancel, and cancels on Escape", () => {
    const answer = vi.fn<(reply: UnsavedAnswer) => void>();
    render(<UnsavedPrompt question={{ kind: "unsaved", name: "Box", answer }} />);
    const dialog = screen.getByRole("dialog", { name: "Unsaved changes" });
    expect(dialog.textContent).toContain(
      "Save your changes to “Box” first? If you don’t, they’ll be lost.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    fireEvent.click(screen.getByRole("button", { name: "Don’t save" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(answer.mock.calls).toEqual([["save"], ["discard"], ["cancel"], ["cancel"]]);
  });
});
