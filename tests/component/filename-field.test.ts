import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import FilenameField from "../../src/components/FilenameField.vue";

const ERROR_TEXT = "Use only letters A to Z, digits, spaces, dots, hyphens and underscores.";

const mountField = (modelValue: string, invalid: boolean) =>
  mount(FilenameField, { props: { modelValue, fileExtension: "docx", invalid } });

const describedBy = (wrapper: ReturnType<typeof mountField>): string[] =>
  (wrapper.get("input").attributes("aria-describedby") ?? "").split(" ");

describe("FilenameField", () => {
  it("is labelled File name, with the placeholder document and a 200 character limit", () => {
    const wrapper = mountField("", false);
    const input = wrapper.get("input");
    expect(wrapper.get(`label[for="${input.attributes("id") ?? ""}"]`).text()).toBe("File name");
    expect(input.attributes("placeholder")).toBe("document");
    expect(input.attributes("maxlength")).toBe("200");
  });

  it("shows the extension of the selected format and links it to the field", () => {
    const wrapper = mountField("report", false);
    const [extensionId] = describedBy(wrapper);
    expect(wrapper.get(`#${extensionId ?? "missing"}`).text()).toBe(".docx");
  });

  it("shows no error while the name is valid", () => {
    const wrapper = mountField("report", false);
    expect(wrapper.get("input").attributes("aria-invalid")).toBeUndefined();
    expect(wrapper.text()).not.toContain(ERROR_TEXT);
    expect(describedBy(wrapper)).toHaveLength(1);
  });

  it("marks the field invalid and links the error when the name is invalid", () => {
    const wrapper = mountField("report/2026", true);
    expect(wrapper.get("input").attributes("aria-invalid")).toBe("true");
    const [, errorId] = describedBy(wrapper);
    expect(wrapper.get(`#${errorId ?? "missing"}`).text()).toBe(ERROR_TEXT);
  });

  it("emits every typed value", async () => {
    const wrapper = mountField("", false);
    await wrapper.get("input").setValue("annual report");
    expect(wrapper.emitted("update:modelValue")).toEqual([["annual report"]]);
  });
});
