import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import ThemeField from "../../src/components/ThemeField.vue";
import type { ThemeOptionView } from "../../src/types/settings";
import { fixtureThemes } from "../helpers/component-catalogue";
import {
  describedByText,
  optionLabels,
  selectedLabel,
  selectLabelled,
  rootElement,
} from "../helpers/component-queries";

const CORPORATE_DESCRIPTION =
  "Title page, running header and footer, accented headings with a rule, striped tables.";

const themeOptions = (): ThemeOptionView[] =>
  fixtureThemes().map((theme) => ({
    id: theme.id,
    label: theme.label,
    description: theme.description,
  }));

const mountField = (
  selectedId: string,
  loading = false,
  themes: readonly ThemeOptionView[] = themeOptions(),
) => mount(ThemeField, { props: { themes, selectedId, loading } });

describe("ThemeField", () => {
  it("is a select labelled Theme listing the themes in API order", () => {
    const select = selectLabelled(rootElement(mountField("default")), "Theme");
    expect(select.disabled).toBe(false);
    expect(optionLabels(select)).toEqual(["Default", "Corporate", "Academic", "Technical"]);
  });

  it("selects the current theme", () => {
    expect(selectedLabel(selectLabelled(rootElement(mountField("corporate")), "Theme"))).toBe(
      "Corporate",
    );
  });

  it("shows the description of the selected theme under the field and links it", () => {
    const wrapper = mountField("corporate");
    const select = selectLabelled(rootElement(wrapper), "Theme");
    expect(describedByText(rootElement(wrapper), select)).toBe(CORPORATE_DESCRIPTION);
    expect(wrapper.get("p").classes()).toContain("text-text-muted");
  });

  it("shows no description for a theme without one", () => {
    const themes = [{ id: "plain", label: "Plain", description: null }];
    const wrapper = mountField("plain", false, themes);
    expect(selectLabelled(rootElement(wrapper), "Theme").hasAttribute("aria-describedby")).toBe(
      false,
    );
    expect(wrapper.find("p").exists()).toBe(false);
  });

  it("shows no description while the selected theme is not listed", () => {
    const wrapper = mountField("retired");
    expect(wrapper.find("p").exists()).toBe(false);
  });

  it("shows a disabled loading placeholder while the themes load", () => {
    const wrapper = mountField("default", true, []);
    const select = selectLabelled(rootElement(wrapper), "Theme");
    expect(select.disabled).toBe(true);
    expect(optionLabels(select)).toEqual(["Loading themes..."]);
    expect(wrapper.find("p").exists()).toBe(false);
  });

  it("emits the chosen theme", async () => {
    const wrapper = mountField("default");
    await wrapper.get("select").setValue("academic");
    expect(wrapper.emitted("update:selectedId")).toEqual([["academic"]]);
  });

  it("shows a chevron on the select", () => {
    expect(mountField("default").get("svg").attributes("aria-hidden")).toBe("true");
  });
});
