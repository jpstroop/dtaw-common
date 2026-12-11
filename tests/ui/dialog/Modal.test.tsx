import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { Modal } from "../../../src/ui/dialog/Modal";

describe("Modal", () => {
  it("opens modally, titled by its heading, staying open as it renders again", () => {
    const { rerender, unmount } = render(
      <Modal className="dtaw-test" title="Things" onCancel={vi.fn<() => void>()}>
        <p>Inside</p>
      </Modal>,
    );
    const dialog = screen.getByRole<HTMLDialogElement>("dialog", { name: "Things" });
    expect(dialog.open).toBe(true);
    expect(dialog.className).toBe("dtaw-dialog dtaw-test");
    const heading = screen.getByRole("heading", { name: "Things" });
    expect(heading.className).toBe("dtaw-dialog-title");
    expect(heading.parentElement?.className).toBe("dtaw-dialog-head");
    const body = heading.parentElement?.parentElement;
    expect([body?.className, body?.parentElement]).toEqual(["dtaw-dialog-body", dialog]);
    expect(screen.getByText("Inside").parentElement).toBe(body);
    rerender(
      <Modal className="dtaw-test" title="Things" onCancel={vi.fn<() => void>()}>
        <p>Inside again</p>
      </Modal>,
    );
    expect(dialog.open).toBe(true);
    unmount();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("leaves closing on Escape to whoever renders it", () => {
    const onCancel = vi.fn<() => void>();
    render(
      <Modal className="dtaw-test" title="Things" onCancel={onCancel}>
        <p>Inside</p>
      </Modal>,
    );
    const dialog = screen.getByRole<HTMLDialogElement>("dialog");
    const escape = new Event("cancel", { cancelable: true });
    fireEvent(dialog, escape);
    expect(onCancel).toHaveBeenCalledOnce();
    expect(escape.defaultPrevented).toBe(true);
    expect(dialog.open).toBe(true);
  });
});
