import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import AppFooter from "../../src/components/AppFooter.vue";
import { API_REPOSITORY_URL, FRONT_REPOSITORY_URL, PORTFOLIO_URL } from "../../src/constants";
import { freshPinia, freshStorage, stubMatchMedia } from "../helpers/component-dom";
import { memoryRouter } from "../helpers/component-router";
import { normalizedText, rootElement, selectLabelled } from "../helpers/component-queries";

enableAutoUnmount(afterEach);

const mountFooter = async () => {
  const router = await memoryRouter("/");
  const wrapper = mount(AppFooter, { global: { plugins: [freshPinia(), router] } });
  return { router, wrapper };
};

const linkNamed = (root: Element, name: string): HTMLAnchorElement => {
  const link = Array.from(root.querySelectorAll("a")).find(
    (anchor) => normalizedText(anchor) === name,
  );
  if (link === undefined) {
    throw new Error(`No link is named ${name}.`);
  }
  return link;
};

describe("AppFooter", () => {
  beforeEach(() => {
    freshStorage();
    stubMatchMedia([]);
  });

  it("is a footer holding a navigation landmark labelled Site", async () => {
    const { wrapper } = await mountFooter();
    expect(rootElement(wrapper).tagName).toBe("FOOTER");
    expect(wrapper.get("nav").attributes("aria-label")).toBe("Site");
  });

  it("links to the legal notice and the privacy page", async () => {
    const { wrapper } = await mountFooter();
    expect(linkNamed(rootElement(wrapper), "Legal notice").getAttribute("href")).toBe("/legal");
    expect(linkNamed(rootElement(wrapper), "Privacy").getAttribute("href")).toBe("/privacy");
  });

  it("navigates to the legal notice in the application", async () => {
    const { router, wrapper } = await mountFooter();
    linkNamed(rootElement(wrapper), "Legal notice").click();
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/legal");
  });

  it.each([
    ["Source code of md2-front (opens GitHub)", FRONT_REPOSITORY_URL],
    ["Source code of md2-api (opens GitHub)", API_REPOSITORY_URL],
  ])("links %s to its repository, in a new tab, with the external icon", async (name, url) => {
    const { wrapper } = await mountFooter();
    const link = linkNamed(rootElement(wrapper), name);
    expect(link.getAttribute("href")).toBe(url);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
  });

  it("holds the appearance field outside the Site navigation", async () => {
    const { wrapper } = await mountFooter();
    const select = selectLabelled(rootElement(wrapper), "Appearance");
    expect(select).toBeInstanceOf(HTMLSelectElement);
    expect(select.closest("nav")).toBeNull();
  });

  it("shows the version and the commit of the build", async () => {
    const { wrapper } = await mountFooter();
    expect(wrapper.get("p").text()).toBe("Version 0.1.0 (local)");
  });

  it("credits Anthony Lalba with a link to the portfolio, in a new tab, with the external icon", async () => {
    const { wrapper } = await mountFooter();
    const link = linkNamed(rootElement(wrapper), "Anthony Lalba (opens portfolio)");
    const paragraph = link.closest("p");
    if (paragraph === null) {
      throw new Error("The portfolio link is not inside a paragraph.");
    }
    expect(normalizedText(paragraph)).toBe("Made by Anthony Lalba (opens portfolio)");
    expect(paragraph.closest("nav")).toBeNull();
    expect(link.getAttribute("href")).toBe(PORTFOLIO_URL);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
  });
});
