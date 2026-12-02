import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { APPEARANCE_STORAGE_KEY, DARK_SCHEME_QUERY } from "../../../src/constants";
import { STORAGE_FAILURE_NOTICE } from "../../../src/conversion/messages";
import { useAppearanceStore } from "../../../src/stores/appearance";
import { useStatusStore } from "../../../src/stores/status";
import { stubMatchMedia } from "../../helpers/unit-dom";
import { installStorage, quotaExceeded } from "../../helpers/unit-storage";

const htmlIsDark = (): boolean => document.documentElement.classList.contains("dark");

describe("useAppearanceStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  afterEach(() => {
    document.documentElement.classList.remove("dark");
  });

  it("follows a light system by default", () => {
    installStorage();
    stubMatchMedia([]);
    const appearance = useAppearanceStore();
    expect(appearance.preference).toBe("system");
    expect(appearance.effective).toBe("light");
    expect(htmlIsDark()).toBe(false);
  });

  it("follows a dark system by default", () => {
    installStorage();
    stubMatchMedia([DARK_SCHEME_QUERY]);
    const appearance = useAppearanceStore();
    expect(appearance.effective).toBe("dark");
    expect(htmlIsDark()).toBe(true);
  });

  it("restores the stored preference", () => {
    installStorage({ [APPEARANCE_STORAGE_KEY]: "dark" });
    stubMatchMedia([]);
    const appearance = useAppearanceStore();
    expect(appearance.preference).toBe("dark");
    expect(appearance.effective).toBe("dark");
    expect(htmlIsDark()).toBe(true);
  });

  it("follows the system live while the preference is system", async () => {
    installStorage();
    const mediaList = stubMatchMedia([]);
    const appearance = useAppearanceStore();
    mediaList(DARK_SCHEME_QUERY).change(true);
    await nextTick();
    expect(appearance.effective).toBe("dark");
    expect(htmlIsDark()).toBe(true);
    mediaList(DARK_SCHEME_QUERY).change(false);
    await nextTick();
    expect(appearance.effective).toBe("light");
    expect(htmlIsDark()).toBe(false);
  });

  it("ignores the system when the preference is explicit", async () => {
    installStorage({ [APPEARANCE_STORAGE_KEY]: "light" });
    const mediaList = stubMatchMedia([]);
    const appearance = useAppearanceStore();
    mediaList(DARK_SCHEME_QUERY).change(true);
    await nextTick();
    expect(appearance.effective).toBe("light");
    expect(htmlIsDark()).toBe(false);
  });

  it("sets, applies and stores a new preference", async () => {
    const storage = installStorage();
    stubMatchMedia([]);
    const appearance = useAppearanceStore();
    appearance.setPreference("dark");
    await nextTick();
    expect(appearance.preference).toBe("dark");
    expect(htmlIsDark()).toBe(true);
    expect(storage.getItem(APPEARANCE_STORAGE_KEY)).toBe("dark");
    appearance.setPreference("system");
    await nextTick();
    expect(htmlIsDark()).toBe(false);
    expect(storage.getItem(APPEARANCE_STORAGE_KEY)).toBe("system");
  });

  it("keeps the new preference and reports once when it cannot be stored", async () => {
    const storage = installStorage();
    vi.spyOn(storage, "setItem").mockImplementation(() => {
      throw quotaExceeded();
    });
    stubMatchMedia([]);
    const appearance = useAppearanceStore();
    const status = useStatusStore();
    appearance.setPreference("dark");
    await nextTick();
    expect(appearance.effective).toBe("dark");
    expect(status.message).toStrictEqual({ kind: "info", text: STORAGE_FAILURE_NOTICE });
  });

  it("stops listening to the system when the store is disposed", () => {
    installStorage();
    const mediaList = stubMatchMedia([]);
    const removeSpy = vi.spyOn(mediaList(DARK_SCHEME_QUERY), "removeEventListener");
    const appearance = useAppearanceStore();
    appearance.$dispose();
    expect(removeSpy.mock.calls.map(([type]) => type)).toStrictEqual(["change"]);
  });
});
