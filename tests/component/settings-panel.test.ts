import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import type { Pinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listThemes, readTheme } from "../../src/api/client";
import SettingsPanel from "../../src/components/SettingsPanel.vue";
import { useCatalogueStore } from "../../src/stores/catalogue";
import { useSettingsStore } from "../../src/stores/settings";
import { useStatusStore } from "../../src/stores/status";
import {
  docxFormat,
  failCatalogue,
  failed,
  NETWORK_FAILURE,
  odtFormat,
  RATE_LIMITED_FAILURE,
  serveCatalogue,
} from "../helpers/component-catalogue";
import { freshPinia, freshStorage } from "../helpers/component-dom";
import {
  buttonNamed,
  controlLabelled,
  findButton,
  inputLabelled,
  normalizedText,
  optionLabels,
  selectedLabel,
  selectLabelled,
  rootElement,
} from "../helpers/component-queries";

vi.mock("../../src/api/client");

enableAutoUnmount(afterEach);

const CORPORATE_DESCRIPTION =
  "Title page, running header and footer, accented headings with a rule, striped tables.";
const DEFAULT_DESCRIPTION =
  "Sober A4 layout, 11 pt sans serif body, no title page and no table of contents.";

let pinia: Pinia = freshPinia();

const mountPanel = () =>
  mount(SettingsPanel, { attachTo: document.body, global: { plugins: [pinia] } });

const loadCatalogue = async (): Promise<void> => {
  await useCatalogueStore().load({ announce: false });
  await flushPromises();
};

const legends = (root: Element): string[] =>
  Array.from(root.querySelectorAll("legend"), normalizedText);

const radioLabels = (root: Element, legend: string): string[] => {
  const fieldset = Array.from(root.querySelectorAll("fieldset")).find(
    (candidate) => normalizedText(candidate.querySelector("legend") ?? candidate) === legend,
  );
  if (fieldset === undefined) {
    throw new Error(`No fieldset has the legend ${legend}.`);
  }
  return Array.from(fieldset.querySelectorAll("label"), normalizedText);
};

const radio = (root: Element, legend: string, label: string): HTMLInputElement => {
  const fieldset = Array.from(root.querySelectorAll("fieldset")).find(
    (candidate) => normalizedText(candidate.querySelector("legend") ?? candidate) === legend,
  );
  const labelElement = Array.from(fieldset?.querySelectorAll("label") ?? []).find(
    (candidate) => normalizedText(candidate) === label,
  );
  const input = labelElement?.querySelector("input");
  if (input === null || input === undefined) {
    throw new Error(`No radio ${label} under ${legend}.`);
  }
  return input;
};

