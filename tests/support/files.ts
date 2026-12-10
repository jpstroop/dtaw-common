import { fireEvent } from "@testing-library/react";
import { screen } from "@testing-library/react";

/** A file of this text, or one that can't be read. */
export function file(name: string, text: string | undefined): File {
  const made = new File([text ?? ""], name, { type: "application/json" });
  if (text === undefined) {
    Object.defineProperty(made, "text", { value: () => Promise.reject(new Error("unreadable")) });
  }
  return made;
}

/** Picks these files with the file picker labeled `label`. */
export function pick(label: string, files: ReadonlyArray<File>): void {
  fireEvent.change(screen.getByLabelText(label), { target: { files } });
}
