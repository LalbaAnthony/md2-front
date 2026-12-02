import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import NotFoundView from "../../src/views/NotFoundView.vue";
import { memoryRouter } from "../helpers/component-router";

enableAutoUnmount(afterEach);

describe("NotFoundView", () => {
  it("is headed Page not found, focusable for route changes", async () => {
    const router = await memoryRouter("/missing");
    const wrapper = mount(NotFoundView, { global: { plugins: [router] } });
    const heading = wrapper.get("h1");
    expect(heading.text()).toBe("Page not found");
    expect(heading.attributes("tabindex")).toBe("-1");
    expect(wrapper.findAll("h1")).toHaveLength(1);
  });

  it("says that no page exists and links to the converter", async () => {
    const router = await memoryRouter("/missing");
    const wrapper = mount(NotFoundView, { global: { plugins: [router] } });
    expect(wrapper.text()).toContain("No page exists at this address.");
    const link = wrapper.get("a");
    expect(link.text()).toBe("Go to the converter");
    expect(link.attributes("href")).toBe("/");
    await link.trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/");
  });
});
