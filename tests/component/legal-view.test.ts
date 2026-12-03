import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import LegalView from "../../src/views/LegalView.vue";
import { headingTexts, rootElement } from "../helpers/component-queries";

const pageText = (): string => mount(LegalView).text().replace(/\s+/g, " ");

describe("LegalView", () => {
  it("is headed Legal notice, focusable for route changes", () => {
    const wrapper = mount(LegalView);
    const heading = wrapper.get("h1");
    expect(heading.text()).toBe("Legal notice");
    expect(heading.attributes("tabindex")).toBe("-1");
    expect(wrapper.findAll("h1")).toHaveLength(1);
  });

  it("cites article 1-1 of the LCEN (ADR 0003)", () => {
    expect(pageText()).toContain(
      "This notice is published under article 1-1 of the French law for confidence in the digital economy (LCEN).",
    );
  });

  it("names the publisher, the publication director and the host, in this order", () => {
    expect(headingTexts(rootElement(mount(LegalView)), "h2")).toEqual([
      "Publisher",
      "Publication director",
      "Host",
    ]);
  });

  it("names the publisher without home address or phone, as a non-professional (ADR 0003)", () => {
    const text = pageText();
    for (const line of [
      "Anthony Lalba",
      "Private individual, publishing on a non-professional basis. As allowed by article 1-1, II of the LCEN, the home address and phone number of the publisher are not published; they have been given to the host.",
      "Contact: anthony.lalba@proton.me",
    ]) {
      expect(text).toContain(line);
    }
  });

  it("names Hostinger International Ltd as the host, reachable by email (ADR 0003)", () => {
    const text = pageText();
    for (const line of [
      "md2.dev-it.app and md2-api.dev-it.app are hosted by:",
      "Hostinger International Ltd",
      "61 Lordou Vironos Street, 6023 Larnaca, Cyprus",
      "Contact: compliance@hostinger.com",
    ]) {
      expect(text).toContain(line);
    }
  });

  it("holds no placeholder", () => {
    expect(pageText()).not.toMatch(/\[[A-Z ]+\]/);
  });
});
