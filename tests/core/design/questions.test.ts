import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Question } from "../../../src/core/design/question";
import type { UnsavedAnswer } from "../../../src/core/design/question";
import { questions } from "../../../src/core/design/questions";

describe("questions", () => {
  it("asks a question, resolving to its answer and clearing it, ignoring a late answer", async () => {
    let current: Question | undefined;
    const ask = questions(
      () => current,
      (question) => {
        current = question;
      },
    );
    let answer: ((reply: UnsavedAnswer) => void) | undefined;
    const asked = ask<UnsavedAnswer>((given) => {
      answer = given;
      return { kind: "unsaved", name: "Box", answer: given };
    });
    expect(current).toMatchObject({ kind: "unsaved", name: "Box" });
    answer?.("save");
    answer?.("cancel");
    await expect(asked).resolves.toBe("save");
    expect(current).toBeUndefined();
  });
});
