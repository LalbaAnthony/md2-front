import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import AdvancedOptions from "../../src/components/AdvancedOptions.vue";
import {
  describedByText,
  inputLabelled,
  normalizedText,
  rootElement,
} from "../helpers/component-queries";

const HELP_TEXT =
  "Refuse to convert when a construct cannot be rendered exactly, instead of converting it with a fallback.";

const mountOptions = (strict: boolean) => mount(AdvancedOptions, { props: { strict } });

describe("AdvancedOptions", () => {
  it("is a disclosure titled Advanced, closed by default", () => {
    const wrapper = mountOptions(false);
    const details = wrapper.get("details").element;
    expect(details).toBeInstanceOf(HTMLDetailsElement);
    expect(wrapper.get("details").attributes("open")).toBeUndefined();
    expect(normalizedText(wrapper.get("summary").element)).toBe("Advanced");
  });

  it("holds the Strict mode checkbox, described by its help text", () => {
    const wrapper = mountOptions(false);
    const checkbox = inputLabelled(rootElement(wrapper), "Strict mode");
    expect(checkbox.type).toBe("checkbox");
    expect(describedByText(rootElement(wrapper), checkbox)).toBe(HELP_TEXT);
  });

  it("is unchecked while strict mode is off", () => {
    expect(inputLabelled(rootElement(mountOptions(false)), "Strict mode").checked).toBe(false);
  });

  it("is checked while strict mode is on", () => {
    expect(inputLabelled(rootElement(mountOptions(true)), "Strict mode").checked).toBe(true);
  });

  it("emits the new strict mode on each change", async () => {
    const wrapper = mountOptions(false);
    const checkbox = wrapper.get('input[type="checkbox"]');
    await checkbox.setValue(true);
    await checkbox.setValue(false);
    expect(wrapper.emitted("update:strict")).toEqual([[true], [false]]);
  });

  it("ignores a change event that does not come from the checkbox itself", () => {
    const wrapper = mountOptions(false);
    const stray = document.createElement("span");
    inputLabelled(rootElement(wrapper), "Strict mode").append(stray);
    stray.dispatchEvent(new Event("change", { bubbles: true }));
    expect(wrapper.emitted("update:strict")).toBeUndefined();
  });
});
