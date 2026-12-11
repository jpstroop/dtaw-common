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

  it("ignores an answer to a question another has replaced", async () => {
    let current: Question | undefined;
    const ask = questions(
      () => current,
      (question) => {
        current = question;
      },
    );
    const answers: Array<(reply: UnsavedAnswer) => void> = [];
    const make =
      (name: string) =>
      (answer: (reply: UnsavedAnswer) => void): Question => {
        answers.push(answer);
        return { kind: "unsaved", name, answer };
      };
    void ask<UnsavedAnswer>(make("A"));
    const second = ask<UnsavedAnswer>(make("B"));
    answers[0]?.("save");
    expect(current).toMatchObject({ name: "B" });
    answers[1]?.("discard");
    await expect(second).resolves.toBe("discard");
  });
});
