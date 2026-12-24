import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { messageLine } from "../../src/testing/messageLine";
import { MessageBar } from "../../src/ui/status/MessageBar";

describe("messageLine", () => {
  it("finds the message bar's text", () => {
    render(
      <MessageBar
        message={{ text: "Storage is full.", error: true }}
        onDismiss={() => undefined}
      />,
    );
    expect(messageLine()).toBe(screen.getByRole("status"));
    expect(messageLine().textContent).toBe("Storage is full.");
  });

  it("throws when the page has no message bar", () => {
    expect(() => messageLine()).toThrow(/no message bar/);
  });
});
