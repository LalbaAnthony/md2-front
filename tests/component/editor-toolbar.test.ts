import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import EditorToolbar from "../../src/components/EditorToolbar.vue";
import type { ToolbarButtonCase } from "../types/component";
import {
  emulatePopover,
  rect,
  resize,
  stubElementWidths,
  stubResizeObserver,
} from "../helpers/component-dom";
import {
  accessibleName,
  buttonNamed,
  elementById,
  normalizedText,
  rootElement,
} from "../helpers/component-queries";

enableAutoUnmount(afterEach);

const BUTTON_WIDTH_PX = 50;

const TOOLBAR_BUTTONS: readonly ToolbarButtonCase[] = [
  { name: "Bold", action: "bold" },
  { name: "Italic", action: "italic" },
  { name: "Inline code", action: "inlineCode" },
  { name: "Link", action: "link" },
  { name: "Heading", action: "heading" },
  { name: "List", action: "bulletList" },
  { name: "Numbered list", action: "numberedList" },
  { name: "Code block", action: "codeBlock" },
  { name: "Table", action: "table" },
  { name: "Callout", action: "callout" },
  { name: "Page break", action: "pageBreak" },
  { name: "Table of contents", action: "tableOfContents" },
  { name: "Open file", action: "openFile" },
  { name: "Open URL", action: "openUrl" },
  { name: "Syntax", action: "syntax" },
  { name: "Reset", action: "reset" },
];

const ICON_ONLY_NAMES: readonly string[] = ["Bold", "Italic", "Inline code", "Link"];

const mountToolbar = () => mount(EditorToolbar, { attachTo: document.body });

const toolbarItems = (wrapper: ReturnType<typeof mountToolbar>): HTMLElement[] =>
  Array.from(rootElement(wrapper).querySelectorAll("[data-toolbar-item]")).filter(
    (item) => item instanceof HTMLElement,
  );

const itemNames = (wrapper: ReturnType<typeof mountToolbar>): string[] =>
  toolbarItems(wrapper).map(accessibleName);

const tabStops = (wrapper: ReturnType<typeof mountToolbar>): string[] =>
  toolbarItems(wrapper)
    .filter((item) => item.getAttribute("tabindex") === "0")
    .map(accessibleName);

const focusedName = (): string =>
  document.activeElement === null ? "" : accessibleName(document.activeElement);

const formattingGroup = (wrapper: ReturnType<typeof mountToolbar>): HTMLElement => {
  const group = rootElement(wrapper).firstElementChild;
  if (!(group instanceof HTMLElement)) {
    throw new Error("The toolbar has no formatting group.");
  }
  return group;
};

const fitButtons = async (
  wrapper: ReturnType<typeof mountToolbar>,
  buttonsThatFit: number,
): Promise<void> => {
  const group = formattingGroup(wrapper);
  stubElementWidths(
    group,
    () => group.querySelectorAll("[data-toolbar-item]").length * BUTTON_WIDTH_PX,
    () => buttonsThatFit * BUTTON_WIDTH_PX,
  );
  resize(group);
  await flushPromises();
};

const menuOf = (wrapper: ReturnType<typeof mountToolbar>): HTMLElement =>
  elementById(
    rootElement(wrapper),
    buttonNamed(rootElement(wrapper), "More actions").attributes("aria-controls") ?? "missing",
  );

const menuItemNames = (wrapper: ReturnType<typeof mountToolbar>): string[] =>
  Array.from(menuOf(wrapper).querySelectorAll("button span"), normalizedText);

const press = async (key: string): Promise<KeyboardEvent> => {
  const target = document.activeElement;
  if (target === null) {
    throw new Error("Nothing has the focus.");
  }
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  await flushPromises();
  return event;
};

