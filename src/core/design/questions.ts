import type { Question } from "./question";

/** Asks the question `make` builds, resolving to its answer. */
export type Ask = <A>(make: (answer: (reply: A) => void) => Question) => Promise<A>;

/**
 * Asks questions one at a time through `setQuestion`, where `current` gives the question waiting.
 * An answer to a question no longer waiting is ignored.
 */
export function questions(
  current: () => Question | undefined,
  setQuestion: (question: Question | undefined) => void,
): Ask {
  return <A>(make: (answer: (reply: A) => void) => Question) =>
    new Promise<A>((resolve) => {
      const question = make((reply) => {
        if (current() !== question) return;
        setQuestion(undefined);
        resolve(reply);
      });
      setQuestion(question);
    });
}