describe("SettingsPanel", () => {
  beforeEach(() => {
    freshStorage();
    pinia = freshPinia();
    serveCatalogue();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("is a region labelled Conversion settings", () => {
    const wrapper = mountPanel();
    const headingId = wrapper.attributes("aria-labelledby") ?? "missing";
    expect(rootElement(wrapper).tagName).toBe("SECTION");
    expect(wrapper.get(`[id="${headingId}"]`).text()).toBe("Conversion settings");
  });

  it("lays out the settings in the order of the specification", async () => {
    await loadCatalogue();
    const wrapper = mountPanel();
    expect(selectLabelled(rootElement(wrapper), "Theme")).toBeInstanceOf(HTMLSelectElement);
    expect(selectLabelled(rootElement(wrapper), "Format")).toBeInstanceOf(HTMLSelectElement);
    expect(legends(rootElement(wrapper))).toEqual(["Table of contents", "Title page"]);
    const summaries = wrapper.findAll("summary").map((summary) => normalizedText(summary.element));
    expect(summaries).toEqual(["Document metadata", "Advanced"]);
    expect(inputLabelled(rootElement(wrapper), "File name").placeholder).toBe("document");
    const order = Array.from(
      rootElement(wrapper).querySelectorAll("select, fieldset, details, input[placeholder]"),
      (element) => element.tagName,
    );
    expect(order).toEqual([
      "SELECT",
      "SELECT",
      "FIELDSET",
      "FIELDSET",
      "DETAILS",
      "INPUT",
      "DETAILS",
    ]);
  });

  describe("while the catalogue loads", () => {
    it("shows loading placeholders in disabled theme and format fields", () => {
      const wrapper = mountPanel();
      const theme = selectLabelled(rootElement(wrapper), "Theme");
      const format = selectLabelled(rootElement(wrapper), "Format");
      expect(theme.disabled).toBe(true);
      expect(optionLabels(theme)).toEqual(["Loading themes..."]);
      expect(format.disabled).toBe(true);
      expect(optionLabels(format)).toEqual(["Loading formats..."]);
    });

    it("names the theme defaults without a value and shows the docx extension", () => {
      const wrapper = mountPanel();
      expect(radioLabels(rootElement(wrapper), "Table of contents")).toEqual([
        "Theme default",
        "On",
        "Off",
      ]);
      expect(radioLabels(rootElement(wrapper), "Title page")).toEqual([
        "Theme default",
        "On",
        "Off",
      ]);
      expect(wrapper.text()).toContain(".docx");
    });
  });

  describe("once the catalogue is loaded", () => {
    it("lists the themes and formats and selects the defaults", async () => {
      await loadCatalogue();
      const wrapper = mountPanel();
      const theme = selectLabelled(rootElement(wrapper), "Theme");
      expect(theme.disabled).toBe(false);
      expect(optionLabels(theme)).toEqual(["Default", "Corporate", "Academic", "Technical"]);
      expect(selectedLabel(theme)).toBe("Default");
      expect(wrapper.text()).toContain(DEFAULT_DESCRIPTION);
      expect(optionLabels(selectLabelled(rootElement(wrapper), "Format"))).toEqual([
        "Word document (.docx)",
      ]);
    });

    it("names the theme defaults from the theme detail", async () => {
      await loadCatalogue();
      const wrapper = mountPanel();
      expect(radioLabels(rootElement(wrapper), "Table of contents")[0]).toBe("Theme default (off)");
      expect(radioLabels(rootElement(wrapper), "Title page")[0]).toBe("Theme default (off)");
      expect(radio(rootElement(wrapper), "Table of contents", "Theme default (off)").checked).toBe(
        true,
      );
    });

    it("selects another theme, with its description, defaults and limitations", async () => {
      await loadCatalogue();
      const wrapper = mountPanel();
      await wrapper.get("select").setValue("corporate");
      await flushPromises();
      expect(useSettingsStore().themeId).toBe("corporate");
      expect(wrapper.text()).toContain(CORPORATE_DESCRIPTION);
      expect(radioLabels(rootElement(wrapper), "Table of contents")[0]).toBe("Theme default (on)");
      expect(radioLabels(rootElement(wrapper), "Title page")[0]).toBe("Theme default (on)");
      expect(normalizedText(wrapper.get("details summary").element)).toBe("Known limitations (1)");
    });

    it("has no known limitations disclosure while the selected pair has none", async () => {
      await loadCatalogue();
      const wrapper = mountPanel();
      expect(wrapper.text()).not.toContain("Known limitations");
    });

    it("lists the caveats of the format while the theme detail is unavailable", async () => {
      vi.mocked(readTheme).mockResolvedValue(failed(NETWORK_FAILURE));
      await loadCatalogue();
      const wrapper = mountPanel();
      expect(normalizedText(wrapper.get("summary").element)).toBe("Known limitations (5)");
      expect(
        wrapper
          .get("details")
          .findAll("li")
          .map((item) => item.text()),
      ).toEqual(docxFormat().caveats);
      expect(radioLabels(rootElement(wrapper), "Title page")[0]).toBe("Theme default");
    });

    it("selects another format and shows its extension", async () => {
      serveCatalogue([docxFormat(), odtFormat()]);
      await loadCatalogue();
      const wrapper = mountPanel();
      await controlLabelled(rootElement(wrapper), "Format").setValue("odt");
      expect(useSettingsStore().formatId).toBe("odt");
      expect(wrapper.text()).toContain(".odt");
    });

    it("opens the known limitations on request", async () => {
      await loadCatalogue();
      const wrapper = mountPanel();
      await wrapper.get("select").setValue("corporate");
      await flushPromises();
      useSettingsStore().requestLimitationsReveal();
      await flushPromises();
      const details = wrapper.get("details").element;
      expect(details instanceof HTMLDetailsElement && details.open).toBe(true);
    });
  });

  describe("when the catalogue fails", () => {
    it("shows the failure and Try again instead of the theme and format fields", async () => {
      failCatalogue(NETWORK_FAILURE);
      await loadCatalogue();
      const wrapper = mountPanel();
      expect(wrapper.text()).toContain("Themes and formats could not be loaded.");
      expect(wrapper.text()).toContain(
        "The service could not be reached. Check your connection and try again.",
      );
      const retry = buttonNamed(rootElement(wrapper), "Try again");
      expect(retry.attributes("aria-disabled")).toBeUndefined();
      expect(wrapper.find("select").exists()).toBe(false);
      expect(legends(rootElement(wrapper))).toEqual(["Table of contents", "Title page"]);
    });

    it("loads the catalogue again with Try again", async () => {
      failCatalogue(NETWORK_FAILURE);
      await loadCatalogue();
      const wrapper = mountPanel();
      serveCatalogue();
      await buttonNamed(rootElement(wrapper), "Try again").trigger("click");
      await flushPromises();
      expect(vi.mocked(listThemes)).toHaveBeenCalledTimes(2);
      expect(findButton(rootElement(wrapper), "Try again")).toBeUndefined();
      expect(optionLabels(selectLabelled(rootElement(wrapper), "Theme"))).toHaveLength(4);
    });

    it("clears a failure shown in the status after a successful reload", async () => {
      failCatalogue(NETWORK_FAILURE);
      await loadCatalogue();
      const wrapper = mountPanel();
      useStatusStore().showFailure("The service could not be reached.", null);
      serveCatalogue();
      await buttonNamed(rootElement(wrapper), "Try again").trigger("click");
      await flushPromises();
      expect(useStatusStore().message).toBeNull();
    });

    it("disables Try again during the countdown and counts down on it", async () => {
      vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
      failCatalogue(RATE_LIMITED_FAILURE);
      await loadCatalogue();
      const wrapper = mountPanel();
      expect(wrapper.text()).toContain("Conversion limit reached. You can convert again in 23 s.");
      const retry = buttonNamed(rootElement(wrapper), "Try again in 23 s");
      expect(retry.attributes("aria-disabled")).toBe("true");
      await retry.trigger("click");
      expect(vi.mocked(listThemes)).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1_000);
      expect(findButton(rootElement(wrapper), "Try again in 22 s")).toBeDefined();
      await vi.advanceTimersByTimeAsync(22_000);
      expect(
        buttonNamed(rootElement(wrapper), "Try again").attributes("aria-disabled"),
      ).toBeUndefined();
    });
  });

  describe("fields", () => {
    it("stores the table of contents and title page choices", async () => {
      await loadCatalogue();
      const wrapper = mountPanel();
      radio(rootElement(wrapper), "Table of contents", "On").click();
      radio(rootElement(wrapper), "Title page", "Off").click();
      await flushPromises();
      expect(useSettingsStore().tableOfContents).toBe("on");
      expect(useSettingsStore().titlePage).toBe("off");
    });

    it("stores the metadata", async () => {
      const wrapper = mountPanel();
      await controlLabelled(rootElement(wrapper), "Title").setValue("Annual report");
      const authors = controlLabelled(rootElement(wrapper), "Authors");
      await authors.setValue("Ada Lovelace");
      await authors.trigger("keydown", { key: "Enter" });
      expect(useSettingsStore().metadata.title).toBe("Annual report");
      expect(useSettingsStore().metadata.authors).toEqual(["Ada Lovelace"]);
    });

    it("stores the file name and flags an invalid one", async () => {
      const wrapper = mountPanel();
      const filename = controlLabelled(rootElement(wrapper), "File name");
      await filename.setValue("annual report");
      expect(useSettingsStore().filename).toBe("annual report");
      expect(filename.attributes("aria-invalid")).toBeUndefined();
      await filename.setValue("report/2026");
      expect(filename.attributes("aria-invalid")).toBe("true");
      expect(wrapper.text()).toContain(
        "Use only letters A to Z, digits, spaces, dots, hyphens and underscores.",
      );
    });

    it("stores strict mode", async () => {
      const wrapper = mountPanel();
      await controlLabelled(rootElement(wrapper), "Strict mode").setValue(true);
      expect(useSettingsStore().strict).toBe(true);
      expect(inputLabelled(rootElement(wrapper), "Strict mode").checked).toBe(true);
    });
  });
});
