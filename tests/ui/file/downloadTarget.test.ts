import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { downloadTarget } from "../../../src/ui/file/downloadTarget";
import { catchDownloads } from "../../support/downloads";
import type { CaughtDownloads } from "../../support/downloads";

const FILE = { name: "box.json", contents: "{}", type: "application/json" };

let downloads: CaughtDownloads | undefined;

afterEach(() => {
  downloads?.restore();
  downloads = undefined;
});

describe("downloadTarget", () => {
  it("downloads the file", async () => {
    downloads = catchDownloads();
    await downloadTarget.save(FILE);
    expect(downloads.names).toEqual(["box.json"]);
  });

  it("rejects when the download can't be started", async () => {
    downloads = catchDownloads(() => {
      throw new TypeError("blocked");
    });
    await expect(downloadTarget.save(FILE)).rejects.toThrow(/blocked/);
    expect(downloads.names).toEqual([]);
  });
});
