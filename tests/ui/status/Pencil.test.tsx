import { render } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { Pencil } from "../../../src/ui/status/Pencil";

describe("Pencil", () => {
  it("is a 14 px icon hidden from assistive technology", () => {
    const { container } = render(<Pencil />);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("class")).toBe("dtaw-icon");
    expect(svg?.getAttribute("width")).toBe("14");
    expect(svg?.getAttribute("height")).toBe("14");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 16 16");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
  });

  it("is drawn in the text's color", () => {
    const { container } = render(<Pencil />);
    const path = container.querySelector("path");
    expect(path?.getAttribute("d")).toBe("M11.5 1.5l3 3L5 14H2v-3z M9.5 3.5l3 3");
    expect(path?.getAttribute("fill")).toBe("none");
    expect(path?.getAttribute("stroke")).toBe("currentColor");
    expect(path?.getAttribute("stroke-width")).toBe("1.5");
    expect(path?.getAttribute("stroke-linejoin")).toBe("round");
  });
});
