import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import FormatField from "../../src/components/FormatField.vue";
import { KNOWN_LIMITATIONS_ID } from "../../src/constants";
import type { FormatOptionView } from "../../src/types/settings";
import {
  normalizedText,
  optionLabels,
  selectedLabel,
  selectLabelled,
  rootElement,
} from "../helpers/component-queries";

enableAutoUnmount(afterEach);

const WORD: FormatOptionView = { id: "docx", label: "Word document", fileExtension: "docx" };
const OPEN_DOCUMENT: FormatOptionView = {
  id: "odt",
  label: "OpenDocument text",
  fileExtension: "odt",
};
const CAVEATS: readonly string[] = [
  "The table of contents is a field, it shows as empty until the reader refreshes the fields.",
  "Hyphenation is left to the reader, the document carries no hyphenation table.",
];

const mountField = (
  options: {
    formats?: readonly FormatOptionView[];
    selectedId?: string;
    loading?: boolean;
    caveats?: readonly string[];
  } = {},
) =>
  mount(FormatField, {
    attachTo: document.body,
    props: {
      formats: options.formats ?? [WORD, OPEN_DOCUMENT],
      selectedId: options.selectedId ?? "docx",
      loading: options.loading ?? false,
      caveats: options.caveats ?? CAVEATS,
      revealRequest: 0,
    },
  });

const disclosure = (wrapper: ReturnType<typeof mountField>): HTMLDetailsElement => {
  const element = wrapper.get("details").element;
  if (!(element instanceof HTMLDetailsElement)) {
    throw new Error("The known limitations are not a details element.");
  }
  return element;
};

describe("FormatField", () => {
  it("is a select labelled Format showing each label with its extension", () => {
    const select = selectLabelled(rootElement(mountField()), "Format");
    expect(select.disabled).toBe(false);
    expect(optionLabels(select)).toEqual(["Word document (.docx)", "OpenDocument text (.odt)"]);
  });

  it("is shown even with a single format", () => {
    const select = selectLabelled(rootElement(mountField({ formats: [WORD] })), "Format");
    expect(optionLabels(select)).toEqual(["Word document (.docx)"]);
  });

  it("selects the current format", () => {
    const select = selectLabelled(rootElement(mountField({ selectedId: "odt" })), "Format");
    expect(selectedLabel(select)).toBe("OpenDocument text (.odt)");
  });

  it("shows a disabled loading placeholder while the formats load", () => {
    const wrapper = mountField({ formats: [], loading: true, caveats: [] });
    const select = selectLabelled(rootElement(wrapper), "Format");
    expect(select.disabled).toBe(true);
    expect(optionLabels(select)).toEqual(["Loading formats..."]);
  });

  it("emits the chosen format", async () => {
    const wrapper = mountField();
    await wrapper.get("select").setValue("odt");
    expect(wrapper.emitted("update:selectedId")).toEqual([["odt"]]);
  });

  it("lists the known limitations in a closed disclosure counting them", () => {
    const wrapper = mountField();
    const details = disclosure(wrapper);
    expect(details.id).toBe(KNOWN_LIMITATIONS_ID);
    expect(details.open).toBe(false);
    expect(normalizedText(wrapper.get("summary").element)).toBe("Known limitations (2)");
    expect(wrapper.findAll("li").map((item) => item.text())).toEqual(CAVEATS);
  });

  it("has no disclosure when the selected pair has no known limitation", () => {
    expect(mountField({ caveats: [] }).find("details").exists()).toBe(false);
  });

  it("opens the disclosure and focuses its summary on a reveal request", async () => {
    const wrapper = mountField();
    await wrapper.setProps({ revealRequest: 1 });
    await flushPromises();
    expect(disclosure(wrapper).open).toBe(true);
    expect(document.activeElement).toBe(wrapper.get("summary").element);
  });

  it("opens the disclosure again on a later reveal request", async () => {
    const wrapper = mountField();
    await wrapper.setProps({ revealRequest: 1 });
    await flushPromises();
    disclosure(wrapper).open = false;
    await wrapper.setProps({ revealRequest: 2 });
    await flushPromises();
    expect(disclosure(wrapper).open).toBe(true);
  });

  it("ignores a reveal request while there is no known limitation", async () => {
    const wrapper = mountField({ caveats: [] });
    await wrapper.setProps({ revealRequest: 1 });
    await flushPromises();
    expect(wrapper.find("details").exists()).toBe(false);
    expect(document.activeElement).toBe(document.body);
  });
});
