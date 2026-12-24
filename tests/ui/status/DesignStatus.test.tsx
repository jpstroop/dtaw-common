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
import { RenameField } from "../../../src/ui/status/RenameField";
import { WORDS } from "../../support/testApp";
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
    expect(screen.getByText("Untitled").className).toBe("dtaw-open-name");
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

  it("keeps room for the widest status and mark, hidden from assistive technology", () => {
    const { container } = render(
      <DesignStatus storage={{ name: "Box", unsaved: false, status: "saved" }} />,
    );
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("Saved");
    expect(container.querySelectorAll(".dtaw-status")).toHaveLength(1);
    expect(screen.queryByRole("img", { name: "Unsaved changes" })).toBeNull();
    const line = status.parentElement;
    expect(line?.className).toBe("dtaw-save-line");
    const slot = line?.parentElement;
    expect(slot?.className).toBe("dtaw-save-status");
    expect(slot?.previousElementSibling?.textContent).toBe("Box");
    const sizers = Array.from(slot?.children ?? []).slice(1);
    expect(sizers.map((sizer) => sizer.className)).toEqual(
      Array.from({ length: 3 }, () => "dtaw-save-line dtaw-save-sizer"),
    );
    expect(sizers.map((sizer) => sizer.getAttribute("aria-hidden"))).toEqual([
      "true",
      "true",
      "true",
    ]);
    expect(sizers.map((sizer) => sizer.textContent)).toEqual(["•Saved", "•Saving…", "•Not saved"]);
    for (const sizer of sizers) {
      expect(sizer.firstElementChild?.className).toBe("dtaw-unsaved-mark");
      expect(sizer.firstElementChild?.getAttribute("role")).toBeNull();
    }
  });

  it("shows the unsaved mark on the status's line, so the two wrap together", () => {
    render(<DesignStatus storage={{ name: "Box", unsaved: true, status: "notSaved" }} />);
    const mark = screen.getByRole("img", { name: "Unsaved changes" });
    expect(mark.parentElement?.className).toBe("dtaw-save-line");
    expect(mark.parentElement).toBe(screen.getByRole("status").parentElement);
    expect(mark.nextElementSibling).toBe(screen.getByRole("status"));
  });

  it("keeps no room for a status it leaves out", () => {
    const { container } = render(
      <DesignStatus storage={{ name: "Box", unsaved: true, status: "saved" }} showStatus={false} />,
    );
    expect(container.querySelector(".dtaw-save-status")).toBeNull();
    expect(container.querySelector("[aria-hidden]")).toBeNull();
    const mark = screen.getByRole("img", { name: "Unsaved changes" });
    expect(mark.parentElement?.className).toBe("dtaw-open-design");
  });

  it("keeps the name's room beside what the app gives, without repeating its text", () => {
    render(
      <DesignStatus
        storage={{ name: "Box", unsaved: false, status: "saved" }}
        name={<input type="text" aria-label="Design name" />}
      />,
    );
    const place = screen.getByRole("textbox", { name: "Design name" }).parentElement;
    expect(place?.className).toBe("dtaw-name-place");
    expect(place?.parentElement?.className).toBe("dtaw-open-design");
    const sizer = place?.lastElementChild;
    expect(sizer?.className).toBe("dtaw-open-name dtaw-name-sizer");
    expect(sizer?.getAttribute("data-name")).toBe("Box");
    expect(sizer?.getAttribute("aria-hidden")).toBe("true");
    expect(screen.queryByText("Box")).toBeNull();
  });

  it("keeps room for the same pencil as the rename field's button", () => {
    const { container } = render(
      <DesignStatus
        storage={{ name: "Box", unsaved: false, status: "saved" }}
        name={<RenameField name="Box" words={WORDS} onRename={() => undefined} />}
      />,
    );
    const button = screen.getByRole("button", { name: "Rename Box" });
    const sizer = container.querySelector(".dtaw-name-sizer");
    expect(sizer?.childNodes).toHaveLength(1);
    expect(sizer?.firstElementChild?.outerHTML).toBe(button.lastElementChild?.outerHTML);
    fireEvent.click(button);
    const field = screen.getByRole("textbox", { name: "Design name" });
    expect(field.nextElementSibling).toBe(sizer);
  });

  it("puts what the app gives straight in the row when it leaves out the status", () => {
    const { container } = render(
      <DesignStatus
        storage={{ name: "Box", unsaved: false, status: "saved" }}
        name={<input type="text" aria-label="Design name" />}
        showStatus={false}
      />,
    );
    const field = screen.getByRole("textbox", { name: "Design name" });
    expect(field.parentElement?.className).toBe("dtaw-open-design");
    expect(container.querySelector(".dtaw-name-sizer")).toBeNull();
  });

  it("shows what the app gives in place of the name", () => {
    render(<Status name={<button type="button">Rename me</button>} />);
    expect(screen.getByRole("button", { name: "Rename me" })).toBeTruthy();
    expect(screen.queryByText("Untitled")).toBeNull();
  });
});
