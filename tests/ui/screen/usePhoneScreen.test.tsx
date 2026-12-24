import type { JSX } from "react";
import { act } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { NARROW_PHONE_SCREEN } from "../../../src/ui/screen/usePhoneScreen";
import { PHONE_SCREEN } from "../../../src/ui/screen/usePhoneScreen";
import { usePhoneScreen } from "../../../src/ui/screen/usePhoneScreen";
import { screenSize } from "../../support/screenSize";

function Shows(): JSX.Element {
  return <p>{usePhoneScreen() ? "phone" : "wide"}</p>;
}

describe("usePhoneScreen", () => {
  it("matches screens up to 600 px wide", () => {
    expect(PHONE_SCREEN).toBe("(max-width: 600px)");
  });

  it("counts a phone as narrow under 360 px wide", () => {
    expect(NARROW_PHONE_SCREEN).toBe("(max-width: 359px)");
  });

  it("follows the screen as it narrows to a phone's and widens again", () => {
    render(<Shows />);
    expect(screen.getByText("wide")).toBeTruthy();
    act(() => {
      screenSize.setPhone(true);
    });
    expect(screen.getByText("phone")).toBeTruthy();
    act(() => {
      screenSize.setPhone(false);
    });
    expect(screen.getByText("wide")).toBeTruthy();
  });

  it("starts as a phone on a phone's screen, and stops following it when unmounted", () => {
    screenSize.setPhone(true);
    const { unmount } = render(<Shows />);
    expect(screen.getByText("phone")).toBeTruthy();
    expect(screenSize.listening(PHONE_SCREEN)).toBe(1);
    unmount();
    expect(screenSize.listening(PHONE_SCREEN)).toBe(0);
  });

  it("is wide when rendered on a server", () => {
    screenSize.setPhone(true);
    expect(renderToString(<Shows />)).toBe("<p>wide</p>");
  });
});
