import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { DeleteDialog } from "../../../src/ui/dialog/DeleteDialog";
import { WORDS } from "../../support/testApp";

describe("DeleteDialog", () => {
  it("asks before deleting, and cancels with Cancel or Escape", () => {
    const onDelete = vi.fn<() => void>();
    const onCancel = vi.fn<() => void>();
    render(<DeleteDialog words={WORDS} name="Box" onDelete={onDelete} onCancel={onCancel} />);
    const dialog = screen.getByRole("dialog", { name: "Delete design" });
    expect(dialog.className).toBe("dtaw-dialog dtaw-delete-dialog dtaw-dialog-narrow");
    expect(dialog.textContent).toContain("Delete “Box”? This can’t be undone.");
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onDelete).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
});
