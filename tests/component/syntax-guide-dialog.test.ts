import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import SyntaxGuideDialog from "../../src/components/SyntaxGuideDialog.vue";
import { SYNTAX_GUIDE_ENTRIES } from "../../src/content/syntax-guide";
import {
  buttonNamed,
  headingTexts,
  normalizedText,
  rootElement,
} from "../helpers/component-queries";

enableAutoUnmount(afterEach);

const mountGuide = (open = true) =>
  mount(SyntaxGuideDialog, { attachTo: document.body, props: { open } });

const dialogElement = (wrapper: ReturnType<typeof mountGuide>): HTMLDialogElement => {
  const element = rootElement(wrapper);
  if (!(element instanceof HTMLDialogElement)) {
    throw new Error("SyntaxGuideDialog renders no dialog element");
  }
  return element;
};

const sectionTitled = (wrapper: ReturnType<typeof mountGuide>, title: string): Element => {
  const section = wrapper
    .findAll("section")
    .find((candidate) => candidate.get("h3").text() === title);
  if (section === undefined) {
    throw new Error(`No section is titled ${title}.`);
  }
  return section.element;
};

describe("SyntaxGuideDialog", () => {
  it("is a modal titled Markdown syntax", () => {
    const wrapper = mountGuide();
    expect(dialogElement(wrapper).open).toBe(true);
    expect(wrapper.get("h2").text()).toBe("Markdown syntax");
  });

  it("stays closed while not open", () => {
    expect(dialogElement(mountGuide(false)).open).toBe(false);
  });

  it("lists the entries of appendix C, then the keyboard section", () => {
    expect(headingTexts(rootElement(mountGuide()), "h3")).toEqual([
      "Front matter",
      "Headings",
      "Emphasis",
      "Lists",
      "Task lists",
      "Links",
      "Footnotes",
      "Quotations",
      "Tables",
      "Code blocks",
      "Callouts",
      "Page break",
      "Table of contents",
      "Landscape section",
      "Columns",
      "Mathematics",
      "Not supported here",
      "Keyboard",
    ]);
  });

  it("shows each entry with its sentence and its snippet in a pre block with a Copy button", () => {
    const wrapper = mountGuide();
    for (const entry of SYNTAX_GUIDE_ENTRIES) {
      const section = sectionTitled(wrapper, entry.title);
      expect(section.querySelector("p")?.textContent).toBe(entry.sentence);
      if (entry.snippet === null) {
        expect(section.querySelector("pre")).toBeNull();
        expect(section.querySelector("button")).toBeNull();
      } else {
        expect(section.querySelector("pre code")?.textContent).toBe(entry.snippet);
        expect(normalizedText(buttonNamed(section, "Copy").element)).toBe("Copy");
      }
    }
  });

  it("shows the callout snippet exactly", () => {
    const section = sectionTitled(mountGuide(), "Callouts");
    expect(section.querySelector("pre")?.textContent).toBe(
      ':::callout{type=warning title="Careful"}\nText.\n:::',
    );
  });

  it("copies a snippet and confirms it", async () => {
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const wrapper = mountGuide();
    const copy = buttonNamed(sectionTitled(wrapper, "Page break"), "Copy");
    await copy.trigger("click");
    await flushPromises();
    expect(writeText).toHaveBeenCalledWith("::pagebreak");
    expect(normalizedText(copy.element)).toBe("Copied");
  });

  it("lists the keyboard shortcuts with the platform modifier", () => {
    const keyboard = sectionTitled(mountGuide(), "Keyboard");
    const keys = Array.from(keyboard.querySelectorAll("dt"), normalizedText);
    const descriptions = Array.from(keyboard.querySelectorAll("dd"), normalizedText);
    expect(keys).toEqual([
      "Ctrl+Enter",
      "Ctrl+B",
      "Ctrl+I",
      "Ctrl+K",
      "Ctrl+Z",
      "Ctrl+F",
      "Escape, then Tab",
    ]);
    expect(descriptions).toEqual([
      "Convert and download.",
      "Bold.",
      "Italic.",
      "Link.",
      "Undo.",
      "Search in the document.",
      "Leave the editor.",
    ]);
  });

  it("asks to close from Close, the close control and Escape", async () => {
    const wrapper = mountGuide();
    const closeButtons = wrapper.findAll("button").filter((button) => {
      const name = button.attributes("aria-label") ?? button.text();
      return name === "Close";
    });
    expect(closeButtons).toHaveLength(2);
    for (const button of closeButtons) {
      await button.trigger("click");
    }
    await wrapper.trigger("cancel");
    expect(wrapper.emitted("close")).toHaveLength(3);
  });
});
