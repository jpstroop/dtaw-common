import { afterEach } from "vitest";
import { beforeEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { OpenAction } from "../../../src/core/design/openState";
import type { OpenState } from "../../../src/core/design/openState";
import { initialState } from "../../../src/core/design/openState";
import { openReducer } from "../../../src/core/design/openState";
import { SAVE_PAUSE_MS } from "../../../src/core/design/saving";
import { saving } from "../../../src/core/design/saving";
import type { Saving } from "../../../src/core/design/saving";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

interface Saved {
  readonly saving: Saving;
  readonly saved: ReadonlyArray<string>;
  readonly state: () => OpenState;
  readonly dispatch: (action: OpenAction) => void;
}

function setUp(): Saved {
  let state = openReducer(initialState("a", true), { type: "ready" });
  const saved: Array<string> = [];
  const dispatch = (action: OpenAction): void => {
    state = openReducer(state, action);
  };
  return {
    saving: saving({
      state: () => state,
      dispatch,
      save: (text, current) => {
        if (current()) {
          saved.push(text);
          dispatch({ type: "saved", id: "x", name: "Box", text });
        }
        return Promise.resolve(true);
      },
    }),
    saved,
    state: () => state,
    dispatch,
  };
}

describe("saving", () => {
  it("saves a change once changes pause, waiting meanwhile", async () => {
    const { saving: saves, saved, state, dispatch } = setUp();
    dispatch({ type: "changed", text: "b" });
    saves.schedule();
    expect(state().waiting).toBe(true);
    await vi.advanceTimersByTimeAsync(SAVE_PAUSE_MS);
    expect(saved).toEqual(["b"]);
    expect(state()).toMatchObject({ waiting: false, writing: 0 });
  });

  it("saves a change once, however many come before the pause ends", async () => {
    const { saving: saves, saved, dispatch } = setUp();
    for (const text of ["b", "c", "d"]) {
      dispatch({ type: "changed", text });
      saves.schedule();
      await vi.advanceTimersByTimeAsync(SAVE_PAUSE_MS - 1);
    }
    expect(saved).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(saved).toEqual(["d"]);
  });

  it("saves the text there was when the save was asked for", async () => {
    const { saving: saves, saved, dispatch } = setUp();
    dispatch({ type: "changed", text: "b" });
    const writing = saves.write();
    dispatch({ type: "changed", text: "c" });
    await writing;
    expect(saved).toEqual(["b"]);
  });

  it("drops a save still to come for a design no longer open", async () => {
    const { saving: saves, saved, dispatch } = setUp();
    dispatch({ type: "changed", text: "b" });
    const writing = saves.write();
    saves.dropPending();
    await expect(writing).resolves.toBe(true);
    expect(saved).toEqual([]);
  });

  it("flushes by saving with autosave on, and by waiting with it off", async () => {
    const { saving: saves, saved, dispatch } = setUp();
    dispatch({ type: "changed", text: "b" });
    await saves.flush();
    dispatch({ type: "autosave", on: false });
    dispatch({ type: "changed", text: "c" });
    await saves.flush();
    expect(saved).toEqual(["b"]);
  });
});
