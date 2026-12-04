import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../../src/App.vue";
import { createAppRouter } from "../../src/router";
import { serveCatalogue } from "../helpers/component-catalogue";
import { freshPinia, freshStorage, stubResizeObserver } from "../helpers/component-dom";
import { installFakeEditor } from "../helpers/component-editor";
import { brandMarkName, rootElement } from "../helpers/component-queries";

vi.mock("../../src/api/client");
vi.mock("../../src/editor/setup");

enableAutoUnmount(afterEach);

const mountApp = async (path: string) => {
  const router = createAppRouter();
  await router.push(path);
  await router.isReady();
  const wrapper = mount(App, {
    attachTo: document.body,
    global: { plugins: [freshPinia(), router] },
  });
  await flushPromises();
  return { router, wrapper };
};

const frame = (wrapper: Awaited<ReturnType<typeof mountApp>>["wrapper"]): Element => {
  const element = wrapper.get("header").element.parentElement;
  if (element === null) {
    throw new Error("The header has no parent.");
  }
  return element;
};

describe("App", () => {
  beforeEach(() => {
    freshStorage();
    stubResizeObserver();
    serveCatalogue();
    installFakeEditor();
  });

  it("frames the converter with the header, the main landmark and the footer", async () => {
    const { wrapper } = await mountApp("/");
    const landmarks = Array.from(
      rootElement(wrapper).querySelectorAll("header, main, footer"),
      (element) => element.tagName,
    );
    expect(landmarks).toEqual(["HEADER", "MAIN", "FOOTER"]);
    expect(wrapper.get("main").find('[role="toolbar"]').exists()).toBe(true);
    expect(wrapper.findAll("h1").map((heading) => brandMarkName(heading.element))).toEqual(["md2"]);
  });

  it("fits the header, the converter and the footer in the viewport height on wide screens", async () => {
    const { wrapper } = await mountApp("/");
    expect(frame(wrapper).classList.contains("lg:h-dvh")).toBe(true);
    expect(wrapper.get("footer").element.parentElement).toBe(frame(wrapper));
    expect(wrapper.get("main").classes()).toContain("lg:min-h-0");
  });

  it.each([
    ["/legal", "Legal notice"],
    ["/privacy", "Privacy"],
    ["/does-not-exist", "Page not found"],
  ])("renders %s in the main landmark with its own h1", async (path, heading) => {
    const { wrapper } = await mountApp(path);
    expect(wrapper.get("main h1").text()).toBe(heading);
    expect(wrapper.findAll("h1")).toHaveLength(1);
    expect(wrapper.get("header a").attributes("href")).toBe("/");
    expect(frame(wrapper).classList.contains("min-h-dvh")).toBe(true);
    expect(frame(wrapper).classList.contains("lg:h-dvh")).toBe(false);
    expect(wrapper.get("main").classes()).toContain("flex-1");
    expect(wrapper.get("main").classes()).not.toContain("lg:min-h-0");
  });

  it("moves between the converter and the other views", async () => {
    const { router, wrapper } = await mountApp("/");
    await wrapper.get('footer a[href="/privacy"]').trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/privacy");
    expect(wrapper.get("main h1").text()).toBe("Privacy");
    await wrapper.get('header a[href="/"]').trigger("click");
    await flushPromises();
    expect(wrapper.get("main").find('[role="toolbar"]').exists()).toBe(true);
  });
});
