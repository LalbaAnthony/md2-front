import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";
import BaseTooltip from "../../src/components/BaseTooltip.vue";
import type { BaseTooltipSlotProps } from "../../src/types/ui";

enableAutoUnmount(afterEach);

const mountTooltip = (shortcut: string | null) =>
  mount(BaseTooltip, {
    attachTo: document.body,
    props: { label: "Bold", shortcut },
    slots: {
      default: (slotProps: BaseTooltipSlotProps) =>
        h("button", {
          type: "button",
          "aria-label": "Bold",
          "aria-describedby": slotProps.describedBy,
        }),
    },
  });

const tooltip = (wrapper: ReturnType<typeof mountTooltip>) => wrapper.get('[role="tooltip"]');

describe("BaseTooltip", () => {
  it("is hidden at rest", () => {
    expect(tooltip(mountTooltip("Ctrl+B")).isVisible()).toBe(false);
  });

  it("shows the name and the shortcut on hover, and hides when the pointer leaves", async () => {
    const wrapper = mountTooltip("Ctrl+B");
    await wrapper.trigger("pointerenter");
    expect(tooltip(wrapper).isVisible()).toBe(true);
    expect(tooltip(wrapper).get("span").text()).toBe("Bold");
    expect(tooltip(wrapper).get("kbd").text()).toBe("Ctrl+B");
    await wrapper.trigger("pointerleave");
    expect(tooltip(wrapper).isVisible()).toBe(false);
  });

  it("shows on keyboard focus and hides when the focus leaves", async () => {
    const wrapper = mountTooltip("Ctrl+B");
    wrapper.get("button").element.focus();
    await nextTick();
    expect(tooltip(wrapper).isVisible()).toBe(true);
    wrapper.get("button").element.blur();
    await nextTick();
    expect(tooltip(wrapper).isVisible()).toBe(false);
  });

  it("describes the control with the shortcut, the name staying on the control", () => {
    const wrapper = mountTooltip("Ctrl+B");
    const button = wrapper.get("button");
    expect(button.attributes("aria-describedby")).toBe(tooltip(wrapper).attributes("id"));
    expect(tooltip(wrapper).get("span").attributes("aria-hidden")).toBe("true");
  });

  it("shows only the name and describes nothing without a shortcut", async () => {
    const wrapper = mountTooltip(null);
    expect(wrapper.get("button").attributes("aria-describedby")).toBeUndefined();
    await wrapper.trigger("pointerenter");
    expect(tooltip(wrapper).text()).toBe("Bold");
    expect(tooltip(wrapper).find("kbd").exists()).toBe(false);
  });

  it("is dismissed with Escape without the key reaching the surroundings", async () => {
    const wrapper = mountTooltip("Ctrl+B");
    const outside = vi.fn();
    document.body.addEventListener("keydown", outside);
    await wrapper.trigger("pointerenter");
    await wrapper.get("button").trigger("keydown", { key: "Escape" });
    expect(tooltip(wrapper).isVisible()).toBe(false);
    expect(outside).not.toHaveBeenCalled();
    document.body.removeEventListener("keydown", outside);
  });

  it("lets Escape through while hidden", async () => {
    const wrapper = mountTooltip("Ctrl+B");
    const outside = vi.fn();
    document.body.addEventListener("keydown", outside);
    await wrapper.get("button").trigger("keydown", { key: "Escape" });
    expect(outside).toHaveBeenCalledTimes(1);
    document.body.removeEventListener("keydown", outside);
  });

  it("stays visible on other keys", async () => {
    const wrapper = mountTooltip("Ctrl+B");
    await wrapper.trigger("pointerenter");
    await wrapper.get("button").trigger("keydown", { key: "Enter" });
    expect(tooltip(wrapper).isVisible()).toBe(true);
  });
});
