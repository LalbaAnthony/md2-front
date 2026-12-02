import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import ConvertAction from "../../src/components/ConvertAction.vue";
import { CONVERT_REASONS, countdownReason } from "../../src/conversion/messages";
import type { ConvertAvailability } from "../../src/types/conversion";

const DISABLED_REASONS: readonly string[] = [
  CONVERT_REASONS.catalogueLoading,
  CONVERT_REASONS.catalogueFailed,
  countdownReason(23),
  CONVERT_REASONS.emptyDocument,
  CONVERT_REASONS.tooLarge,
  CONVERT_REASONS.invalidFilename,
];

const mountAction = (availability: ConvertAvailability) =>
  mount(ConvertAction, { props: { availability } });

describe("ConvertAction", () => {
  it("names the reasons of the specification", () => {
    expect(DISABLED_REASONS).toEqual([
      "Loading themes and formats...",
      "Themes and formats are unavailable.",
      "Available again in 23 s",
      "The document is empty.",
      "The document is too large.",
      "Fix the file name.",
    ]);
  });

  it("converts on click when enabled", async () => {
    const wrapper = mountAction({ enabled: true, busy: false, reason: null });
    const button = wrapper.get("button");
    expect(button.text()).toBe("Convert and download");
    expect(button.attributes("aria-disabled")).toBeUndefined();
    expect(button.attributes("aria-describedby")).toBeUndefined();
    expect(wrapper.find("p").exists()).toBe(false);
    await button.trigger("click");
    expect(wrapper.emitted("convert")).toHaveLength(1);
  });

  it.each(DISABLED_REASONS)("is disabled and links the reason %s", async (reason) => {
    const wrapper = mountAction({ enabled: false, busy: false, reason });
    const button = wrapper.get("button");
    expect(button.attributes("aria-disabled")).toBe("true");
    const reasonText = wrapper.get(`#${button.attributes("aria-describedby") ?? "missing"}`);
    expect(reasonText.text()).toBe(reason);
    await button.trigger("click");
    expect(wrapper.emitted("convert")).toBeUndefined();
  });

  it("shows the busy state without a reason while converting", async () => {
    const wrapper = mountAction({ enabled: false, busy: true, reason: null });
    const button = wrapper.get("button");
    expect(button.text()).toBe("Converting...");
    expect(button.attributes("aria-busy")).toBe("true");
    expect(button.attributes("aria-disabled")).toBe("true");
    expect(button.attributes("aria-describedby")).toBeUndefined();
    expect(button.find(".animate-spin").exists()).toBe(true);
    await button.trigger("click");
    expect(wrapper.emitted("convert")).toBeUndefined();
  });
});
