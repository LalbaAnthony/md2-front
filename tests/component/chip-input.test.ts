import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import ChipInput from "../../src/components/ChipInput.vue";

enableAutoUnmount(afterEach);

const mountChipInput = (
  modelValue: string[] = [],
  limits: { maxEntries?: number; maxLength?: number } = {},
) => {
  const wrapper = mount(ChipInput, {
    attachTo: document.body,
    props: {
      label: "Authors",
      modelValue,
      maxEntries: limits.maxEntries ?? 20,
      maxLength: limits.maxLength ?? 200,
      entryNamePlural: "authors",
      "onUpdate:modelValue": (entries: string[]) => {
        void wrapper.setProps({ modelValue: entries });
      },
    },
  });
  return wrapper;
};

const pasteEvent = (text: string): { clipboardData: DataTransfer } => {
  const clipboardData = new DataTransfer();
  clipboardData.setData("text", text);
  return { clipboardData };
};

const chipTexts = (wrapper: ReturnType<typeof mountChipInput>): string[] =>
  wrapper.findAll("li span").map((chip) => chip.text());

describe("ChipInput", () => {
  it("labels the text field", () => {
    const wrapper = mountChipInput();
    const input = wrapper.get("input");
    expect(wrapper.get(`label[for="${input.attributes("id") ?? ""}"]`).text()).toBe("Authors");
  });

  it("adds the trimmed text as a chip on Enter", async () => {
    const wrapper = mountChipInput();
    const input = wrapper.get("input");
    await input.setValue("  Ada Lovelace  ");
    await input.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("update:modelValue")).toEqual([[["Ada Lovelace"]]]);
    expect(chipTexts(wrapper)).toEqual(["Ada Lovelace"]);
    expect(input.element.value).toBe("");
  });

  it("adds the text as a chip on a comma", async () => {
    const wrapper = mountChipInput(["Ada Lovelace"]);
    const input = wrapper.get("input");
    await input.setValue("Grace Hopper");
    await input.trigger("keydown", { key: "," });
    expect(chipTexts(wrapper)).toEqual(["Ada Lovelace", "Grace Hopper"]);
  });

  it("ignores Enter while an input method composes text", async () => {
    const wrapper = mountChipInput();
    const input = wrapper.get("input");
    await input.setValue("Ada");
    await input.trigger("keydown", { key: "Enter", isComposing: true });
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(input.element.value).toBe("Ada");
  });

  it("does not add an empty entry", async () => {
    const wrapper = mountChipInput();
    const input = wrapper.get("input");
    await input.setValue("   ");
    await input.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(wrapper.find("ul").exists()).toBe(false);
  });

  it("does not add a duplicate entry", async () => {
    const wrapper = mountChipInput(["Ada Lovelace"]);
    const input = wrapper.get("input");
    await input.setValue(" Ada Lovelace ");
    await input.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(chipTexts(wrapper)).toEqual(["Ada Lovelace"]);
  });

  it("focuses the last chip on Backspace in the empty field", async () => {
    const wrapper = mountChipInput(["Ada Lovelace", "Grace Hopper"]);
    const input = wrapper.get("input");
    input.element.focus();
    await input.trigger("keydown", { key: "Backspace" });
    expect(document.activeElement).toBe(
      wrapper.get('button[aria-label="Remove Grace Hopper"]').element,
    );
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("keeps the focus in the field on Backspace while it holds text", async () => {
    const wrapper = mountChipInput(["Ada Lovelace"]);
    const input = wrapper.get("input");
    input.element.focus();
    await input.setValue("Gr");
    await input.trigger("keydown", { key: "Backspace" });
    expect(document.activeElement).toBe(input.element);
  });

  it("names each remove button after its chip and removes it", async () => {
    const wrapper = mountChipInput(["Ada Lovelace", "Grace Hopper"]);
    await wrapper.get('button[aria-label="Remove Ada Lovelace"]').trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([[["Grace Hopper"]]]);
    expect(chipTexts(wrapper)).toEqual(["Grace Hopper"]);
    expect(document.activeElement).toBe(wrapper.get("input").element);
  });

  it("adds one chip per non-empty part of a paste holding commas or line breaks", async () => {
    const wrapper = mountChipInput(["Ada Lovelace"]);
    await wrapper
      .get("input")
      .trigger("paste", pasteEvent("Grace Hopper,\r\n Alan Turing \n\n, Ada Lovelace,"));
    expect(chipTexts(wrapper)).toEqual(["Ada Lovelace", "Grace Hopper", "Alan Turing"]);
  });

  it("leaves a paste without separator to the field", async () => {
    const wrapper = mountChipInput();
    await wrapper.get("input").trigger("paste", pasteEvent("Ada Lovelace"));
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("cuts pasted entries to the character limit", async () => {
    const wrapper = mountChipInput([], { maxLength: 5 });
    await wrapper.get("input").trigger("paste", pasteEvent("Lovelace,Hopper"));
    expect(chipTexts(wrapper)).toEqual(["Lovel", "Hoppe"]);
  });

  it("limits each chip with maxlength", () => {
    const wrapper = mountChipInput([], { maxLength: 200 });
    expect(wrapper.get("input").attributes("maxlength")).toBe("200");
  });

  it("stops a paste at the entry limit", async () => {
    const wrapper = mountChipInput(["Ada Lovelace"], { maxEntries: 2 });
    await wrapper.get("input").trigger("paste", pasteEvent("Grace Hopper,Alan Turing"));
    expect(chipTexts(wrapper)).toEqual(["Ada Lovelace", "Grace Hopper"]);
  });

  it("disables the field with a hint at the entry limit", () => {
    const entries = Array.from({ length: 20 }, (_, index) => `Author ${String(index + 1)}`);
    const wrapper = mountChipInput(entries);
    const input = wrapper.get("input");
    expect(input.attributes("disabled")).toBeDefined();
    const hint = wrapper.get(`#${input.attributes("aria-describedby") ?? "missing"}`);
    expect(hint.text()).toBe("Maximum of 20 authors reached.");
  });

  it("has no hint below the entry limit", () => {
    const wrapper = mountChipInput(["Ada Lovelace"]);
    const input = wrapper.get("input");
    expect(input.attributes("disabled")).toBeUndefined();
    expect(input.attributes("aria-describedby")).toBeUndefined();
    expect(wrapper.text()).not.toContain("Maximum of");
  });
});
