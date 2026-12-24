import { createEvent } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import type { Mock } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Words } from "../../../src/core/app/words";
import { RenameField } from "../../../src/ui/status/RenameField";
import { WORDS } from "../../support/testApp";

function shown(words: Words = WORDS): Mock<(name: string) => void> {
  const onRename = vi.fn<(name: string) => void>();
  render(<RenameField name="Box" words={words} onRename={onRename} />);
  return onRename;
}

function button(): HTMLButtonElement {
  return screen.getByRole<HTMLButtonElement>("button", { name: "Rename Box" });
}

function field(name = "Design name"): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>("textbox", { name });
}

function type(value: string): void {
  fireEvent.change(field(), { target: { value } });
}

function expectClosed(): void {
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(button().textContent).toBe("Box");
}

describe("RenameField", () => {
  it("shows the name as a button with a pencil", () => {
    shown();
    expect(button().type).toBe("button");
    expect(button().className).toBe("dtaw-open-name");
    expect(button().textContent).toBe("Box");
    expect(button().lastElementChild?.matches("svg.dtaw-icon[aria-hidden='true']")).toBe(true);
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it.each([
    [{ singular: "design", plural: "designs" }, "Rename this design", "Design name"],
    [{ singular: "profile", plural: "profiles" }, "Rename this profile", "Profile name"],
  ])("takes its wording from the app's words: $singular", (words, title, label) => {
    shown(words);
    expect(button().title).toBe(title);
    fireEvent.click(button());
    expect(field(label).className).toBe("dtaw-input");
  });

  it("opens with the name selected", () => {
    shown();
    fireEvent.click(button());
    expect(document.activeElement).toBe(field());
    expect(field().value).toBe("Box");
    expect([field().selectionStart, field().selectionEnd]).toEqual([0, 3]);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renames once with Enter, trimming the name", () => {
    const onRename = shown();
    fireEvent.click(button());
    type(" Chest ");
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(onRename.mock.calls).toEqual([["Chest"]]);
    expectClosed();
  });

  it("renames on leaving the field, and not while typing", () => {
    const onRename = shown();
    fireEvent.click(button());
    type("Lid");
    fireEvent.keyDown(field(), { key: "a" });
    expect(field().value).toBe("Lid");
    expect(onRename).not.toHaveBeenCalled();
    fireEvent.blur(field());
    expect(onRename.mock.calls).toEqual([["Lid"]]);
    expectClosed();
  });

  it("cancels with Escape, keeping the key from the page, and can rename again", () => {
    const onRename = shown();
    fireEvent.click(button());
    type("Chest");
    const escape = createEvent.keyDown(field(), { key: "Escape" });
    fireEvent(field(), escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(onRename).not.toHaveBeenCalled();
    expectClosed();
    fireEvent.click(button());
    expect(field().value).toBe("Box");
    type("Lid");
    fireEvent.blur(field());
    expect(onRename.mock.calls).toEqual([["Lid"]]);
  });

  it("stays open on Enter while empty, and keeps the name when left empty", () => {
    const onRename = shown();
    fireEvent.click(button());
    type("  ");
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(field().value).toBe("  ");
    fireEvent.blur(field());
    expect(onRename).not.toHaveBeenCalled();
    expectClosed();
  });

  it.each(["Box", " Box "])("does nothing with an unchanged name: '%s'", (value) => {
    const onRename = shown();
    fireEvent.click(button());
    type(value);
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(onRename).not.toHaveBeenCalled();
    expectClosed();
  });
});
