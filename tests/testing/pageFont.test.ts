import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { setFont } from "../../src/testing/pageFont";
import { thisPage } from "../support/thisPage";

describe("setFont", () => {
  it("sets the font of the part named, and takes it off again", async () => {
    await setFont(thisPage(), "body", "Verdana");
    expect(document.body.style.getPropertyValue("--sans")).toBe("Verdana");
    await setFont(thisPage(), "body", undefined);
    expect(document.body.style.getPropertyValue("--sans")).toBe("");
  });

  it("fails when the page has no such part", async () => {
    await expect(setFont(thisPage(), ".designer", "Verdana")).rejects.toThrow(/no \.designer/);
  });
});
