import { fireEvent } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { within } from "@testing-library/react";

/** Waits for the dialog titled `dialog` and presses its button named `choice`. */
export async function choose(dialog: string, choice: string): Promise<void> {
  const shown = within(await screen.findByRole("dialog", { name: dialog }));
  fireEvent.click(shown.getByRole("button", { name: choice }));
}

/**
 * Waits for the naming dialog titled `dialog`, types `name` and presses its button named `submit`.
 */
export async function named(dialog: string, name: string, submit: string): Promise<void> {
  const shown = within(await screen.findByRole("dialog", { name: dialog }));
  fireEvent.change(shown.getByRole("textbox", { name: "Name" }), { target: { value: name } });
  fireEvent.click(shown.getByRole("button", { name: submit }));
}
