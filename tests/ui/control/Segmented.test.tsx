import type { JSX } from "react";
import { useState } from "react";
import { createEvent } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Segment } from "../../../src/ui/control/Segmented";
import { Segmented } from "../../../src/ui/control/Segmented";

type Size = "small" | "medium" | "large";

interface SizeChoice extends Segment<Size> {
  readonly inches: number;
}

const SMALL: SizeChoice = { value: "small", label: "Small", title: "For a drawer", inches: 6 };
const MEDIUM: SizeChoice = { value: "medium", label: "Medium", inches: 12 };
const LARGE: SizeChoice = { value: "large", label: "Large", inches: 24 };
const SIZES = [SMALL, MEDIUM, LARGE];

function Sizes({
  start,
  onChange,
}: {
  readonly start: Size;
  readonly onChange: (choice: SizeChoice) => void;
}): JSX.Element {
  const [size, setSize] = useState(start);
  return (
    <Segmented
      label="Size"
      choices={SIZES}
      value={size}
      onChange={(choice) => {
        setSize(choice.value);
        onChange(choice);
      }}
    />
  );
}

function radio(name: string): HTMLElement {
  return screen.getByRole("radio", { name });
}

function chosen(): ReadonlyArray<string> {
  return screen.getAllByRole("radio", { checked: true }).map((button) => button.textContent);
}

function tabStops(): ReadonlyArray<string> {
  return screen
    .getAllByRole("radio")
    .filter((button) => button.tabIndex === 0)
    .map((button) => button.textContent);
}

/** Presses a key on the focused button, returning whether the browser's own action is prevented. */
function press(key: string, modifiers: KeyboardEventInit = {}): boolean {
  const target = document.activeElement ?? document.body;
  const event = createEvent.keyDown(target, { key, ...modifiers });
  fireEvent(target, event);
  return event.defaultPrevented;
}

describe("Segmented", () => {
  it("is a radio group of the choices, with their titles, marking the one chosen", () => {
    render(<Sizes start="medium" onChange={vi.fn()} />);
    const group = screen.getByRole("radiogroup", { name: "Size" });
    expect(group.className).toBe("dtaw-segmented");
    const buttons = screen.getAllByRole<HTMLButtonElement>("radio");
    expect(
      buttons.map((button) => [
        button.textContent,
        button.getAttribute("title"),
        button.getAttribute("aria-checked"),
        button.className,
        button.type,
      ]),
    ).toEqual([
      ["Small", "For a drawer", "false", "dtaw-segment", "button"],
      ["Medium", null, "true", "dtaw-segment", "button"],
      ["Large", null, "false", "dtaw-segment", "button"],
    ]);
  });

  it("gives the whole choice pressed, the one already chosen too", () => {
    const onChange = vi.fn<(choice: SizeChoice) => void>();
    render(<Sizes start="medium" onChange={onChange} />);
    fireEvent.click(radio("Large"));
    expect(chosen()).toEqual(["Large"]);
    fireEvent.click(radio("Large"));
    expect(onChange.mock.calls).toEqual([[LARGE], [LARGE]]);
  });

  it("has one tab stop: the chosen button, or the first while none is chosen", () => {
    const sizes: ReadonlyArray<Segment<string>> = SIZES;
    const { rerender } = render(
      <Segmented label="Size" choices={sizes} value="large" onChange={vi.fn()} />,
    );
    expect(tabStops()).toEqual(["Large"]);
    rerender(<Segmented label="Size" choices={sizes} value="" onChange={vi.fn()} />);
    expect(screen.queryAllByRole("radio", { checked: true })).toEqual([]);
    expect(tabStops()).toEqual(["Small"]);
  });

  it.each([
    ["ArrowRight", [MEDIUM, LARGE, SMALL]],
    ["ArrowDown", [MEDIUM, LARGE, SMALL]],
    ["ArrowLeft", [LARGE, MEDIUM, SMALL]],
    ["ArrowUp", [LARGE, MEDIUM, SMALL]],
  ])("moves to and chooses the neighboring choice on %s, wrapping around", (key, path) => {
    const onChange = vi.fn<(choice: SizeChoice) => void>();
    render(<Sizes start="small" onChange={onChange} />);
    radio("Small").focus();
    for (const { label } of path) {
      expect(press(key)).toBe(true);
      expect(document.activeElement).toBe(radio(label));
      expect(chosen()).toEqual([label]);
      expect(tabStops()).toEqual([label]);
    }
    expect(onChange.mock.calls).toEqual(path.map((choice) => [choice]));
  });

  it("leaves other keys, and arrows with a modifier, to the browser", () => {
    const onChange = vi.fn();
    render(<Sizes start="small" onChange={onChange} />);
    radio("Small").focus();
    expect(press("Tab")).toBe(false);
    expect(press("a")).toBe(false);
    expect(press("ArrowLeft", { altKey: true })).toBe(false);
    expect(press("ArrowLeft", { ctrlKey: true })).toBe(false);
    expect(press("ArrowLeft", { metaKey: true })).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(radio("Small"));
  });

  it("goes on from the focused button when the app keeps its value", () => {
    const onChange = vi.fn<(choice: SizeChoice) => void>();
    render(<Segmented label="Size" choices={SIZES} value="small" onChange={onChange} />);
    radio("Small").focus();
    press("ArrowRight");
    press("ArrowRight");
    expect(onChange.mock.calls).toEqual([[MEDIUM], [LARGE]]);
    expect(chosen()).toEqual(["Small"]);
    expect(tabStops()).toEqual(["Small"]);
  });

  it("has nowhere to move with a single choice", () => {
    const onChange = vi.fn();
    render(<Segmented label="Size" choices={[SMALL]} value="small" onChange={onChange} />);
    radio("Small").focus();
    expect(press("ArrowRight")).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
  });
});
