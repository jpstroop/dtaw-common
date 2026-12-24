import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import type { JSX } from "react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { Modal } from "../../../src/ui/dialog/Modal";
import type { ModalHint } from "../../../src/ui/dialog/Modal";

function shown(name: string): HTMLDialogElement {
  return screen.getByRole<HTMLDialogElement>("dialog", { name });
}

function escape(dialog: HTMLDialogElement): Event {
  const event = new Event("cancel", { cancelable: true });
  fireEvent(dialog, event);
  return event;
}

function closeNatively(...dialogs: ReadonlyArray<HTMLDialogElement>): void {
  for (const dialog of dialogs) dialog.close();
  for (const dialog of dialogs) fireEvent(dialog, new Event("close"));
}

function description(dialog: HTMLDialogElement): string | null | undefined {
  const id = dialog.getAttribute("aria-describedby");
  return id === null ? undefined : document.getElementById(id)?.textContent;
}

function Hinted({
  title,
  hint,
}: {
  readonly title: string;
  readonly hint: ModalHint;
}): JSX.Element {
  return (
    <Modal className="dtaw-test" title={title} hint={hint} onClose={vi.fn<() => void>()}>
      <p>Inside {title}</p>
    </Modal>
  );
}

describe("Modal", () => {
  it("opens modally, titled by its heading, staying open as it renders again", () => {
    const { rerender, unmount } = render(
      <Modal className="dtaw-test" title="Things" onClose={vi.fn<() => void>()}>
        <p>Inside</p>
      </Modal>,
    );
    const dialog = shown("Things");
    expect(dialog.open).toBe(true);
    expect(dialog.className).toBe("dtaw-dialog dtaw-test");
    expect(description(dialog)).toBeUndefined();
    const heading = screen.getByRole("heading", { name: "Things" });
    expect(heading.className).toBe("dtaw-dialog-title");
    expect(heading.parentElement?.className).toBe("dtaw-dialog-head");
    const body = heading.parentElement?.parentElement;
    expect([body?.className, body?.parentElement]).toEqual(["dtaw-dialog-body", dialog]);
    expect(screen.getByText("Inside").parentElement).toBe(body);
    expect(heading.parentElement?.children).toHaveLength(1);
    rerender(
      <Modal className="dtaw-test" title="Things" onClose={vi.fn<() => void>()}>
        <p>Inside again</p>
      </Modal>,
    );
    expect(dialog.open).toBe(true);
    unmount();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("puts its head beside the heading", () => {
    render(
      <Modal
        className="dtaw-test"
        title="Things"
        head={<button type="button">Close</button>}
        onClose={vi.fn<() => void>()}
      >
        <p>Inside</p>
      </Modal>,
    );
    const heading = screen.getByRole("heading", { name: "Things" });
    expect(screen.getByRole("button", { name: "Close" }).previousElementSibling).toBe(heading);
  });

  it("takes its name from an element among its contents, with no heading of its own", () => {
    render(
      <Modal className="dtaw-test" labelledBy="notice" onClose={vi.fn<() => void>()}>
        <p id="notice">Best on a larger screen.</p>
      </Modal>,
    );
    const body = shown("Best on a larger screen.").firstElementChild;
    expect(body?.className).toBe("dtaw-dialog-body");
    expect(body?.children).toHaveLength(1);
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("shows a hint under the heading, describing only the dialogs whose hint does", () => {
    render(
      <>
        <Hinted title="First" hint={{ text: "About the first", describes: true }} />
        <Hinted title="Second" hint={{ text: "About the second", describes: true }} />
        <Hinted title="Third" hint={{ text: "A note", describes: false }} />
      </>,
    );
    expect(["First", "Second", "Third"].map((name) => description(shown(name)))).toEqual([
      "About the first",
      "About the second",
      undefined,
    ]);
    const note = screen.getByText("A note");
    expect(note.className).toBe("dtaw-hint");
    expect(note.previousElementSibling?.className).toBe("dtaw-dialog-head");
    expect(note.nextElementSibling).toBe(screen.getByText("Inside Third"));
  });

  it("opens and closes with open, keeping its contents", () => {
    const things = (open: boolean): JSX.Element => (
      <Modal className="dtaw-test" title="Things" open={open} onClose={vi.fn<() => void>()}>
        <input aria-label="Size" />
      </Modal>
    );
    const { rerender } = render(things(false));
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(things(true));
    const dialog = shown("Things");
    expect(dialog.open).toBe(true);
    const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Size" });
    field.value = "12";
    rerender(things(false));
    expect(dialog.open).toBe(false);
    rerender(things(true));
    expect(shown("Things")).toBe(dialog);
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Size" }).value).toBe("12");
  });

  it("leaves closing on Escape to whoever renders it", () => {
    const onClose = vi.fn<() => void>();
    render(
      <Modal className="dtaw-test" title="Things" onClose={onClose}>
        <p>Inside</p>
      </Modal>,
    );
    const dialog = shown("Things");
    expect(escape(dialog).defaultPrevented).toBe(true);
    expect(onClose).toHaveBeenCalledOnce();
    expect(dialog.open).toBe(true);
  });

  it("calls onClose on a press outside the panel only when asked to, and never on one inside", () => {
    const onClose = vi.fn<() => void>();
    const things = (pressOutsideCloses: boolean | undefined): JSX.Element => (
      <Modal
        className="dtaw-test"
        title="Things"
        pressOutsideCloses={pressOutsideCloses}
        onClose={onClose}
      >
        <p>Inside</p>
      </Modal>
    );
    const { rerender } = render(things(undefined));
    fireEvent.click(shown("Things"));
    rerender(things(false));
    fireEvent.click(shown("Things"));
    rerender(things(true));
    fireEvent.click(screen.getByText("Inside"));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(shown("Things"));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("keeps Escape and a press outside to itself when opened from another dialog", () => {
    const onOuterCancel = vi.fn<() => void>();
    const onMiddleClose = vi.fn<() => void>();
    const onInnerClose = vi.fn<() => void>();
    render(
      <dialog open aria-label="Outer" onCancel={onOuterCancel}>
        <Modal className="dtaw-test" title="Middle" pressOutsideCloses onClose={onMiddleClose}>
          <Modal className="dtaw-test" title="Inner" pressOutsideCloses onClose={onInnerClose}>
            <p>Inside</p>
          </Modal>
        </Modal>
      </dialog>,
    );
    escape(shown("Inner"));
    fireEvent.click(shown("Inner"));
    expect(onInnerClose).toHaveBeenCalledTimes(2);
    expect(onMiddleClose).not.toHaveBeenCalled();
    escape(shown("Middle"));
    expect(onMiddleClose).toHaveBeenCalledOnce();
    expect(onOuterCancel).not.toHaveBeenCalled();
  });

  it("opens again when the browser closes it, unless it should be closed", () => {
    const onClose = vi.fn<() => void>();
    const things = (open: boolean): JSX.Element => (
      <Modal className="dtaw-test" title="Things" open={open} onClose={onClose}>
        <p>Inside</p>
      </Modal>
    );
    const { rerender } = render(things(true));
    const dialog = shown("Things");
    closeNatively(dialog);
    expect(dialog.open).toBe(true);
    rerender(things(false));
    fireEvent(dialog, new Event("close"));
    expect(dialog.open).toBe(false);
    rerender(things(true));
    expect(dialog.open).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("opens again under the dialog opened from it when the browser closes both", () => {
    render(
      <Modal className="dtaw-test" title="Outer" onClose={vi.fn<() => void>()}>
        <Modal className="dtaw-test" title="Inner" onClose={vi.fn<() => void>()}>
          <p>Inside</p>
        </Modal>
      </Modal>,
    );
    const outer = shown("Outer");
    const inner = shown("Inner");
    const showModal = vi.spyOn(HTMLDialogElement.prototype, "showModal");
    try {
      closeNatively(inner, outer);
      expect(showModal.mock.contexts).toEqual([outer, inner]);
    } finally {
      showModal.mockRestore();
    }
    expect([outer.open, inner.open]).toEqual([true, true]);
  });

  it("ignores an Escape that also makes the browser close a dialog opened from it", () => {
    const onClose = vi.fn<() => void>();
    const nested = (open: boolean): JSX.Element => (
      <Modal className="dtaw-test" title="Outer" onClose={onClose}>
        <Modal className="dtaw-test" title="Inner" open={open} onClose={vi.fn<() => void>()}>
          <p>Inside</p>
        </Modal>
      </Modal>
    );
    const { rerender } = render(nested(true));
    const outer = shown("Outer");
    shown("Inner").close();
    expect(escape(outer).defaultPrevented).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
    rerender(nested(false));
    escape(outer);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("stays open when a file chooser among its contents is canceled", () => {
    const onClose = vi.fn<() => void>();
    render(
      <Modal className="dtaw-test" title="Things" onClose={onClose}>
        <input type="file" aria-label="Pick" />
      </Modal>,
    );
    fireEvent(screen.getByLabelText("Pick"), new Event("cancel", { bubbles: true }));
    expect(onClose).not.toHaveBeenCalled();
  });
});
