import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import AppHeader from "../../src/components/AppHeader.vue";
import { freshPinia, freshStorage, stubMatchMedia } from "../helpers/component-dom";
import { memoryRouter } from "../helpers/component-router";
import {
  brandMarkName,
  normalizedText,
  selectLabelled,
  rootElement,
} from "../helpers/component-queries";

enableAutoUnmount(afterEach);

const mountHeader = async (path: string) => {
  const router = await memoryRouter(path);
  const wrapper = mount(AppHeader, { global: { plugins: [freshPinia(), router] } });
  return { router, wrapper };
};

describe("AppHeader", () => {
  beforeEach(() => {
    freshStorage();
    stubMatchMedia([]);
  });

  it("makes the md2 brand mark the focusable h1 of the converter (ADR 0004)", async () => {
    const { wrapper } = await mountHeader("/");
    const heading = wrapper.get("h1");
    expect(brandMarkName(heading.element)).toBe("md2");
    expect(normalizedText(heading.element)).toBe("");
    expect(heading.attributes("tabindex")).toBe("-1");
    expect(wrapper.find("a").exists()).toBe(false);
  });

  it.each(["/legal", "/privacy", "/missing"])(
    "turns the brand mark into a link to the converter on %s (ADR 0004)",
    async (path) => {
      const { wrapper } = await mountHeader(path);
      expect(wrapper.find("h1").exists()).toBe(false);
      const link = wrapper.get("a");
      expect(brandMarkName(link.element)).toBe("md2");
      expect(link.attributes("href")).toBe("/");
    },
  );

  it("switches the brand mark when the route changes", async () => {
    const { router, wrapper } = await mountHeader("/");
    await router.push("/privacy");
    await flushPromises();
    expect(wrapper.find("h1").exists()).toBe(false);
    await router.push("/");
    await flushPromises();
    expect(brandMarkName(wrapper.get("h1").element)).toBe("md2");
  });

  it("draws the brand mark with the brand tokens (ADR 0004)", async () => {
    const { wrapper } = await mountHeader("/");
    const shapes = Array.from(wrapper.get("h1").element.querySelectorAll("rect, path"), (shape) =>
      shape.getAttribute("class"),
    );
    expect(shapes).toEqual([
      "fill-brand-tile stroke-brand-edge",
      "fill-brand-letter",
      "fill-brand-digit",
    ]);
  });

  it("shows the appearance field and no tagline", async () => {
    const { wrapper } = await mountHeader("/");
    expect(rootElement(wrapper).tagName).toBe("HEADER");
    expect(wrapper.find("p").exists()).toBe(false);
    expect(wrapper.text()).not.toContain("Convert Markdown");
    expect(selectLabelled(rootElement(wrapper), "Appearance")).toBeInstanceOf(HTMLSelectElement);
  });
});
