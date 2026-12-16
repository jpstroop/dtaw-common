import { runInThisContext } from "node:vm";
import { act } from "@testing-library/react";
import { renderHook } from "@testing-library/react";
import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { THEME_SCRIPT } from "../../../src/ui/theme/theme";
import type { Theme } from "../../../src/ui/theme/theme";
import { useTheme } from "../../../src/ui/theme/theme";
import { pageStorage } from "../../support/pageStorage";
import { systemPrefersLight } from "../../support/systemTheme";
import { unreachableStorage } from "../../support/systemTheme";

const KEY = "dtaw-theme";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute("data-theme");
});

function scriptTheme(): string | undefined {
  runInThisContext(THEME_SCRIPT);
  return document.documentElement.getAttribute("data-theme") ?? undefined;
}

function hookTheme(): Theme {
  document.documentElement.removeAttribute("data-theme");
  const { result, unmount } = renderHook(() => useTheme());
  const [theme] = result.current;
  expect(document.documentElement.getAttribute("data-theme")).toBe(theme);
  unmount();
  return theme;
}

describe.each([
  ["the head script", scriptTheme],
  ["useTheme", hookTheme],
])("the theme %s chooses", (_name, chosen) => {
  it("is the saved one, whatever the system prefers", () => {
    pageStorage.items.set(KEY, "light");
    systemPrefersLight(false);
    expect(chosen()).toBe("light");
    pageStorage.items.set(KEY, "dark");
    systemPrefersLight(true);
    expect(chosen()).toBe("dark");
  });

  it("is the system's with none saved or an unknown one saved, and dark without a preference", () => {
    systemPrefersLight(true);
    expect(chosen()).toBe("light");
    systemPrefersLight(false);
    expect(chosen()).toBe("dark");
    pageStorage.items.set(KEY, "sepia");
    systemPrefersLight(true);
    expect(chosen()).toBe("light");
  });

  it("is the system's when storage refuses or can't be reached", () => {
    pageStorage.items.set(KEY, "dark");
    pageStorage.refuse("SecurityError");
    systemPrefersLight(true);
    expect(chosen()).toBe("light");
    unreachableStorage(new DOMException("blocked", "SecurityError"));
    expect(chosen()).toBe("light");
  });

  it("lets any other error through, as a bug", () => {
    systemPrefersLight(false);
    unreachableStorage(new TypeError("broken"));
    expect(() => chosen()).toThrow(/broken/);
  });
});

describe("useTheme", () => {
  it("shows and saves a new choice for the whole site", () => {
    systemPrefersLight(false);
    const { result } = renderHook(() => useTheme());
    act(() => {
      result.current[1]("light");
    });
    expect(result.current[0]).toBe("light");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(pageStorage.items.get(KEY)).toBe("light");
  });

  it("still shows a new choice when storage refuses to save it", () => {
    systemPrefersLight(false);
    pageStorage.refuse("QuotaExceededError", "writes");
    const { result } = renderHook(() => useTheme());
    act(() => {
      result.current[1]("light");
    });
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(pageStorage.items.has(KEY)).toBe(false);
  });

  it("starts from the theme the page shows, so one storage refused stays as it shows again", () => {
    systemPrefersLight(false);
    pageStorage.refuse("QuotaExceededError", "writes");
    const first = renderHook(() => useTheme());
    act(() => {
      first.result.current[1]("light");
    });
    first.unmount();
    const again = renderHook(() => useTheme());
    expect(again.result.current[0]).toBe("light");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });

  it("ignores a theme on the page that it doesn't know", () => {
    systemPrefersLight(true);
    document.documentElement.setAttribute("data-theme", "sepia");
    expect(renderHook(() => useTheme()).result.current[0]).toBe("light");
  });

  it("lets any other error from saving through, as a bug", () => {
    systemPrefersLight(false);
    vi.spyOn(pageStorage, "setItem").mockImplementation(() => {
      throw new TypeError("broken");
    });
    const { result } = renderHook(() => useTheme());
    expect(() => {
      result.current[1]("light");
    }).toThrow(/broken/);
  });
});
