import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import DropOverlay from "../../src/components/DropOverlay.vue";

enableAutoUnmount(afterEach);

const mountOverlay = (visible: boolean) =>
  mount(DropOverlay, { attachTo: document.body, props: { visible } });

describe("DropOverlay", () => {
  it("stays hidden while no file is dragged over the editor column", () => {
    expect(mountOverlay(false).isVisible()).toBe(false);
  });

  it("shows the drop instruction with an upload icon inside a dashed border", () => {
    const wrapper = mountOverlay(true);
    expect(wrapper.isVisible()).toBe(true);
    expect(wrapper.text()).toBe("Drop a Markdown file to open it.");
    expect(wrapper.classes()).toContain("border-dashed");
    expect(wrapper.get("svg").attributes("aria-hidden")).toBe("true");
  });

  it("appears and disappears as the drag starts and ends", async () => {
    const wrapper = mountOverlay(false);
    await wrapper.setProps({ visible: true });
    expect(wrapper.isVisible()).toBe(true);
    await wrapper.setProps({ visible: false });
    expect(wrapper.isVisible()).toBe(false);
  });
});
