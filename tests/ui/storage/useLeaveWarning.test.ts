import { renderHook } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { useLeaveWarning } from "../../../src/ui/storage/useLeaveWarning";

function leave(): boolean {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

describe("useLeaveWarning", () => {
  it("warns before leaving only while there are unsaved changes", () => {
    const { rerender, unmount } = renderHook(
      ({ unsaved }) => {
        useLeaveWarning(unsaved);
      },
      { initialProps: { unsaved: false } },
    );
    expect(leave()).toBe(false);
    rerender({ unsaved: true });
    expect(leave()).toBe(true);
    rerender({ unsaved: false });
    expect(leave()).toBe(false);
    rerender({ unsaved: true });
    unmount();
    expect(leave()).toBe(false);
  });
});
