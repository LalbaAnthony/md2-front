import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import MetadataFields from "../../src/components/MetadataFields.vue";
import { emptyMetadata } from "../../src/stores/settings";
import type { MetadataFields as MetadataValues } from "../../src/types/settings";
import {
  controlLabelled,
  describedByText,
  inputLabelled,
  normalizedText,
  rootElement,
} from "../helpers/component-queries";

const HINT =
  "These fields override the front matter of the document, field by field. Leave a field empty to keep the value from the front matter.";

const mountFields = (metadata: MetadataValues = emptyMetadata()) =>
  mount(MetadataFields, { props: { metadata } });

describe("MetadataFields", () => {
  it("is a disclosure titled Document metadata, closed by default, with its hint", () => {
    const wrapper = mountFields();
    expect(wrapper.get("details").attributes("open")).toBeUndefined();
    expect(normalizedText(wrapper.get("summary").element)).toBe("Document metadata");
    expect(wrapper.text()).toContain(HINT);
  });

  it("lists the seven fields in the order of the specification", () => {
    const labels = mountFields()
      .findAll("label")
      .map((label) => normalizedText(label.element));
    expect(labels).toEqual([
      "Title",
      "Subtitle",
      "Authors",
      "Date",
      "Subject",
      "Keywords",
      "Language",
    ]);
  });

  it.each([
    ["Title", "500"],
    ["Subtitle", "500"],
    ["Authors", "200"],
    ["Date", "100"],
    ["Subject", "500"],
    ["Keywords", "100"],
    ["Language", "35"],
  ])("limits %s to %s characters", (label, maxLength) => {
    expect(inputLabelled(rootElement(mountFields()), label).getAttribute("maxlength")).toBe(
      maxLength,
    );
  });

  it.each([
    ["Date", "As it should appear, for example 2 December 2026."],
    ["Language", "A language tag, for example en or fr-FR."],
  ])("describes %s with its hint", (label, hint) => {
    const wrapper = mountFields();
    expect(describedByText(rootElement(wrapper), inputLabelled(rootElement(wrapper), label))).toBe(
      hint,
    );
  });

  it.each(["Title", "Subtitle", "Subject"])("has no hint on %s", (label) => {
    expect(inputLabelled(rootElement(mountFields()), label).hasAttribute("aria-describedby")).toBe(
      false,
    );
  });

  it("starts with empty fields", () => {
    const wrapper = mountFields();
    for (const label of ["Title", "Subtitle", "Date", "Subject", "Language"]) {
      expect(inputLabelled(rootElement(wrapper), label).value).toBe("");
    }
    expect(wrapper.find("li").exists()).toBe(false);
  });

  it("shows the current values", () => {
    const wrapper = mountFields({
      ...emptyMetadata(),
      title: "Annual report",
      authors: ["Ada Lovelace"],
      keywords: ["finance", "2026"],
    });
    expect(inputLabelled(rootElement(wrapper), "Title").value).toBe("Annual report");
    expect(wrapper.findAll("li").map((chip) => chip.get("span").text())).toEqual([
      "Ada Lovelace",
      "finance",
      "2026",
    ]);
  });

  it("emits each typed text with the key of its field", async () => {
    const wrapper = mountFields();
    await controlLabelled(rootElement(wrapper), "Title").setValue("Annual report");
    await controlLabelled(rootElement(wrapper), "Language").setValue("fr-FR");
    expect(wrapper.emitted("update:text")).toEqual([
      ["title", "Annual report"],
      ["language", "fr-FR"],
    ]);
  });

  it("emits the entries of a list field with its key", async () => {
    const wrapper = mountFields();
    const authors = controlLabelled(rootElement(wrapper), "Authors");
    await authors.setValue("Ada Lovelace");
    await authors.trigger("keydown", { key: "Enter" });
    const keywords = controlLabelled(rootElement(wrapper), "Keywords");
    await keywords.setValue("finance");
    await keywords.trigger("keydown", { key: "," });
    expect(wrapper.emitted("update:list")).toEqual([
      ["authors", ["Ada Lovelace"]],
      ["keywords", ["finance"]],
    ]);
  });
});
