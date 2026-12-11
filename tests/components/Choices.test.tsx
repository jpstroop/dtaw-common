import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { Choices } from "../../src/components/Choices";

describe("Choices", () => {
  it("gives each choice a button, in order", () => {
    const yes = vi.fn<() => void>();
    const no = vi.fn<() => void>();
    render(
      <Choices
        choices={[
          { label: "Yes", choose: yes },
          { label: "No", choose: no },
        ]}
      />,
    );
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Yes",
      "No",
    ]);
    fireEvent.click(screen.getByRole("button", { name: "No" }));
    expect(no).toHaveBeenCalledOnce();
    expect(yes).not.toHaveBeenCalled();
  });
});
