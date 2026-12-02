import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import AppearanceField from "../../src/components/AppearanceField.vue";
import { APPEARANCE_STORAGE_KEY, DARK_SCHEME_QUERY } from "../../src/constants";
import { useAppearanceStore } from "../../src/stores/appearance";
import { freshPinia, freshStorage, stubMatchMedia } from "../helpers/component-dom";
import {
  optionLabels,
  selectedLabel,
  selectLabelled,
  rootElement,
} from "../helpers/component-queries";

enableAutoUnmount(afterEach);

const mountField = () =>
  mount(AppearanceField, { attachTo: document.body, global: { plugins: [freshPinia()] } });

const isDark = (): boolean => document.documentElement.classList.contains("dark");

describe("AppearanceField", () => {
  beforeEach(() => {
    stubMatchMedia([]);
  });

  it("is a select labelled Appearance offering System, Light and Dark", () => {
    const storage = freshStorage();
    const select = selectLabelled(rootElement(mountField()), "Appearance");
    expect(optionLabels(select)).toEqual(["System", "Light", "Dark"]);
    expect(selectedLabel(select)).toBe("System");
    expect(storage.length).toBe(0);
  });

  it("selects the appearance stored in this browser", () => {
    freshStorage({ [APPEARANCE_STORAGE_KEY]: "light" });
    const select = selectLabelled(rootElement(mountField()), "Appearance");
    expect(selectedLabel(select)).toBe("Light");
    expect(isDark()).toBe(false);
  });

  it("applies a stored dark appearance", () => {
    freshStorage({ [APPEARANCE_STORAGE_KEY]: "dark" });
    mountField();
    expect(useAppearanceStore().preference).toBe("dark");
    expect(isDark()).toBe(true);
  });

  it("applies and stores the chosen appearance", async () => {
    const storage = freshStorage();
    const wrapper = mountField();
    await wrapper.get("select").setValue("dark");
    expect(isDark()).toBe(true);
    expect(storage.getItem(APPEARANCE_STORAGE_KEY)).toBe("dark");
    await wrapper.get("select").setValue("light");
    expect(isDark()).toBe(false);
    expect(storage.getItem(APPEARANCE_STORAGE_KEY)).toBe("light");
    expect(useAppearanceStore().preference).toBe("light");
  });

  it("follows the system colour scheme live with System", async () => {
    freshStorage();
    const listFor = stubMatchMedia([DARK_SCHEME_QUERY]);
    mountField();
    expect(isDark()).toBe(true);
    listFor(DARK_SCHEME_QUERY).change(false);
    await Promise.resolve();
    expect(isDark()).toBe(false);
  });

  it("ignores a value outside the three appearances", async () => {
    const storage = freshStorage();
    const wrapper = mountField();
    const select = wrapper.get("select");
    if (!(select.element instanceof HTMLSelectElement)) {
      throw new Error("The appearance field is not a select.");
    }
    select.element.value = "sepia";
    await select.trigger("change");
    expect(useAppearanceStore().preference).toBe("system");
    expect(storage.length).toBe(0);
  });

  it("ignores a change event that does not come from the select itself", async () => {
    const storage = freshStorage();
    const wrapper = mountField();
    await wrapper.get('option[value="dark"]').trigger("change");
    expect(useAppearanceStore().preference).toBe("system");
    expect(storage.length).toBe(0);
  });
});
