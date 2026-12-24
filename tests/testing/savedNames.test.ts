import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { savedNames } from "../../src/testing/savedNames";
import { sized } from "../support/testApp";
import { testStore } from "../support/testDesign";

describe("savedNames", () => {
  it("lists the saved designs' names in the store's order, newest first", async () => {
    const store = testStore();
    expect(await savedNames(store)).toEqual([]);
    await store.save({ name: "Box", text: sized(1) });
    await store.save({ name: "Chest", text: sized(2) });
    expect(await savedNames(store)).toEqual(["Chest", "Box"]);
  });
});
