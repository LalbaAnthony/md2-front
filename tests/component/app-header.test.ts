import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import AppHeader from "../../src/components/AppHeader.vue";
import { freshPinia, freshStorage, stubMatchMedia } from "../helpers/component-dom";
import { memoryRouter } from "../helpers/component-router";
import { normalizedText, selectLabelled, rootElement } from "../helpers/component-queries";

enableAutoUnmount(afterEach);

const TAGLINE = "Convert Markdown into styled Word documents.";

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

  it("makes the md2 wordmark the focusable h1 of the converter", async () => {
    const { wrapper } = await mountHeader("/");
    const heading = wrapper.get("h1");
    expect(heading.text()).toBe("md2");
    expect(heading.attributes("tabindex")).toBe("-1");
    expect(wrapper.find("a").exists()).toBe(false);
  });

  it.each(["/legal", "/privacy", "/missing"])(
    "turns the wordmark into a link to the converter on %s",
    async (path) => {
      const { wrapper } = await mountHeader(path);
      expect(wrapper.find("h1").exists()).toBe(false);
      const link = wrapper.get("a");
      expect(normalizedText(link.element)).toBe("md2");
      expect(link.attributes("href")).toBe("/");
    },
  );

  it("switches the wordmark when the route changes", async () => {
    const { router, wrapper } = await mountHeader("/");
    await router.push("/privacy");
    await flushPromises();
    expect(wrapper.find("h1").exists()).toBe(false);
    await router.push("/");
    await flushPromises();
    expect(wrapper.get("h1").text()).toBe("md2");
  });

  it("shows the tagline and the appearance field", async () => {
    const { wrapper } = await mountHeader("/");
    expect(rootElement(wrapper).tagName).toBe("HEADER");
    expect(wrapper.text()).toContain(TAGLINE);
    expect(selectLabelled(rootElement(wrapper), "Appearance")).toBeInstanceOf(HTMLSelectElement);
  });
});
