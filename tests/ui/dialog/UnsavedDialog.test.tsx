import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { UnsavedDialog } from "../../../src/ui/dialog/UnsavedDialog";
import type { UnsavedAnswer } from "../../../src/core/design/question";

describe("UnsavedDialog", () => {
  it("offers Save, Don't save and Cancel, and cancels on Escape", () => {
    const answer = vi.fn<(reply: UnsavedAnswer) => void>();
    render(<UnsavedDialog question={{ kind: "unsaved", name: "Box", answer }} />);
    const dialog = screen.getByRole("dialog", { name: "Unsaved changes" });
    expect(dialog.className).toBe("dtaw-dialog dtaw-unsaved-prompt dtaw-dialog-narrow");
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
