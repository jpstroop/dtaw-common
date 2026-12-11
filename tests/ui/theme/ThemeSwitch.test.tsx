import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { ThemeSwitch } from "../../../src/ui/theme/ThemeSwitch";
import { pageStorage } from "../../support/pageStorage";
import { systemPrefersLight } from "../../support/systemTheme";

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute("data-theme");
});

describe("ThemeSwitch", () => {
  it("offers the other theme, and switches to it and back, saving each choice", () => {
    systemPrefersLight(false);
    render(<ThemeSwitch />);
    const toLight = screen.getByRole("button", { name: "Light mode" });
    expect([toLight.title, toLight.className]).toEqual([
      "Light mode",
      "dtaw-button dtaw-icon-button dtaw-theme-switch",
    ]);
    expect(toLight.querySelector("circle")).not.toBeNull();
    fireEvent.click(toLight);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(pageStorage.items.get("dtaw-theme")).toBe("light");
    const toDark = screen.getByRole("button", { name: "Dark mode" });
    expect(toDark.querySelector("circle")).toBeNull();
    fireEvent.click(toDark);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(pageStorage.items.get("dtaw-theme")).toBe("dark");
    expect(screen.getByRole("button", { name: "Light mode" })).toBe(toLight);
  });

  it("starts from the system's light theme", () => {
    systemPrefersLight(true);
    render(<ThemeSwitch />);
    expect(screen.getByRole("button", { name: "Dark mode" })).not.toBeNull();
  });

  it("reads the saved choice while it renders, so its first markup already offers the other theme", () => {
    systemPrefersLight(false);
    pageStorage.items.set("dtaw-theme", "light");
    expect(renderToString(<ThemeSwitch />)).toContain('aria-label="Dark mode"');
  });

  it("can't render without the browser's storage, as on a server", () => {
    vi.stubGlobal("localStorage", undefined);
    expect(() => renderToString(<ThemeSwitch />)).toThrow(/getItem/);
  });
});
