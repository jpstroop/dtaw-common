import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { JSX } from "react";
import type { ReactNode } from "react";
import { DesignStatus } from "../../../src/ui/status/DesignStatus";
import { useTestApp } from "../../support/useTestApp";

function Status({ name }: { readonly name?: ReactNode | undefined }): JSX.Element {
  const { document, setDocument, storage } = useTestApp();
  return (
    <>
      <DesignStatus storage={storage} name={name} />
      <button
        type="button"
        onClick={() => {
          setDocument({ size: document.size + 1 });
        }}
      >
        Grow
      </button>
    </>
  );
}

describe("DesignStatus", () => {
  it("shows the open design's name, a mark for unsaved changes and whether it is saved", async () => {
    render(<Status />);
    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toBe("Not saved");
    });
    const text = screen.getByText("Untitled");
    expect([text.className, text.parentElement?.className]).toEqual([
      "dtaw-open-name-text",
      "dtaw-open-name",
    ]);
    expect(screen.queryByRole("img", { name: "Unsaved changes" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Grow" }));
    expect(screen.getByRole("img", { name: "Unsaved changes" }).textContent).toBe("•");
  });

  it("needs only the open design's name, unsaved changes and status", () => {
    render(<DesignStatus storage={{ name: "Box", unsaved: true, status: "saving" }} />);
    expect(screen.getByText("Box")).toBeTruthy();
    expect(screen.getByRole("img", { name: "Unsaved changes" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("Saving…");
  });

  it("leaves out whether it is saved when asked", () => {
    render(
      <DesignStatus storage={{ name: "Box", unsaved: true, status: "saved" }} showStatus={false} />,
    );
    expect(screen.getByText("Box")).toBeTruthy();
    expect(screen.getByRole("img", { name: "Unsaved changes" })).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByText("Saved")).toBeNull();
  });

  it("shows what the app gives in place of the name", () => {
    render(<Status name={<button type="button">Rename me</button>} />);
    expect(screen.getByRole("button", { name: "Rename me" })).toBeTruthy();
    expect(screen.queryByText("Untitled")).toBeNull();
  });
});
