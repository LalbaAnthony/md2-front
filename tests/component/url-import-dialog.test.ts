import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import UrlImportDialog from "../../src/components/UrlImportDialog.vue";
import {
  buttonNamed,
  buttonNames,
  controlLabelled,
  describedByText,
  inputLabelled,
  rootElement,
} from "../helpers/component-queries";

enableAutoUnmount(afterEach);

const README_URL = "https://github.com/owner/repo/blob/main/README.md";
const ERROR_TEXT = "Only https URLs can be opened.";
const URL_LABEL = "URL of a Markdown file";

const mountDialog = (props: { open?: boolean; busy?: boolean; error?: string | null } = {}) =>
  mount(UrlImportDialog, {
    attachTo: document.body,
    props: { open: props.open ?? true, busy: props.busy ?? false, error: props.error ?? null },
  });

const dialogElement = (wrapper: ReturnType<typeof mountDialog>): HTMLDialogElement => {
  const element = rootElement(wrapper);
  if (!(element instanceof HTMLDialogElement)) {
    throw new Error("UrlImportDialog renders no dialog element");
  }
  return element;
};

const urlField = (wrapper: ReturnType<typeof mountDialog>): HTMLInputElement =>
  inputLabelled(rootElement(wrapper), URL_LABEL);

describe("UrlImportDialog", () => {
  it("is a modal titled Open a URL with a URL field, Cancel, Open and the close control", () => {
    const wrapper = mountDialog();
    const dialog = dialogElement(wrapper);
    expect(dialog.open).toBe(true);
    expect(wrapper.get("h2").text()).toBe("Open a URL");
    expect(buttonNames(dialog)).toEqual(["Close", "Cancel", "Open"]);
    const field = urlField(wrapper);
    expect(field.getAttribute("inputmode")).toBe("url");
    expect(field.hasAttribute("autofocus")).toBe(true);
  });

  it("stays closed while not open", () => {
    expect(dialogElement(mountDialog({ open: false })).open).toBe(false);
  });

  it("submits the typed URL with Open", async () => {
    const wrapper = mountDialog();
    await controlLabelled(rootElement(wrapper), URL_LABEL).setValue(README_URL);
    await buttonNamed(rootElement(wrapper), "Open").trigger("click");
    expect(wrapper.emitted("submit")).toEqual([[README_URL]]);
  });

  it("submits the typed URL when the form is submitted, as Enter in the field does", async () => {
    const wrapper = mountDialog();
    await controlLabelled(rootElement(wrapper), URL_LABEL).setValue(README_URL);
    await wrapper.get("form").trigger("submit");
    expect(wrapper.emitted("submit")).toEqual([[README_URL]]);
  });

  it("shows the busy state and submits nothing while opening", async () => {
    const wrapper = mountDialog({ busy: true });
    const open = buttonNamed(rootElement(wrapper), "Opening...");
    expect(open.attributes("aria-busy")).toBe("true");
    await wrapper.get("form").trigger("submit");
    expect(wrapper.emitted("submit")).toBeUndefined();
  });

  it("shows a failure in an alert, linked to the field", () => {
    const wrapper = mountDialog({ error: ERROR_TEXT });
    const field = urlField(wrapper);
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(describedByText(rootElement(wrapper), field)).toBe(ERROR_TEXT);
    expect(wrapper.get('[role="alert"]').text()).toBe(ERROR_TEXT);
  });

  it("keeps the alert region empty without failure", () => {
    const wrapper = mountDialog();
    const field = urlField(wrapper);
    expect(field.hasAttribute("aria-invalid")).toBe(false);
    expect(field.hasAttribute("aria-describedby")).toBe(false);
    expect(wrapper.get('[role="alert"]').text()).toBe("");
  });

  it("clears the field each time it opens", async () => {
    const wrapper = mountDialog();
    await controlLabelled(rootElement(wrapper), URL_LABEL).setValue(README_URL);
    await wrapper.setProps({ open: false });
    expect(urlField(wrapper).value).toBe(README_URL);
    await wrapper.setProps({ open: true });
    expect(urlField(wrapper).value).toBe("");
  });

  it("asks to close from Cancel, the close control and Escape", async () => {
    const wrapper = mountDialog();
    await buttonNamed(rootElement(wrapper), "Cancel").trigger("click");
    await buttonNamed(rootElement(wrapper), "Close").trigger("click");
    await wrapper.trigger("cancel");
    expect(wrapper.emitted("close")).toHaveLength(3);
    expect(wrapper.emitted("submit")).toBeUndefined();
  });
});
