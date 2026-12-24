import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { JSX } from "react";
import { choose } from "../../../src/testing/dialogs";
import { named } from "../../../src/testing/dialogs";
import { savedNames } from "../../../src/testing/savedNames";
import { browserStore } from "../../../src/ui/storage/browserStorage";
import type { Asking } from "../../../src/ui/toolbar/AskingDialog";
import { AskingDialog } from "../../../src/ui/toolbar/AskingDialog";
import { pageStorage } from "../../../src/testing/setUpDom";
import { APP } from "../../support/testApp";
import { sized } from "../../support/testApp";
import { useTestApp } from "../../support/useTestApp";

function Asked({
  asking,
  idle,
}: {
  readonly asking: Asking;
  readonly idle: () => void;
}): JSX.Element {
  const { storage } = useTestApp();
  return (
    <>
      <h1>{storage.name}</h1>
      {storage.ready && <AskingDialog asking={asking} storage={storage} idle={idle} />}
    </>
  );
}

describe("AskingDialog", () => {
  it("shows nothing while idle", () => {
    render(<Asked asking={{ kind: "idle" }} idle={vi.fn<() => void>()} />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("names a new design, closing first", async () => {
    const idle = vi.fn<() => void>();
    render(<Asked asking={{ kind: "naming", purpose: "new" }} idle={idle} />);
    await named("New design", "Box", "Create");
    expect(idle).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Box");
    });
  });

  it("opens the Open dialog", async () => {
    render(<Asked asking={{ kind: "opening" }} idle={vi.fn<() => void>()} />);
    expect(await screen.findByRole("dialog", { name: "Open design" })).toBeTruthy();
  });

  it("deletes a design, closing first", async () => {
    const store = browserStore(pageStorage, APP);
    const { id } = await store.save({ name: "Box", text: sized(2) });
    const idle = vi.fn<() => void>();
    render(<Asked asking={{ kind: "deleting", id, name: "Box" }} idle={idle} />);
    await choose("Delete design", "Delete");
    expect(idle).toHaveBeenCalledOnce();
    await waitFor(async () => {
      expect(await savedNames(store)).toEqual([]);
    });
  });
});
