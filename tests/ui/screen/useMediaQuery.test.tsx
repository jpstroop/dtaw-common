import type { JSX } from "react";
import { act } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { useMediaQuery } from "../../../src/ui/screen/useMediaQuery";
import { screenSize } from "../../support/screenSize";

const COARSE = "(pointer: coarse)";
const PORTRAIT = "(orientation: portrait)";

function Shows({ query }: { readonly query: string }): JSX.Element {
  return <p>{useMediaQuery(query) ? "matches" : "doesn’t match"}</p>;
}

describe("useMediaQuery", () => {
  it("follows the query as it starts and stops matching, until unmounted", () => {
    const { unmount } = render(<Shows query={COARSE} />);
    expect(screen.getByText("doesn’t match")).toBeTruthy();
    act(() => {
      screenSize.setMatching(COARSE, true);
    });
    expect(screen.getByText("matches")).toBeTruthy();
    act(() => {
      screenSize.setMatching(COARSE, false);
    });
    expect(screen.getByText("doesn’t match")).toBeTruthy();
    expect(screenSize.listening(COARSE)).toBe(1);
    unmount();
    expect(screenSize.listening(COARSE)).toBe(0);
  });

  it("follows the new query when it is given another", () => {
    screenSize.setMatching(PORTRAIT, true);
    const { rerender } = render(<Shows query={COARSE} />);
    expect(screen.getByText("doesn’t match")).toBeTruthy();
    rerender(<Shows query={PORTRAIT} />);
    expect(screen.getByText("matches")).toBeTruthy();
    expect([screenSize.listening(COARSE), screenSize.listening(PORTRAIT)]).toEqual([0, 1]);
    act(() => {
      screenSize.setMatching(PORTRAIT, false);
    });
    expect(screen.getByText("doesn’t match")).toBeTruthy();
  });

  it("doesn’t match when rendered on a server", () => {
    screenSize.setMatching(COARSE, true);
    expect(renderToString(<Shows query={COARSE} />)).toBe("<p>doesn’t match</p>");
  });
});
