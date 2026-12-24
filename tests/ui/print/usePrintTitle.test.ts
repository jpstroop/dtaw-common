import { renderHook } from "@testing-library/react";
import { beforeEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { usePrintTitle } from "../../../src/ui/print/usePrintTitle";

function startPrinting(): string {
  window.dispatchEvent(new Event("beforeprint"));
  return document.title;
}

function finishPrinting(): string {
  window.dispatchEvent(new Event("afterprint"));
  return document.title;
}

function renderTitle(title: string): {
  readonly retitle: (next: string) => void;
  readonly unmount: () => void;
} {
  const { rerender, unmount } = renderHook(
    (props: { readonly title: string }) => {
      usePrintTitle(props.title);
    },
    { initialProps: { title } },
  );
  return {
    retitle: (next): void => {
      rerender({ title: next });
    },
    unmount,
  };
}

beforeEach(() => {
  document.title = "Designer";
});

describe("usePrintTitle", () => {
  it("titles the page only while it prints, each time", () => {
    renderTitle("Box");
    expect(document.title).toBe("Designer");
    expect([startPrinting(), finishPrinting()]).toEqual(["Box", "Designer"]);
    expect([startPrinting(), finishPrinting()]).toEqual(["Box", "Designer"]);
  });

  it("follows the title as it changes, and stops when unmounted", () => {
    const { retitle, unmount } = renderTitle("Box");
    retitle("Chest");
    expect([startPrinting(), finishPrinting()]).toEqual(["Chest", "Designer"]);
    unmount();
    expect([startPrinting(), finishPrinting()]).toEqual(["Designer", "Designer"]);
  });

  it("puts back the title the page had when printing started", () => {
    renderTitle("Box");
    document.title = "Designer: Help";
    expect([startPrinting(), finishPrinting()]).toEqual(["Box", "Designer: Help"]);
  });

  it("puts the page’s title back when printing starts twice before it finishes", () => {
    renderTitle("Box");
    startPrinting();
    expect([startPrinting(), finishPrinting()]).toEqual(["Box", "Designer"]);
  });

  it("puts the page’s title back when the title changes or goes during printing", () => {
    const { retitle, unmount } = renderTitle("Box");
    startPrinting();
    retitle("Chest");
    expect(finishPrinting()).toBe("Designer");
    startPrinting();
    unmount();
    expect(finishPrinting()).toBe("Designer");
  });
});
