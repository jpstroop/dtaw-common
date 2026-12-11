import { act } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { afterEach } from "vitest";
import { beforeEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { MESSAGE_MS } from "../../../src/ui/status/MessageBar";
import { MessageBar } from "../../../src/ui/status/MessageBar";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

function wait(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

describe("MessageBar", () => {
  it("clears a message that isn't an error after a while, and has no Dismiss", () => {
    const onDismiss = vi.fn<() => void>();
    render(<MessageBar message={{ text: "Saved.", error: false }} onDismiss={onDismiss} />);
    const status = screen.getByRole("status");
    expect([status.textContent, status.className]).toEqual([
      "Saved.",
      "dtaw-message dtaw-level-ok",
    ]);
    expect(screen.queryByRole("button")).toBeNull();
    wait(MESSAGE_MS - 1);
    expect(onDismiss).not.toHaveBeenCalled();
    wait(1);
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("keeps an error until Dismiss", () => {
    const onDismiss = vi.fn<() => void>();
    render(
      <MessageBar message={{ text: "Storage is full.", error: true }} onDismiss={onDismiss} />,
    );
    expect(screen.getByRole("status").className).toBe("dtaw-message dtaw-level-err");
    wait(MESSAGE_MS * 10);
    expect(onDismiss).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("starts the wait again for a new message, and stops it when the bar goes", () => {
    const onDismiss = vi.fn<() => void>();
    const { rerender, unmount } = render(
      <MessageBar message={{ text: "Saved.", error: false }} onDismiss={onDismiss} />,
    );
    wait(MESSAGE_MS - 1);
    rerender(<MessageBar message={{ text: "Opened.", error: false }} onDismiss={onDismiss} />);
    wait(MESSAGE_MS - 1);
    expect(onDismiss).not.toHaveBeenCalled();
    unmount();
    wait(MESSAGE_MS);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("keeps the wait going when only onDismiss changes, and calls the latest one", () => {
    const message = { text: "Saved.", error: false };
    const first = vi.fn<() => void>();
    const latest = vi.fn<() => void>();
    const { rerender } = render(<MessageBar message={message} onDismiss={first} />);
    wait(MESSAGE_MS - 1);
    rerender(<MessageBar message={message} onDismiss={latest} />);
    wait(1);
    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledOnce();
  });

  it("shows an empty status with no message", () => {
    const onDismiss = vi.fn<() => void>();
    render(<MessageBar message={undefined} onDismiss={onDismiss} />);
    expect(screen.getByRole("status").textContent).toBe("");
    wait(MESSAGE_MS);
    expect(onDismiss).not.toHaveBeenCalled();
  });
});
