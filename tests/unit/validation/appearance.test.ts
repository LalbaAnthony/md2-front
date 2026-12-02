import { describe, expect, it } from "vitest";
import { APPEARANCE_STORAGE_KEY } from "../../../src/constants";
import {
  parseAppearancePreference,
  readAppearancePreference,
} from "../../../src/validation/appearance";
import { MemoryStorage } from "../../helpers/unit-storage";

describe("parseAppearancePreference", () => {
  it.each(["system", "light", "dark"] as const)("keeps the stored preference %s", (preference) => {
    expect(parseAppearancePreference(preference)).toBe(preference);
  });

  it("falls back to system when nothing is stored", () => {
    expect(parseAppearancePreference(null)).toBe("system");
  });

  it.each(["Dark", "auto", "", '"dark"'])("falls back to system for %j", (stored) => {
    expect(parseAppearancePreference(stored)).toBe("system");
  });
});

describe("readAppearancePreference", () => {
  it("reads the preference stored under its key", () => {
    expect(readAppearancePreference(new MemoryStorage({ [APPEARANCE_STORAGE_KEY]: "dark" }))).toBe(
      "dark",
    );
  });

  it("falls back to system when the key is missing", () => {
    expect(readAppearancePreference(new MemoryStorage({ other: "dark" }))).toBe("system");
  });
});
