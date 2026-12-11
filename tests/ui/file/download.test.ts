import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { downloadFile } from "../../../src/ui/file/download";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("downloadFile", () => {
  it("downloads the contents under the name through an object URL it then revokes", async () => {
    const blobs: Array<Blob> = [];
    Object.defineProperty(URL, "createObjectURL", {
      value: (blob: Blob) => {
        blobs.push(blob);
        return "blob:file";
      },
      configurable: true,
    });
    const revoke = vi.fn<(url: string) => void>();
    Object.defineProperty(URL, "revokeObjectURL", { value: revoke, configurable: true });
    const links: Array<HTMLAnchorElement> = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      links.push(this);
    });
    downloadFile({ name: "box.svg", contents: "<svg/>", type: "image/svg+xml" });
    expect(links.map(({ href, download }) => [href, download])).toEqual([["blob:file", "box.svg"]]);
    expect(blobs[0]?.type).toBe("image/svg+xml");
    expect(await blobs[0]?.text()).toBe("<svg/>");
    expect(revoke).toHaveBeenCalledWith("blob:file");
  });
});
