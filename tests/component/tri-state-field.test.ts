import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import TriStateField from "../../src/components/TriStateField.vue";

const mountField = (themeDefault: boolean | null) =>
  mount(TriStateField, {
    props: { legend: "Table of contents", modelValue: "theme", themeDefault },
  });

const labels = (wrapper: ReturnType<typeof mountField>): string[] =>
  wrapper.findAll("label").map((label) => label.text());

describe("TriStateField", () => {
  it("groups three radio buttons under the legend", () => {
    const wrapper = mountField(true);
    expect(wrapper.get("fieldset legend").text()).toBe("Table of contents");
    const radios = wrapper.findAll('input[type="radio"]');
    expect(radios).toHaveLength(3);
    expect(new Set(radios.map((radio) => radio.attributes("name"))).size).toBe(1);
  });

  it("names the theme default as on when the theme enables it", () => {
    expect(labels(mountField(true))).toEqual(["Theme default (on)", "On", "Off"]);
  });

  it("names the theme default as off when the theme disables it", () => {
    expect(labels(mountField(false))).toEqual(["Theme default (off)", "On", "Off"]);
  });

  it("names the theme default without a value while the theme detail is unknown", () => {
    expect(labels(mountField(null))).toEqual(["Theme default", "On", "Off"]);
  });

  it("checks the radio of the current choice", async () => {
    const wrapper = mountField(true);
    const checked = (): string[] =>
      wrapper
        .findAll<HTMLInputElement>('input[type="radio"]')
        .filter((radio) => radio.element.checked)
        .map((radio) => radio.element.value);
    expect(checked()).toEqual(["theme"]);
    await wrapper.setProps({ modelValue: "off" });
    expect(checked()).toEqual(["off"]);
  });

  it("emits the chosen value", async () => {
    const wrapper = mountField(true);
    await wrapper.get('input[value="on"]').setValue(true);
    await wrapper.get('input[value="off"]').setValue(true);
    expect(wrapper.emitted("update:modelValue")).toEqual([["on"], ["off"]]);
  });
});
