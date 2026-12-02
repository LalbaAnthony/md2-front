import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import PrivacyView from "../../src/views/PrivacyView.vue";
import { headingTexts, rootElement } from "../helpers/component-queries";

describe("PrivacyView", () => {
  it("is headed Privacy, focusable for route changes", () => {
    const wrapper = mount(PrivacyView);
    const heading = wrapper.get("h1");
    expect(heading.text()).toBe("Privacy");
    expect(heading.attributes("tabindex")).toBe("-1");
    expect(wrapper.findAll("h1")).toHaveLength(1);
  });

  it("covers each fact of the privacy notice in its own section", () => {
    expect(headingTexts(rootElement(mount(PrivacyView)), "h2")).toEqual([
      "What this website does not do",
      "What your browser stores",
      "What happens when you convert",
      "What happens when you open a URL",
      "Your rights",
    ]);
  });

  it.each([
    "This website sets no cookie, runs no analytics and loads no third-party script.",
    "Your browser stores the current document, the settings and the appearance in its own local storage, on your device only.",
    "The Reset button, or clearing the data of this website in your browser, removes them.",
    "Converting sends the document and the settings over HTTPS to md2-api.dev-it.app, which converts the document in memory and returns the file.",
    "The service never writes the document to disk and never logs its content.",
    "For each conversion, the service logs a request identifier, the theme, the format, the sizes, the durations, the number of warnings, and your IP address, which is used for rate limiting.",
    "These logs are kept for [RETENTION PERIOD].",
    "Opening a URL makes your browser contact the host of that URL directly. That host sees your IP address.",
    "Controller: [CONTROLLER]",
    "Contact for data rights: [CONTACT EMAIL]",
  ])("states: %s", (sentence) => {
    const text = mount(PrivacyView).text().replace(/\s+/g, " ");
    expect(text).toContain(sentence);
  });
});
