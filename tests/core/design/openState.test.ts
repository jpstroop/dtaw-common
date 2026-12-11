import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { designView } from "../../../src/core/design/openState";
import { initialState } from "../../../src/core/design/openState";
import { openReducer } from "../../../src/core/design/openState";
import { saveStatus } from "../../../src/core/design/openState";
import { UNTITLED } from "../../../src/core/design/openState";
import { unsaved } from "../../../src/core/design/openState";
import type { Question } from "../../../src/core/design/question";

const START = initialState("a", false);

describe("openState", () => {
  it("starts untitled, unchanged, not saved and not ready", () => {
    expect(START).toMatchObject({ ready: false, id: undefined, name: UNTITLED, saved: "a" });
    expect(unsaved(START)).toBe(false);
    expect(saveStatus(START)).toBe("notSaved");
  });

  it("opens a design, replacing what was there", () => {
    const changed = openReducer({ ...START, waiting: true }, { type: "changed", text: "b" });
    const opened = openReducer(changed, { type: "opened", id: "x", name: "Box", text: "c" });
    expect(opened).toMatchObject({ id: "x", name: "Box", saved: "c", current: "c" });
    expect(opened.waiting).toBe(false);
    expect(openReducer(START, { type: "ready" }).ready).toBe(true);
  });

  it("is unsaved after a change until it is saved", () => {
    const changed = openReducer({ ...START, problem: "full" }, { type: "changed", text: "b" });
    expect(unsaved(changed)).toBe(true);
    expect(saveStatus(changed)).toBe("notSaved");
    const saved = openReducer(changed, { type: "saved", id: "x", name: "Box", text: "b" });
    expect(saved).toMatchObject({ id: "x", name: "Box", problem: undefined });
    expect(unsaved(saved)).toBe(false);
    expect(saveStatus(saved)).toBe("saved");
  });

  it("is saving while autosave waits or a save is under way", () => {
    const waiting = openReducer(START, { type: "waiting", waiting: true });
    expect(saveStatus(waiting)).toBe("saving");
    const writing = openReducer(START, { type: "writing", by: 1 });
    expect(saveStatus(writing)).toBe("saving");
    expect(openReducer(writing, { type: "writing", by: -1 }).writing).toBe(0);
  });

  it("notes a rename, autosave, a problem and a question", () => {
    expect(openReducer(START, { type: "renamed", name: "Lid" }).name).toBe("Lid");
    expect(openReducer(START, { type: "autosave", on: true }).autosave).toBe(true);
    expect(openReducer(START, { type: "problem", problem: "full" }).problem).toBe("full");
    const question: Question = {
      kind: "name",
      name: "Box",
      answer: vi.fn<(name: string | undefined) => void>(),
    };
    expect(openReducer(START, { type: "asked", question }).question).toBe(question);
  });

  it("gives what an app shows of the open design", () => {
    const changed = openReducer({ ...START, problem: "full" }, { type: "changed", text: "b" });
    expect(designView(changed)).toEqual({
      ready: false,
      id: undefined,
      name: UNTITLED,
      unsaved: true,
      status: "notSaved",
      problem: "full",
      autosave: false,
      question: undefined,
    });
  });
});
