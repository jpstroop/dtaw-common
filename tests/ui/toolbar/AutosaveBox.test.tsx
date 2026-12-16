import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { AutosaveBox } from "../../../src/ui/toolbar/AutosaveBox";

describe("AutosaveBox", () => {
  it("shows whether autosave is on, and turns it on and off", () => {
    const setAutosave = vi.fn<(on: boolean) => void>();
    const { rerender } = render(<AutosaveBox storage={{ autosave: false, setAutosave }} />);
    const box = screen.getByRole<HTMLInputElement>("checkbox", { name: "Autosave" });
    expect([box.checked, box.parentElement?.className]).toEqual([
      false,
      "dtaw-check dtaw-autosave",
    ]);
    fireEvent.click(box);
    rerender(<AutosaveBox storage={{ autosave: true, setAutosave }} />);
    expect(box.checked).toBe(true);
    fireEvent.click(box);
    expect(setAutosave.mock.calls).toEqual([[true], [false]]);
  });
});
