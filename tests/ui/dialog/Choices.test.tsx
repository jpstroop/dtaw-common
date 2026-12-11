import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { Choices } from "../../../src/ui/dialog/Choices";

describe("Choices", () => {
  it("gives each choice a button, in order, giving the value of the one clicked", () => {
    const onChoose = vi.fn<(value: number) => void>();
    render(
      <Choices
        choices={[
          { label: "Yes", value: 1 },
          { label: "No", value: 2 },
        ]}
        onChoose={onChoose}
      />,
    );
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Yes",
      "No",
    ]);
    expect(screen.getByRole("button", { name: "Yes" }).parentElement?.className).toBe(
      "dtaw-dialog-buttons",
    );
    fireEvent.click(screen.getByRole("button", { name: "No" }));
    expect(onChoose.mock.calls).toEqual([[2]]);
  });
});
