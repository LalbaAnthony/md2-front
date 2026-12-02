import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { defineComponent, h, ref } from "vue";
import { useDropZone } from "../../../src/composables/use-drop-zone";
import { dragEvent } from "../../helpers/unit-dom";

const mountDropZone = (attachTarget = true) => {
  const onDrop = vi.fn<(files: readonly File[]) => void>();
  const zones: ReturnType<typeof useDropZone>[] = [];
  const target = ref<HTMLElement | null>(null);
  const wrapper = mount(
    defineComponent({
      setup() {
        zones.push(useDropZone(target, { onDrop }));
        return () => (attachTarget ? h("div", { ref: target }) : h("div"));
      },
    }),
    { attachTo: document.body },
  );
  const dragging = (): boolean => {
    const zone = zones[0];
    if (zone === undefined) {
      throw new Error("The drop zone host was not set up.");
    }
    return zone.dragging.value;
  };
  return { wrapper, element: wrapper.get("div").element, onDrop, dragging };
};

const markdownFile = new File(["# Dropped"], "dropped.md");

describe("useDropZone", () => {
  it("shows the overlay while files are dragged over the target", () => {
    const { element, dragging, wrapper } = mountDropZone();
    const enter = dragEvent("dragenter", [markdownFile]);
    element.dispatchEvent(enter);
    expect(dragging()).toBe(true);
    expect(enter.defaultPrevented).toBe(true);
    wrapper.unmount();
  });

  it("keeps the overlay while the drag moves over children", () => {
    const { element, dragging, wrapper } = mountDropZone();
    element.dispatchEvent(dragEvent("dragenter", [markdownFile]));
    element.dispatchEvent(dragEvent("dragenter", [markdownFile]));
    element.dispatchEvent(dragEvent("dragleave", [markdownFile]));
    expect(dragging()).toBe(true);
    element.dispatchEvent(dragEvent("dragleave", [markdownFile]));
    expect(dragging()).toBe(false);
    wrapper.unmount();
  });

  it("never counts below zero", () => {
    const { element, dragging, wrapper } = mountDropZone();
    element.dispatchEvent(dragEvent("dragleave", [markdownFile]));
    element.dispatchEvent(dragEvent("dragenter", [markdownFile]));
    expect(dragging()).toBe(true);
    wrapper.unmount();
  });

  it("accepts the drag as a copy", () => {
    const { element, wrapper } = mountDropZone();
    const over = dragEvent("dragover", [markdownFile]);
    element.dispatchEvent(over);
    expect(over.defaultPrevented).toBe(true);
    expect(over.dataTransfer?.dropEffect).toBe("copy");
    wrapper.unmount();
  });

  it("hands the dropped files over and hides the overlay", () => {
    const { element, dragging, onDrop, wrapper } = mountDropZone();
    element.dispatchEvent(dragEvent("dragenter", [markdownFile]));
    element.dispatchEvent(dragEvent("dragenter", [markdownFile]));
    const drop = dragEvent("drop", [markdownFile]);
    element.dispatchEvent(drop);
    expect(drop.defaultPrevented).toBe(true);
    expect(dragging()).toBe(false);
    expect(onDrop.mock.calls).toStrictEqual([[[markdownFile]]]);
    element.dispatchEvent(dragEvent("dragenter", [markdownFile]));
    element.dispatchEvent(dragEvent("dragleave", [markdownFile]));
    expect(dragging()).toBe(false);
    wrapper.unmount();
  });

  it.each(["dragenter", "dragover", "dragleave", "drop"])(
    "ignores a %s that carries no file",
    (type) => {
      const { element, dragging, onDrop, wrapper } = mountDropZone();
      const event = dragEvent(type, [], ["text/plain"]);
      element.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
      expect(dragging()).toBe(false);
      expect(onDrop).not.toHaveBeenCalled();
      wrapper.unmount();
    },
  );

  it("ignores a drag event without data transfer", () => {
    const { element, dragging, wrapper } = mountDropZone();
    const event = new DragEvent("dragenter", { bubbles: true, cancelable: true });
    element.dispatchEvent(event);
    expect(dragging()).toBe(false);
    expect(event.defaultPrevented).toBe(false);
    wrapper.unmount();
  });

  it("stops listening once unmounted", () => {
    const { element, dragging, onDrop, wrapper } = mountDropZone();
    wrapper.unmount();
    element.dispatchEvent(dragEvent("dragenter", [markdownFile]));
    element.dispatchEvent(dragEvent("drop", [markdownFile]));
    expect(dragging()).toBe(false);
    expect(onDrop).not.toHaveBeenCalled();
  });

  it("does nothing when the target element is missing", () => {
    const { element, dragging, onDrop, wrapper } = mountDropZone(false);
    element.dispatchEvent(dragEvent("dragenter", [markdownFile]));
    element.dispatchEvent(dragEvent("drop", [markdownFile]));
    expect(dragging()).toBe(false);
    expect(onDrop).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});
