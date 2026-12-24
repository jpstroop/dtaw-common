import type { JSX } from "react";
import { useEffect } from "react";
import { render } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { onTestFinished } from "vitest";
import { vi } from "vitest";
import { pageStorage } from "../../src/testing/setUpDom";

function SavesOnLeaving(): JSX.Element {
  useEffect(
    () => (): void => {
      setTimeout(() => {
        window.localStorage.setItem("late", "saved");
      }, 0);
    },
    [],
  );
  return <p>Leaving saves</p>;
}

describe("setUpDom", () => {
  it("keeps local storage in pageStorage, apart from session storage", () => {
    window.localStorage.setItem("a", "1");
    expect(globalThis.localStorage).toBe(pageStorage);
    expect(globalThis.sessionStorage.getItem("a")).toBeNull();
    window.sessionStorage.setItem("b", "2");
    expect([...pageStorage.items]).toEqual([["a", "1"]]);
  });

  it("opens and closes modal dialogs", () => {
    const dialog = document.createElement("dialog");
    dialog.showModal();
    expect(dialog.open).toBe(true);
    dialog.close();
    expect(dialog.open).toBe(false);
  });

  it("matches no media query, takes listeners, and lets pointers be captured and released", () => {
    const list = window.matchMedia("(pointer: coarse)");
    list.addEventListener("change", () => undefined);
    expect([list.media, list.matches]).toEqual(["(pointer: coarse)", false]);
    expect(() => {
      document.body.setPointerCapture(1);
      document.body.releasePointerCapture(1);
    }).not.toThrow();
  });

  it("clears the page after a test, once saves left waiting finish", () => {
    const save = vi.spyOn(pageStorage, "setItem");
    render(<SavesOnLeaving />);
    window.sessionStorage.setItem("b", "2");
    document.documentElement.setAttribute("data-theme", "light");
    onTestFinished(() => {
      expect(save).toHaveBeenCalledExactlyOnceWith("late", "saved");
      save.mockRestore();
      expect(document.body.childElementCount).toBe(0);
      expect([window.localStorage.length, window.sessionStorage.length]).toEqual([0, 0]);
      expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
    });
  });

  it("clears storage that a test left refusing", () => {
    window.localStorage.setItem("a", "1");
    pageStorage.refuse("SecurityError");
    onTestFinished(() => {
      expect(window.localStorage.length).toBe(0);
    });
  });

  it("clears the page after a test that left the timers faked", () => {
    vi.useFakeTimers();
    window.localStorage.setItem("a", "1");
    onTestFinished(() => {
      vi.useRealTimers();
      expect(window.localStorage.length).toBe(0);
    });
  });
});
