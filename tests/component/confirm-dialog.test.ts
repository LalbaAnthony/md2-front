import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import ConfirmDialog from "../../src/components/ConfirmDialog.vue";

enableAutoUnmount(afterEach);

const RESET_MESSAGE = "This clears the document and every setting.";

const mountDialog = (open: boolean, danger: boolean) =>
  mount(ConfirmDialog, {
    attachTo: document.body,
    props: {
      open,
      title: "Reset everything?",
      message: RESET_MESSAGE,
      confirmLabel: "Reset",
      danger,
    },
  });

const dialogElement = (wrapper: ReturnType<typeof mountDialog>): HTMLDialogElement => {
  const element = wrapper.get("dialog").element;
  if (!(element instanceof HTMLDialogElement)) {
    throw new Error("ConfirmDialog renders no dialog element");
  }
  return element;
};

const actionButtons = (wrapper: ReturnType<typeof mountDialog>) =>
  wrapper.findAll("button").filter((button) => button.attributes("aria-label") === undefined);

describe("ConfirmDialog", () => {
  it("opens as a modal titled by its heading", () => {
    const wrapper = mountDialog(true, true);
    const dialog = dialogElement(wrapper);
    expect(dialog.open).toBe(true);
    const titleId = dialog.getAttribute("aria-labelledby") ?? "missing";
    expect(wrapper.get(`#${titleId}`).text()).toBe("Reset everything?");
    expect(wrapper.text()).toContain(RESET_MESSAGE);
  });

  it("stays closed while not open", () => {
    expect(dialogElement(mountDialog(false, true)).open).toBe(false);
  });

  it("offers Cancel first, focused by default, then the confirm action", () => {
    const [cancel, confirm] = actionButtons(mountDialog(true, true));
    expect(cancel?.text()).toBe("Cancel");
    expect(cancel?.attributes("autofocus")).toBeDefined();
    expect(confirm?.text()).toBe("Reset");
  });

  it("styles the confirm action as destructive when asked", () => {
    const [, confirm] = actionButtons(mountDialog(true, true));
    expect(confirm?.classes()).toContain("bg-danger");
  });

  it("styles the confirm action as primary otherwise", () => {
    const [, confirm] = actionButtons(mountDialog(true, false));
    expect(confirm?.classes()).toContain("bg-accent");
  });

  it("emits confirm from the confirm action", async () => {
    const wrapper = mountDialog(true, true);
    await actionButtons(wrapper)[1]?.trigger("click");
    expect(wrapper.emitted("confirm")).toHaveLength(1);
    expect(wrapper.emitted("cancel")).toBeUndefined();
  });

  it("emits cancel from Cancel, the close button and Escape", async () => {
    const wrapper = mountDialog(true, true);
    await actionButtons(wrapper)[0]?.trigger("click");
    await wrapper.get('button[aria-label="Close"]').trigger("click");
    await wrapper.get("dialog").trigger("cancel");
    expect(wrapper.emitted("cancel")).toHaveLength(3);
    expect(wrapper.emitted("confirm")).toBeUndefined();
  });

  it("closes when the parent closes it", async () => {
    const wrapper = mountDialog(true, true);
    await wrapper.setProps({ open: false });
    expect(dialogElement(wrapper).open).toBe(false);
  });
});
