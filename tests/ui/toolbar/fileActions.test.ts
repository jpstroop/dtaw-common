import { renderHook } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Asking } from "../../../src/ui/toolbar/AskingDialog";
import { fileActions } from "../../../src/ui/toolbar/fileActions";
import { useTestApp } from "../../support/useTestApp";

async function ready(): Promise<ReturnType<typeof useTestApp>["storage"]> {
  const { result } = renderHook(() => useTestApp());
  await waitFor(() => {
    expect(result.current.storage.ready).toBe(true);
  });
  return result.current.storage;
}

describe("fileActions", () => {
  it("names each action, in order, graying out those with nothing to do", async () => {
    const { create, open, save, saveAs, rename, remove } = fileActions(
      await ready(),
      undefined,
      vi.fn<(asking: Asking) => void>(),
    );
    expect(
      [create, open, save, saveAs, rename, remove].map(({ label, title, onClick }) => [
        label,
        title,
        onClick !== undefined,
      ]),
    ).toEqual([
      ["New", "Start a new design", true],
      ["Open", "Open a saved design or a file", true],
      ["Save", "Save this design", false],
      ["Save as", "Save a copy of this design under a new name", true],
      ["Rename", "Rename this design", false],
      ["Delete", "Delete this design", false],
    ]);
  });

  it("asks with the Open dialog and for a name", async () => {
    const ask = vi.fn<(asking: Asking) => void>();
    const { open, saveAs } = fileActions(await ready(), undefined, ask);
    open.onClick?.();
    saveAs.onClick?.();
    expect(ask.mock.calls).toEqual([
      [{ kind: "opening" }],
      [{ kind: "naming", purpose: "saveAs" }],
    ]);
  });

  it("starts a new design the app's own way when it has one", async () => {
    const ask = vi.fn<(asking: Asking) => void>();
    const onNew = vi.fn<() => void>();
    fileActions(await ready(), onNew, ask).create.onClick?.();
    await waitFor(() => {
      expect(onNew).toHaveBeenCalledOnce();
    });
    expect(ask).not.toHaveBeenCalled();
  });
});
