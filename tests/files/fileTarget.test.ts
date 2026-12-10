import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { downloadFile } from "../../src/files/download";
import { downloadTarget } from "../../src/files/fileTarget";

vi.mock("../../src/files/download", () => ({ downloadFile: vi.fn() }));

describe("downloadTarget", () => {
  it("downloads the file", async () => {
    const file = { name: "box.json", contents: "{}", type: "application/json" };
    await downloadTarget.save(file);
    expect(downloadFile).toHaveBeenCalledWith(file);
  });

  it("rejects when the download fails", async () => {
    vi.mocked(downloadFile).mockImplementationOnce(() => {
      throw new Error("blocked");
    });
    await expect(
      downloadTarget.save({ name: "box.json", contents: "{}", type: "application/json" }),
    ).rejects.toThrow(/blocked/);
  });
});
