import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { h } from "vue";
import BaseDialog from "../../src/components/BaseDialog.vue";
import { buttonNames, rootElement } from "../helpers/component-queries";

enableAutoUnmount(afterEach);

let opener: HTMLButtonElement = document.createElement("button");

const mountDialog = (options: { open?: boolean; wide?: boolean; withActions?: boolean } = {}) =>
  mount(BaseDialog, {
    attachTo: document.body,
    props: {
      open: options.open ?? false,
      title: "Open a URL",
      ...(options.wide === undefined ? {} : { wide: options.wide }),
    },
    slots: {
      default: () => h("input", { type: "text", "aria-label": "URL" }),
      ...(options.withActions === true
        ? { actions: () => h("button", { type: "button" }, "Cancel") }
        : {}),
    },
  });

const dialogElement = (wrapper: ReturnType<typeof mountDialog>): HTMLDialogElement => {
  const element = rootElement(wrapper);
  if (!(element instanceof HTMLDialogElement)) {
    throw new Error("BaseDialog renders no dialog element");
  }
  return element;
};

const openFromOpener = async (wrapper: ReturnType<typeof mountDialog>): Promise<void> => {
  opener.focus();
  await wrapper.setProps({ open: true });
  wrapper.get("input").element.focus();
};

describe("BaseDialog", () => {
  beforeEach(() => {
    opener = document.createElement("button");
    opener.textContent = "Open URL";
    document.body.append(opener);
  });

  afterEach(() => {
    opener.remove();
  });

  it("opens as a modal titled by its heading, with a close control", async () => {
    const wrapper = mountDialog();
    await openFromOpener(wrapper);
    const dialog = dialogElement(wrapper);
    expect(dialog.open).toBe(true);
    const titleId = dialog.getAttribute("aria-labelledby") ?? "missing";
    expect(wrapper.get(`[id="${titleId}"]`).text()).toBe("Open a URL");
    expect(buttonNames(dialog)).toEqual(["Close"]);
  });

  it("opens on mount when it starts open", () => {
    expect(dialogElement(mountDialog({ open: true })).open).toBe(true);
  });

  it("has no action bar without actions", () => {
    const dialog = dialogElement(mountDialog({ open: true }));
    expect(dialog.children).toHaveLength(2);
    expect(dialog.lastElementChild?.querySelector("input")).not.toBeNull();
  });

  it("shows its actions in a bar after the content", () => {
    const dialog = dialogElement(mountDialog({ open: true, withActions: true }));
    expect(dialog.children).toHaveLength(3);
    expect(buttonNames(dialog)).toEqual(["Close", "Cancel"]);
    expect(dialog.lastElementChild?.textContent).toBe("Cancel");
  });

  it("is wider when asked", () => {
    expect(mountDialog({ wide: true }).classes()).toContain("max-w-2xl");
    expect(mountDialog().classes()).toContain("max-w-lg");
  });

  it("asks to close from the close control", async () => {
    const wrapper = mountDialog({ open: true });
    await wrapper.get('button[aria-label="Close"]').trigger("click");
    expect(wrapper.emitted("close")).toHaveLength(1);
  });

  it("asks to close on Escape and leaves the closing to its parent", () => {
    const wrapper = mountDialog({ open: true });
    const event = new Event("cancel", { cancelable: true });
    dialogElement(wrapper).dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(wrapper.emitted("close")).toHaveLength(1);
    expect(dialogElement(wrapper).open).toBe(true);
  });

  it("returns the focus to the element that opened it", async () => {
    const wrapper = mountDialog();
    await openFromOpener(wrapper);
    await wrapper.setProps({ open: false });
    expect(dialogElement(wrapper).open).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  it("returns the focus to the opener when focus fell back to the page", async () => {
    const wrapper = mountDialog();
    await openFromOpener(wrapper);
    wrapper.get("input").element.blur();
    await wrapper.setProps({ open: false });
    expect(document.activeElement).toBe(opener);
  });

  it("leaves the focus where the closing action moved it outside the dialog", async () => {
    const editor = document.createElement("textarea");
    document.body.append(editor);
    const wrapper = mountDialog();
    await openFromOpener(wrapper);
    editor.focus();
    await wrapper.setProps({ open: false });
    expect(document.activeElement).toBe(editor);
    editor.remove();
  });

  it("does not restore the focus to an opener removed from the page", async () => {
    const wrapper = mountDialog();
    await openFromOpener(wrapper);
    opener.remove();
    await wrapper.setProps({ open: false });
    expect(document.activeElement).not.toBe(opener);
  });

  it("does not restore the focus when nothing was focused at opening", async () => {
    const wrapper = mountDialog();
    opener.focus();
    opener.blur();
    await wrapper.setProps({ open: true });
    await wrapper.setProps({ open: false });
    expect(document.activeElement).toBe(document.body);
  });

  it("closes and returns the focus when removed while open", async () => {
    const wrapper = mountDialog();
    await openFromOpener(wrapper);
    const dialog = dialogElement(wrapper);
    wrapper.unmount();
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  it("stays closed when removed while closed", () => {
    const wrapper = mountDialog();
    const dialog = dialogElement(wrapper);
    wrapper.unmount();
    expect(dialog.open).toBe(false);
  });
});
