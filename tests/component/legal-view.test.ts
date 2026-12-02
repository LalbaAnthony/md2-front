import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import LegalView from "../../src/views/LegalView.vue";
import { headingTexts, rootElement } from "../helpers/component-queries";

describe("LegalView", () => {
  it("is headed Legal notice, focusable for route changes", () => {
    const wrapper = mount(LegalView);
    const heading = wrapper.get("h1");
    expect(heading.text()).toBe("Legal notice");
    expect(heading.attributes("tabindex")).toBe("-1");
    expect(wrapper.findAll("h1")).toHaveLength(1);
  });

  it("cites article 6 of the LCEN", () => {
    expect(mount(LegalView).text()).toContain(
      "This notice is published under article 6 of the French law for confidence in the digital economy (LCEN).",
    );
  });

  it("names the publisher, the publication director and the host, in this order", () => {
    const wrapper = mount(LegalView);
    expect(headingTexts(rootElement(wrapper), "h2")).toEqual([
      "Publisher",
      "Publication director",
      "Host",
    ]);
    const text = wrapper.text();
    for (const placeholder of [
      "[PUBLISHER NAME]",
      "[PUBLISHER STATUS AND ADDRESS OR CONTACT]",
      "Contact: [CONTACT EMAIL]",
      "[NAME]",
      "md2.dev-it.app and md2-api.dev-it.app are hosted by:",
      "[HOST NAME]",
      "[HOST ADDRESS]",
      "[HOST PHONE]",
    ]) {
      expect(text).toContain(placeholder);
    }
  });
});
