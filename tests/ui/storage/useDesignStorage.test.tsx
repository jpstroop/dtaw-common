import { act } from "@testing-library/react";
import { renderHook } from "@testing-library/react";
import type { RenderHookResult } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { useState } from "react";
import type { FileTarget } from "../../../src/core/backup/fileTarget";
import { useDesignStorage } from "../../../src/ui/storage/useDesignStorage";
import { SAVE_PAUSE_MS } from "../../../src/core/design/saving";
import { browserPreferences } from "../../../src/ui/storage/browserStorage";
import { browserStore } from "../../../src/ui/storage/browserStorage";
import { catchDownloads } from "../../support/downloads";
import { memoryStorage } from "../../../src/testing/memoryStorage";
import { APP } from "../../support/testApp";
import type { Thing } from "../../support/testApp";
import { sized } from "../../support/testApp";
import { useTestApp } from "../../support/useTestApp";
import type { TestApp } from "../../support/useTestApp";

async function started(): Promise<RenderHookResult<TestApp, unknown>> {
  const rendered = renderHook(() => useTestApp(), { reactStrictMode: true });
  await waitFor(() => {
    expect(rendered.result.current.storage.ready).toBe(true);
  });
  return rendered;
}

describe("useDesignStorage", () => {
  it("opens the defaults untitled in the browser's storage, in the app's words", async () => {
    const { result } = await started();
    expect(result.current.document).toEqual(APP.defaults);
    expect(result.current.storage).toMatchObject({
      words: APP.words,
      id: undefined,
      name: "Untitled",
      unsaved: false,
      status: "notSaved",
      problem: undefined,
      autosave: false,
      question: undefined,
    });
  });

  it("gives the open design's state and every action, and nothing else", async () => {
    const { result } = await started();
    expect(Object.keys(result.current.storage).sort()).toEqual([
      "autosave",
      "backUp",
      "create",
      "download",
      "guard",
      "id",
      "list",
      "name",
      "open",
      "openFile",
      "problem",
      "question",
      "ready",
      "remove",
      "rename",
      "restore",
      "save",
      "saveAs",
      "setAutosave",
      "status",
      "unsaved",
      "words",
    ]);
  });

  it("follows the app's changes and saves them", async () => {
    const { result } = await started();
    act(() => {
      result.current.setDocument({ size: 2 });
    });
    expect(result.current.storage).toMatchObject({ unsaved: true, status: "notSaved" });
    const leaving = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(leaving);
    expect(leaving.defaultPrevented).toBe(true);
    act(() => {
      void result.current.storage.saveAs("Box");
    });
    await waitFor(() => {
      expect(result.current.storage).toMatchObject({ name: "Box", unsaved: false });
    });
    const saved = await browserStore(localStorage, APP).load(result.current.storage.id ?? "");
    expect(saved.text).toBe(sized(2));
  });

  it("offers every action, asking its questions through the state", async () => {
    const { result } = await started();
    act(() => {
      result.current.setDocument({ size: 2 });
    });
    act(() => {
      void result.current.storage.save();
    });
    await waitFor(() => {
      expect(result.current.storage.question?.kind).toBe("name");
    });
    act(() => {
      const { question } = result.current.storage;
      if (question?.kind === "name") question.answer("Box");
    });
    await waitFor(() => {
      expect(result.current.storage.name).toBe("Box");
    });
    const { storage } = result.current;
    await act(() => storage.create("Lid"));
    await act(() => result.current.storage.rename("Top"));
    await act(() => result.current.storage.open(storage.id ?? ""));
    expect(result.current.document).toEqual({ size: 2 });
    await act(() => result.current.storage.remove(storage.id ?? ""));
    await act(() => result.current.storage.openFile(sized(4), "Four.json"));
    expect(result.current.storage.name).toBe("Four");
    act(() => {
      result.current.storage.setAutosave(true);
    });
    expect(result.current.storage.autosave).toBe(true);
    const listed = await result.current.storage.list();
    expect(listed?.map(({ name }) => name)).toEqual(["Four", "Top"]);
  });

  it("backs up through the file target given, and restores", async () => {
    const save = vi.fn<FileTarget["save"]>(() => Promise.resolve());
    const { result } = renderHook(() => {
      const [document, setDocument] = useState(APP.defaults);
      return useDesignStorage({ app: APP, document, setDocument, target: { save } });
    });
    await waitFor(() => {
      expect(result.current.ready).toBe(true);
    });
    const text = APP.backup.serialize([
      { name: "Box", saved: "2026-01-01T00:00:00.000Z", document: { size: 2 } },
    ]);
    await expect(act(() => result.current.restore(text, "backup.json"))).resolves.toBe(
      "Added 1 design: “Box”.",
    );
    expect(result.current.name).toBe("Box");
    await act(() => result.current.backUp());
    expect(save).toHaveBeenCalledWith({
      name: "test-tool-backup.json",
      contents: text,
      type: "application/json",
    });
  });

  it("keeps designs in the browser and downloads backups when those options are undefined", async () => {
    const downloads = catchDownloads();
    try {
      const { result } = renderHook(() => {
        const [document, setDocument] = useState(APP.defaults);
        return useDesignStorage({
          app: APP,
          document,
          setDocument,
          store: undefined,
          preferences: undefined,
          target: undefined,
        });
      });
      await waitFor(() => {
        expect(result.current.ready).toBe(true);
      });
      await act(() => result.current.saveAs("Box"));
      const listed = await browserStore(localStorage, APP).list();
      expect(listed.map(({ name }) => name)).toEqual(["Box"]);
      expect(browserPreferences(localStorage, APP).openId()).toBe(result.current.id);
      await act(() => result.current.backUp());
      expect(downloads.names).toEqual(["test-tool-backup.json"]);
    } finally {
      downloads.restore();
    }
  });

  it("shows designs through the latest setDocument only, and through none once unmounted", async () => {
    const store = browserStore(memoryStorage(), APP);
    const box = await store.save({ name: "Box", text: sized(3) });
    const first = vi.fn<(document: Thing) => void>();
    const second = vi.fn<(document: Thing) => void>();
    const { result, rerender, unmount } = renderHook(
      ({ setDocument }: { readonly setDocument: (document: Thing) => void }) =>
        useDesignStorage({ app: APP, document: APP.defaults, setDocument, store }),
      { initialProps: { setDocument: first } },
    );
    await waitFor(() => {
      expect(result.current.ready).toBe(true);
    });
    expect(first.mock.calls).toEqual([[APP.defaults]]);
    rerender({ setDocument: second });
    await act(() => result.current.open(box.id));
    expect(first).toHaveBeenCalledOnce();
    expect(second.mock.calls).toEqual([[{ size: 3 }]]);
    const storage = result.current;
    unmount();
    await expect(storage.create("Lid")).resolves.toBe(true);
    expect(second).toHaveBeenCalledOnce();
  });

  it("starts once in strict mode", async () => {
    const storage = memoryStorage();
    const saved = browserStore(storage, APP);
    const preferences = browserPreferences(storage, APP);
    preferences.setOpenId((await saved.save({ name: "Box", text: sized(3) })).id);
    const load = vi.fn(saved.load);
    const store = { ...saved, load };
    const { result } = renderHook(
      () => {
        const [document, setDocument] = useState(APP.defaults);
        return {
          document,
          storage: useDesignStorage({ app: APP, document, setDocument, store, preferences }),
        };
      },
      { reactStrictMode: true },
    );
    await waitFor(() => {
      expect(result.current.storage.name).toBe("Box");
    });
    expect(result.current.document).toEqual({ size: 3 });
    expect(load).toHaveBeenCalledOnce();
  });

  it("reopens the design open on the last visit, from the store given", async () => {
    const storage = memoryStorage();
    const store = browserStore(storage, APP);
    const preferences = browserPreferences(storage, APP);
    const record = await store.save({ name: "Box", text: sized(3) });
    preferences.setOpenId(record.id);
    const { result } = renderHook(() => {
      const [document, setDocument] = useState(APP.defaults);
      return {
        document,
        storage: useDesignStorage({ app: APP, document, setDocument, store, preferences }),
      };
    });
    await waitFor(() => {
      expect(result.current.storage.name).toBe("Box");
    });
    expect(result.current.document).toEqual({ size: 3 });
  });

  it("saves a change waiting when the page is hidden, and stops listening when unmounted", async () => {
    const { result, unmount } = await started();
    act(() => {
      result.current.storage.setAutosave(true);
    });
    await act(() => result.current.storage.saveAs("Box"));
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      act(() => {
        result.current.setDocument({ size: 5 });
      });
      expect(result.current.storage.status).toBe("saving");
      window.dispatchEvent(new Event("pagehide"));
      await act(() => vi.advanceTimersByTimeAsync(SAVE_PAUSE_MS - 1));
      expect(result.current.storage.status).toBe("saved");
    } finally {
      vi.useRealTimers();
    }
    const remove = vi.spyOn(window, "removeEventListener");
    unmount();
    expect(remove).toHaveBeenCalledWith("pagehide", expect.any(Function));
  });
});
