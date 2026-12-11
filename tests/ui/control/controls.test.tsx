import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { Button } from "../../../src/ui/control/controls";
import { Problem } from "../../../src/ui/control/controls";

describe("Button", () => {
  it("does what it is given, with its title and name", () => {
    const onClick = vi.fn<() => void>();
    render(<Button label="Open" title="Open it" ariaLabel="Open “Box”" onClick={onClick} />);
    const button = screen.getByRole<HTMLButtonElement>("button", { name: "Open “Box”" });
    expect([button.textContent, button.title, button.className, button.type]).toEqual([
      "Open",
      "Open it",
      "dtaw-button",
      "button",
    ]);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("is grayed out with nothing to do", () => {
    render(<Button label="Save" onClick={undefined} />);
    const button = screen.getByRole<HTMLButtonElement>("button", { name: "Save" });
    expect(button.disabled).toBe(true);
    expect(button.hasAttribute("title")).toBe(false);
  });
});

describe("Problem", () => {
  it("announces the problem, or shows nothing", () => {
    const { rerender } = render(<Problem problem={undefined} />);
    expect(screen.queryByRole("alert")).toBeNull();
    rerender(<Problem problem="Storage is full." />);
    const alert = screen.getByRole("alert");
    expect([alert.textContent, alert.className]).toEqual(["Storage is full.", "dtaw-problem"]);
  });
});
