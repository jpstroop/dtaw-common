import type { JSX } from "react";
import type { DesignControls } from "../storage/useDesignStorage";
import { NameDialog } from "./NameDialog";
import { TakenDialog } from "./TakenDialog";
import { UnsavedDialog } from "./UnsavedDialog";

/** The dialog for the question the storage is waiting on, or nothing while there is none. */
export function QuestionDialog({
  storage,
}: {
  readonly storage: Pick<DesignControls, "words" | "question">;
}): JSX.Element | undefined {
  const { words, question } = storage;
  switch (question?.kind) {
    case "unsaved":
      return <UnsavedDialog question={question} />;
    case "taken":
      return <TakenDialog words={words} question={question} />;
    case "name":
      return (
        <NameDialog
          words={words}
          purpose="saveAs"
          name={question.name}
          onSubmit={question.answer}
          onCancel={() => {
            question.answer(undefined);
          }}
        />
      );
    case undefined:
      return undefined;
  }
}
