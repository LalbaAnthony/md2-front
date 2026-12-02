import { describe, expect, it, vi } from "vitest";
import { APPEARANCE_STORAGE_KEY, STATE_STORAGE_KEY } from "../../../src/constants";
import {
  isStorageAvailable,
  loadAppearancePreference,
  loadStoredState,
  saveAppearancePreference,
  saveStoredState,
} from "../../../src/persistence/storage";
import { installStorage, makeStorageUnavailable, quotaExceeded } from "../../helpers/unit-storage";
import type { StoredState } from "../../../src/types/storage";

const STATE = {
  version: 1,
  markdown: "# Title",
  themeId: "default",
  formatId: "docx",
  tableOfContents: "theme",
  titlePage: "on",
  strict: false,
  metadata: {
    title: "",
    subtitle: "",
    authors: ["Ada Lovelace"],
    date: "",
    subject: "",
    keywords: [],
    language: "en",
  },
  filename: "",
} satisfies StoredState;

describe("isStorageAvailable", () => {
  it("is true when localStorage can be reached", () => {
    installStorage();
    expect(isStorageAvailable()).toBe(true);
  });

  it("is false when reaching localStorage throws", () => {
    makeStorageUnavailable();
    expect(isStorageAvailable()).toBe(false);
  });
});

describe("loadStoredState", () => {
  it("reads and validates the stored state", () => {
    installStorage({ [STATE_STORAGE_KEY]: JSON.stringify(STATE) });
    expect(loadStoredState()).toStrictEqual(STATE);
  });

  it("returns null when nothing is stored", () => {
    installStorage();
    expect(loadStoredState()).toBeNull();
  });

  it("returns null for an invalid stored state", () => {
    installStorage({ [STATE_STORAGE_KEY]: JSON.stringify({ ...STATE, version: 2 }) });
    expect(loadStoredState()).toBeNull();
  });

  it("returns null when storage is unavailable", () => {
    makeStorageUnavailable();
    expect(loadStoredState()).toBeNull();
  });

  it("returns null when reading throws", () => {
    const storage = installStorage();
    vi.spyOn(storage, "getItem").mockImplementation(() => {
      throw new DOMException("Denied.", "SecurityError");
    });
    expect(loadStoredState()).toBeNull();
  });
});

describe("saveStoredState", () => {
  it("writes the state as JSON under its key", () => {
    const storage = installStorage();
    expect(saveStoredState(STATE)).toBe("saved");
    expect(storage.getItem(STATE_STORAGE_KEY)).toBe(JSON.stringify(STATE));
  });

  it("fails when the write throws", () => {
    const storage = installStorage();
    vi.spyOn(storage, "setItem").mockImplementation(() => {
      throw quotaExceeded();
    });
    expect(saveStoredState(STATE)).toBe("failed");
  });

  it("fails when storage is unavailable", () => {
    makeStorageUnavailable();
    expect(saveStoredState(STATE)).toBe("failed");
  });
});

describe("loadAppearancePreference", () => {
  it("reads the stored preference", () => {
    installStorage({ [APPEARANCE_STORAGE_KEY]: "dark" });
    expect(loadAppearancePreference()).toBe("dark");
  });

  it("falls back to system for an unknown value", () => {
    installStorage({ [APPEARANCE_STORAGE_KEY]: "sepia" });
    expect(loadAppearancePreference()).toBe("system");
  });

  it("falls back to system when storage is unavailable", () => {
    makeStorageUnavailable();
    expect(loadAppearancePreference()).toBe("system");
  });

  it("falls back to system when reading throws", () => {
    const storage = installStorage();
    vi.spyOn(storage, "getItem").mockImplementation(() => {
      throw new DOMException("Denied.", "SecurityError");
    });
    expect(loadAppearancePreference()).toBe("system");
  });
});

describe("saveAppearancePreference", () => {
  it("writes the preference under its key", () => {
    const storage = installStorage();
    expect(saveAppearancePreference("light")).toBe("saved");
    expect(storage.getItem(APPEARANCE_STORAGE_KEY)).toBe("light");
  });

  it("fails when the write throws", () => {
    const storage = installStorage();
    vi.spyOn(storage, "setItem").mockImplementation(() => {
      throw quotaExceeded();
    });
    expect(saveAppearancePreference("dark")).toBe("failed");
  });
});
