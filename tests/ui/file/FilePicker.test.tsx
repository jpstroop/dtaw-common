import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import type { Mock } from "vitest";
import { FilePicker } from "../../../src/ui/file/FilePicker";
import { JSON_FILES } from "../../../src/ui/file/FilePicker";
import { unreadable } from "../../../src/ui/file/FilePicker";
import { file } from "../../support/files";
import { pick } from "../../support/files";

interface Picker {
  readonly onText: Mock<(text: string, fileName: string) => void>;
  readonly onUnreadable: Mock<(fileName: string) => void>;
}

function picker(): Picker {
  const onText = vi.fn<(text: string, fileName: string) => void>();
  const onUnreadable = vi.fn<(fileName: string) => void>();
  render(<FilePicker label="Open file…" onText={onText} onUnreadable={onUnreadable} />);
  return { onText, onUnreadable };
}

describe("FilePicker", () => {
  it("picks a JSON file and gives its text and name", async () => {
    const { onText } = picker();
    const input = screen.getByLabelText<HTMLInputElement>("Open file…");
    expect(input.accept).toBe(JSON_FILES);
    pick("Open file…", [file("Box.json", "{}")]);
    await waitFor(() => {
      expect(onText).toHaveBeenCalledWith("{}", "Box.json");
    });
    expect(input.value).toBe("");
  });

  it("names a file it can't read, and ignores picking nothing", async () => {
    const { onText, onUnreadable } = picker();
    pick("Open file…", []);
    pick("Open file…", [file("Bad.json", undefined)]);
    await waitFor(() => {
      expect(onUnreadable).toHaveBeenCalledWith("Bad.json");
    });
    expect(onText).not.toHaveBeenCalled();
  });
});

describe("unreadable", () => {
  it("names the file", () => {
    expect(unreadable("Bad.json")).toBe("Could not read Bad.json.");
  });
});
