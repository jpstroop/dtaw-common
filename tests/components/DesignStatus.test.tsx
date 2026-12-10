import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { JSX } from "react";
import type { ReactNode } from "react";
import { DesignStatus } from "../../src/components/DesignStatus";
import { useTestApp } from "../support/useTestApp";

function Status({ name }: { readonly name?: ReactNode }): JSX.Element {
  const { document, setDocument, storage } = useTestApp();
  return (
    <>
      {name === undefined ? (
        <DesignStatus storage={storage} />
      ) : (
        <DesignStatus storage={storage} name={name} />
      )}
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
      expect(document.querySelector(".dtaw-open-name")?.textContent).toBe("Untitled");
    });
    expect(screen.getByRole("status").textContent).toBe("Not saved");
    expect(screen.queryByRole("img", { name: "Unsaved changes" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Grow" }));
    expect(screen.getByRole("img", { name: "Unsaved changes" }).textContent).toBe("•");
  });

  it("shows what the app gives in place of the name", () => {
    render(<Status name={<button type="button">Rename me</button>} />);
    expect(screen.getByRole("button", { name: "Rename me" })).toBeTruthy();
    expect(document.querySelector(".dtaw-open-name")).toBeNull();
  });
});
