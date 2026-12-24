import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { autosaveKey } from "../../../src/core/preference/preferences";
import { keyValuePreferences } from "../../../src/core/preference/preferences";
import { openKey } from "../../../src/core/preference/preferences";
import type { Preferences } from "../../../src/core/preference/preferences";
import { memoryStorage } from "../../../src/testing/memoryStorage";
import type { MemoryStorage } from "../../../src/testing/memoryStorage";
import { WORDS } from "../../support/testApp";

function setUp(): { readonly storage: MemoryStorage; readonly preferences: Preferences } {
  const storage = memoryStorage();
  return { storage, preferences: keyValuePreferences(storage, { namespace: "t", words: WORDS }) };
}

describe("keyValuePreferences", () => {
  it("keeps autosave off until it is turned on, and remembers it", () => {
    const { storage, preferences } = setUp();
    expect(preferences.autosave()).toBe(false);
    preferences.setAutosave(true);
    expect(storage.items.get(autosaveKey("t"))).toBe("on");
    expect(preferences.autosave()).toBe(true);
    preferences.setAutosave(false);
    expect(storage.items.has(autosaveKey("t"))).toBe(false);
    expect(preferences.autosave()).toBe(false);
  });

  it("remembers the open design and forgets it", () => {
    const { storage, preferences } = setUp();
    expect(preferences.openId()).toBeUndefined();
    preferences.setOpenId("id-1");
    expect(storage.items.get(openKey("t"))).toBe("id-1");
    expect(preferences.openId()).toBe("id-1");
    preferences.setOpenId(undefined);
    expect(preferences.openId()).toBeUndefined();
  });
});
