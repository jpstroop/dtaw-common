import type { JSX } from "react";
import { act } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { mediaQuery } from "../../../src/testing/mediaQuery";
import { useMediaQuery } from "../../../src/ui/screen/useMediaQuery";

const COARSE = "(pointer: coarse)";
const PORTRAIT = "(orientation: portrait)";

function Shows({ query }: { readonly query: string }): JSX.Element {
  return <p>{useMediaQuery(query) ? "matches" : "doesn’t match"}</p>;
}

describe("useMediaQuery", () => {
  it("follows the query as it starts and stops matching, until unmounted", () => {
    const coarse = mediaQuery(COARSE, false);
    const { unmount } = render(<Shows query={COARSE} />);
    expect(screen.getByText("doesn’t match")).toBeTruthy();
    act(() => {
      coarse.change(true);
    });
    expect(screen.getByText("matches")).toBeTruthy();
    act(() => {
      coarse.change(false);
    });
    expect(screen.getByText("doesn’t match")).toBeTruthy();
    expect(coarse.listeners()).toBe(1);
    unmount();
    expect(coarse.listeners()).toBe(0);
  });

  it("follows the new query when it is given another", () => {
    const coarse = mediaQuery(COARSE, false);
    const portrait = mediaQuery(PORTRAIT, true);
    const { rerender } = render(<Shows query={COARSE} />);
    expect(screen.getByText("doesn’t match")).toBeTruthy();
    rerender(<Shows query={PORTRAIT} />);
    expect(screen.getByText("matches")).toBeTruthy();
    expect([coarse.listeners(), portrait.listeners()]).toEqual([0, 1]);
    act(() => {
      portrait.change(false);
    });
    expect(screen.getByText("doesn’t match")).toBeTruthy();
  });

  it("doesn’t match when rendered on a server", () => {
    mediaQuery(COARSE, true);
    expect(renderToString(<Shows query={COARSE} />)).toBe("<p>doesn’t match</p>");
  });
});
