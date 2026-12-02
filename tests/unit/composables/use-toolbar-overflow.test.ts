import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import { useToolbarOverflow } from "../../../src/composables/use-toolbar-overflow";
import { stubElementWidths, stubResizeObserver } from "../../helpers/unit-dom";

const BUTTON_WIDTH = 50;
const BUTTON_COUNT = 8;

const mountToolbar = (maxHidden: number, attachContainer = true) => {
  const observers = stubResizeObserver();
  const overflows: ReturnType<typeof useToolbarOverflow>[] = [];
  const container = ref<HTMLElement | null>(null);
  const wrapper = mount(
    defineComponent({
      setup() {
        overflows.push(useToolbarOverflow(container, maxHidden));
        return () => (attachContainer ? h("div", { ref: container }) : h("div"));
      },
    }),
    { attachTo: document.body },
  );
  const element = wrapper.get("div").element;
  const hidden = (): number => {
    const overflow = overflows[0];
    if (overflow === undefined) {
      throw new Error("The toolbar host was not set up.");
    }
    return overflow.hiddenCount.value;
  };
  return {
    wrapper,
    element,
    observers,
    container,
    hidden,
    setWidth: (clientWidth: number): void => {
      stubElementWidths(element, () => (BUTTON_COUNT - hidden()) * BUTTON_WIDTH, clientWidth);
    },
  };
};

describe("useToolbarOverflow", () => {
  it("observes the size of the toolbar once mounted", () => {
    const { element, observers, wrapper } = mountToolbar(6);
    expect(observers).toHaveLength(1);
    expect(observers[0]?.observed).toStrictEqual([element]);
    wrapper.unmount();
  });

  it("hides nothing when every button fits", async () => {
    const { observers, setWidth, hidden, wrapper } = mountToolbar(6);
    setWidth(BUTTON_COUNT * BUTTON_WIDTH);
    observers[0]?.trigger();
    await vi.waitFor(() => {
      expect(hidden()).toBe(0);
    });
    wrapper.unmount();
  });

  it("moves buttons into the menu until the toolbar fits", async () => {
    const { observers, setWidth, hidden, wrapper } = mountToolbar(6);
    setWidth(5 * BUTTON_WIDTH);
    observers[0]?.trigger();
    await vi.waitFor(() => {
      expect(hidden()).toBe(3);
    });
    wrapper.unmount();
  });

  it("never hides more than the allowed number of buttons", async () => {
    const { observers, setWidth, hidden, wrapper } = mountToolbar(4);
    setWidth(BUTTON_WIDTH);
    observers[0]?.trigger();
    await vi.waitFor(() => {
      expect(hidden()).toBe(4);
    });
    wrapper.unmount();
  });

  it("measures from scratch when the toolbar grows", async () => {
    const { observers, setWidth, hidden, wrapper } = mountToolbar(6);
    setWidth(4 * BUTTON_WIDTH);
    observers[0]?.trigger();
    await vi.waitFor(() => {
      expect(hidden()).toBe(4);
    });
    setWidth(7 * BUTTON_WIDTH);
    observers[0]?.trigger();
    await vi.waitFor(() => {
      expect(hidden()).toBe(1);
    });
    wrapper.unmount();
  });

  it("measures again when a resize arrives during a measure", async () => {
    const { observers, setWidth, hidden, wrapper } = mountToolbar(6);
    setWidth(4 * BUTTON_WIDTH);
    observers[0]?.trigger();
    setWidth(6 * BUTTON_WIDTH);
    observers[0]?.trigger();
    await vi.waitFor(() => {
      expect(hidden()).toBe(2);
    });
    await nextTick();
    expect(hidden()).toBe(2);
    wrapper.unmount();
  });

  it("skips the measure when the toolbar element is gone", async () => {
    const { container, observers, setWidth, hidden, wrapper } = mountToolbar(6);
    setWidth(BUTTON_WIDTH);
    container.value = null;
    observers[0]?.trigger();
    await nextTick();
    await nextTick();
    expect(hidden()).toBe(0);
    wrapper.unmount();
  });

  it("disconnects the observer once unmounted", () => {
    const { observers, wrapper } = mountToolbar(6);
    wrapper.unmount();
    expect(observers[0]?.disconnected).toBe(true);
  });

  it("observes nothing when the toolbar element is missing", () => {
    const { observers, wrapper } = mountToolbar(6, false);
    expect(observers).toHaveLength(0);
    wrapper.unmount();
  });
});
