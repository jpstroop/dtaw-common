import type { JSX } from "react";
import { render } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { choose } from "../../src/testing/dialogs";
import { named } from "../../src/testing/dialogs";
import { QuestionDialog } from "../../src/ui/dialog/QuestionDialog";
import type { Question } from "../../src/core/design/question";
import { WORDS } from "../support/testApp";

function Asked({ question }: { readonly question: Question | undefined }): JSX.Element {
  return <QuestionDialog storage={{ words: WORDS, question }} />;
}

describe("choose", () => {
  it("waits for the dialog, then presses the button named", async () => {
    const answer = vi.fn<(choice: string) => void>();
    const { rerender } = render(<Asked question={undefined} />);
    const chosen = choose("Unsaved changes", "Don’t save");
    rerender(<Asked question={{ kind: "unsaved", name: "Box", answer }} />);
    await chosen;
    expect(answer).toHaveBeenCalledExactlyOnceWith("discard");
  });
});

describe("named", () => {
  it("waits for the naming dialog, then submits the name", async () => {
    const answer = vi.fn<(name: string | undefined) => void>();
    const { rerender } = render(<Asked question={undefined} />);
    const submitted = named("Save design as", "Chest", "Save");
    rerender(<Asked question={{ kind: "name", name: "Box", answer }} />);
    await submitted;
    expect(answer).toHaveBeenCalledExactlyOnceWith("Chest");
  });
});