describe("EditorToolbar", () => {
  beforeEach(() => {
    stubResizeObserver();
  });

  it("is a toolbar named Editor", () => {
    const toolbar = mountToolbar();
    expect(toolbar.attributes("role")).toBe("toolbar");
    expect(toolbar.attributes("aria-label")).toBe("Editor");
  });

  it("shows every action in the order of the specification while it fits", () => {
    expect(itemNames(mountToolbar())).toEqual(TOOLBAR_BUTTONS.map((button) => button.name));
  });

  it("renders the four formatting buttons as icons named by aria-label", () => {
    const wrapper = mountToolbar();
    for (const name of ICON_ONLY_NAMES) {
      const button = buttonNamed(rootElement(wrapper), name);
      expect(button.attributes("aria-label")).toBe(name);
      expect(normalizedText(button.element)).toBe("");
      expect(button.get("svg").attributes("aria-hidden")).toBe("true");
    }
  });

  it("renders every other button with its icon and visible label", () => {
    const wrapper = mountToolbar();
    for (const { name } of TOOLBAR_BUTTONS.filter(
      (button) => !ICON_ONLY_NAMES.includes(button.name),
    )) {
      const button = buttonNamed(rootElement(wrapper), name);
      expect(button.attributes("aria-label")).toBeUndefined();
      expect(button.text()).toBe(name);
      expect(button.find("svg").exists()).toBe(true);
    }
  });

  it.each(TOOLBAR_BUTTONS)("emits $action from the $name button", async ({ name, action }) => {
    const wrapper = mountToolbar();
    await buttonNamed(rootElement(wrapper), name).trigger("click");
    expect(wrapper.emitted("action")).toEqual([[action]]);
  });

  it("has one tab stop, on Bold at first", () => {
    expect(tabStops(mountToolbar())).toEqual(["Bold"]);
  });

  it("moves the focus and the tab stop with the arrow keys", async () => {
    const wrapper = mountToolbar();
    buttonNamed(rootElement(wrapper), "Bold").element.focus();
    const event = await press("ArrowRight");
    expect(event.defaultPrevented).toBe(true);
    expect(focusedName()).toBe("Italic");
    expect(tabStops(wrapper)).toEqual(["Italic"]);
    await press("ArrowRight");
    expect(focusedName()).toBe("Inline code");
    await press("ArrowLeft");
    expect(focusedName()).toBe("Italic");
  });

  it("wraps around at both ends", async () => {
    const wrapper = mountToolbar();
    buttonNamed(rootElement(wrapper), "Bold").element.focus();
    await press("ArrowLeft");
    expect(focusedName()).toBe("Reset");
    await press("ArrowRight");
    expect(focusedName()).toBe("Bold");
  });

  it("jumps to the ends with Home and End", async () => {
    const wrapper = mountToolbar();
    buttonNamed(rootElement(wrapper), "Table").element.focus();
    await press("End");
    expect(focusedName()).toBe("Reset");
    await press("Home");
    expect(focusedName()).toBe("Bold");
    expect(tabStops(wrapper)).toEqual(["Bold"]);
  });

  it("keeps the tab stop on the button that received the focus", async () => {
    const wrapper = mountToolbar();
    buttonNamed(rootElement(wrapper), "Syntax").element.focus();
    await flushPromises();
    expect(tabStops(wrapper)).toEqual(["Syntax"]);
  });

  it("leaves other keys to the focused button", async () => {
    const wrapper = mountToolbar();
    buttonNamed(rootElement(wrapper), "Heading").element.focus();
    const event = await press("a");
    expect(event.defaultPrevented).toBe(false);
    expect(focusedName()).toBe("Heading");
  });

  it("gives each icon-only button a tooltip with its name and shortcut", async () => {
    const wrapper = mountToolbar();
    const bold = buttonNamed(rootElement(wrapper), "Bold");
    expect(bold.attributes("aria-keyshortcuts")).toBe("Control+B");
    const tooltip = elementById(
      rootElement(wrapper),
      bold.attributes("aria-describedby") ?? "missing",
    );
    expect(tooltip.getAttribute("role")).toBe("tooltip");
    expect(tooltip.querySelector("span")?.textContent).toBe("Bold");
    expect(tooltip.querySelector("kbd")?.textContent).toBe("Ctrl+B");
    bold.element.focus();
    await flushPromises();
    expect(tooltip.style.display).toBe("");
  });

  it("names the shortcuts of Italic and Link", () => {
    const wrapper = mountToolbar();
    expect(buttonNamed(rootElement(wrapper), "Italic").attributes("aria-keyshortcuts")).toBe(
      "Control+I",
    );
    expect(buttonNamed(rootElement(wrapper), "Link").attributes("aria-keyshortcuts")).toBe(
      "Control+K",
    );
  });

  it("gives Inline code a tooltip with its name only", () => {
    const wrapper = mountToolbar();
    const inlineCode = buttonNamed(rootElement(wrapper), "Inline code");
    expect(inlineCode.attributes("aria-keyshortcuts")).toBeUndefined();
    expect(inlineCode.attributes("aria-describedby")).toBeUndefined();
    const tooltip = inlineCode.element.parentElement?.querySelector('[role="tooltip"]');
    expect(tooltip?.textContent).toBe("Inline code");
  });

  it("shows no tooltip on buttons with a visible label", () => {
    expect(mountToolbar().findAll('[role="tooltip"]')).toHaveLength(ICON_ONLY_NAMES.length);
  });

  it("names the shortcuts with Cmd and Meta on Apple platforms", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15",
    );
    const wrapper = mountToolbar();
    const bold = buttonNamed(rootElement(wrapper), "Bold");
    expect(bold.attributes("aria-keyshortcuts")).toBe("Meta+B");
    const tooltip = elementById(
      rootElement(wrapper),
      bold.attributes("aria-describedby") ?? "missing",
    );
    expect(tooltip.querySelector("kbd")?.textContent).toBe("Cmd+B");
  });

  describe("overflow", () => {
    it("moves the last formatting actions into a More actions menu", async () => {
      const wrapper = mountToolbar();
      await fitButtons(wrapper, 10);
      expect(itemNames(wrapper)).toEqual([
        "Bold",
        "Italic",
        "Inline code",
        "Link",
        "Heading",
        "List",
        "Numbered list",
        "Code block",
        "Table",
        "More actions",
        "Open file",
        "Open URL",
        "Syntax",
        "Reset",
      ]);
      expect(menuItemNames(wrapper)).toEqual(["Callout", "Page break", "Table of contents"]);
    });

    it("opens the menu from its three dots button", async () => {
      const wrapper = mountToolbar();
      await fitButtons(wrapper, 10);
      const more = buttonNamed(rootElement(wrapper), "More actions");
      const menu = menuOf(wrapper);
      expect(more.attributes("popovertarget")).toBe(menu.id);
      expect(menu.getAttribute("popover")).toBe("auto");
      expect(more.get("svg").attributes("aria-hidden")).toBe("true");
    });

    it("moves every formatting action into the menu, document actions staying visible", async () => {
      const wrapper = mountToolbar();
      await fitButtons(wrapper, 1);
      expect(itemNames(wrapper)).toEqual([
        "More actions",
        "Open file",
        "Open URL",
        "Syntax",
        "Reset",
      ]);
      expect(menuItemNames(wrapper)).toEqual(
        TOOLBAR_BUTTONS.slice(0, 12).map((button) => button.name),
      );
    });

    it("shows the shortcut of an action in the menu", async () => {
      const wrapper = mountToolbar();
      await fitButtons(wrapper, 1);
      const bold = buttonNamed(menuOf(wrapper), "Bold");
      expect(bold.attributes("aria-keyshortcuts")).toBe("Control+B");
      expect(bold.get("kbd").text()).toBe("Ctrl+B");
      expect(bold.get("kbd").attributes("aria-hidden")).toBe("true");
      expect(buttonNamed(menuOf(wrapper), "Heading").find("kbd").exists()).toBe(false);
    });

    it("brings the actions back when the toolbar widens", async () => {
      const wrapper = mountToolbar();
      await fitButtons(wrapper, 10);
      await fitButtons(wrapper, 20);
      expect(itemNames(wrapper)).toEqual(TOOLBAR_BUTTONS.map((button) => button.name));
    });

    it("includes the menu button in the arrow key order", async () => {
      const wrapper = mountToolbar();
      await fitButtons(wrapper, 10);
      buttonNamed(rootElement(wrapper), "Table").element.focus();
      await press("ArrowRight");
      expect(focusedName()).toBe("More actions");
      expect(tabStops(wrapper)).toEqual(["More actions"]);
      await press("ArrowRight");
      expect(focusedName()).toBe("Open file");
    });

    it("moves the tab stop to the first button when its button moves into the menu", async () => {
      const wrapper = mountToolbar();
      buttonNamed(rootElement(wrapper), "Table of contents").element.focus();
      await fitButtons(wrapper, 10);
      expect(tabStops(wrapper)).toEqual(["Bold"]);
    });

    it("focuses the first action when the menu opens, placed under its button", async () => {
      const wrapper = mountToolbar();
      await fitButtons(wrapper, 10);
      const more = buttonNamed(rootElement(wrapper), "More actions");
      const menu = menuOf(wrapper);
      vi.spyOn(more.element, "getBoundingClientRect").mockReturnValue(rect(260, 0, 40, 40));
      vi.spyOn(menu, "getBoundingClientRect").mockReturnValue(rect(0, 0, 224, 120));
      const popover = emulatePopover(more.element, menu);
      await more.trigger("click");
      await flushPromises();
      expect(popover.isOpen()).toBe(true);
      expect(focusedName()).toBe("Callout");
      expect(menu.style.top).toBe("44px");
      expect(menu.style.left).toBe("76px");
    });

    it("keeps the menu inside the viewport", async () => {
      const wrapper = mountToolbar();
      await fitButtons(wrapper, 10);
      const more = buttonNamed(rootElement(wrapper), "More actions");
      const menu = menuOf(wrapper);
      vi.spyOn(more.element, "getBoundingClientRect").mockReturnValue(rect(0, 10, 40, 40));
      vi.spyOn(menu, "getBoundingClientRect").mockReturnValue(rect(0, 0, 224, 120));
      emulatePopover(more.element, menu);
      await more.trigger("click");
      await flushPromises();
      expect(menu.style.top).toBe("54px");
      expect(menu.style.left).toBe("8px");
    });

    it("runs a menu action and closes the menu", async () => {
      const wrapper = mountToolbar();
      await fitButtons(wrapper, 10);
      const more = buttonNamed(rootElement(wrapper), "More actions");
      const popover = emulatePopover(more.element, menuOf(wrapper));
      await more.trigger("click");
      await flushPromises();
      await buttonNamed(menuOf(wrapper), "Page break").trigger("click");
      expect(popover.isOpen()).toBe(false);
      expect(wrapper.emitted("action")).toEqual([["pageBreak"]]);
    });

    it("leaves the focus alone when the menu closes", async () => {
      const wrapper = mountToolbar();
      await fitButtons(wrapper, 10);
      const more = buttonNamed(rootElement(wrapper), "More actions");
      const popover = emulatePopover(more.element, menuOf(wrapper));
      await more.trigger("click");
      await flushPromises();
      more.element.focus();
      await more.trigger("click");
      await flushPromises();
      expect(popover.isOpen()).toBe(false);
      expect(focusedName()).toBe("More actions");
    });

    it("does not move the toolbar focus on arrow keys inside the menu", async () => {
      const wrapper = mountToolbar();
      await fitButtons(wrapper, 10);
      const more = buttonNamed(rootElement(wrapper), "More actions");
      emulatePopover(more.element, menuOf(wrapper));
      await more.trigger("click");
      await flushPromises();
      const event = await press("ArrowRight");
      expect(event.defaultPrevented).toBe(false);
      expect(focusedName()).toBe("Callout");
    });
  });
});
