import type { OpenDesign } from "../../src/core/design/openDesign";
import type { Question } from "../../src/core/design/question";
import type { TakenAnswer } from "../../src/core/design/question";
import type { UnsavedAnswer } from "../../src/core/design/question";

/** The answers to give, in order, to each kind of question. */
export interface Script {
  readonly unsaved?: ReadonlyArray<UnsavedAnswer> | undefined;
  readonly taken?: ReadonlyArray<TakenAnswer> | undefined;
  readonly name?: ReadonlyArray<string | undefined> | undefined;
}

/** Answers each question the open design asks from the script, giving the questions asked. */
export function answering<D>(design: OpenDesign<D>, script: Script): Array<Question> {
  const asked: Array<Question> = [];
  const unsaved = [...(script.unsaved ?? [])];
  const taken = [...(script.taken ?? [])];
  const names = [...(script.name ?? [])];
  design.subscribe(() => {
    const { question } = design.state();
    if (question === undefined || asked.includes(question)) return;
    asked.push(question);
    switch (question.kind) {
      case "unsaved":
        question.answer(unsaved.shift() ?? "cancel");
        return;
      case "taken":
        question.answer(taken.shift() ?? "cancel");
        return;
      case "name":
        question.answer(names.shift());
        return;
    }
  });
  return asked;
}
