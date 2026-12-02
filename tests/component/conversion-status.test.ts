import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import ConversionStatus from "../../src/components/ConversionStatus.vue";
import { COPY_FEEDBACK_MS } from "../../src/constants";
import type { StatusMessage } from "../../src/types/conversion";

enableAutoUnmount(afterEach);

const REQUEST_ID = "6f1e9c0c-3b1d-4c8e-9a51-2f0b6d1e7a42";
const SUMMARY = "Converted to Word (.docx) in 412 ms.";
const WARNING = "2 warnings: some constructs were converted with a fallback.";

const mountStatus = (status: StatusMessage | null) =>
  mount(ConversionStatus, { props: { status } });

const politeRegion = (wrapper: ReturnType<typeof mountStatus>) => wrapper.get('[role="status"]');
const alertRegion = (wrapper: ReturnType<typeof mountStatus>) => wrapper.get('[role="alert"]');

describe("ConversionStatus", () => {
  it("keeps both live regions in the page while empty", () => {
    const wrapper = mountStatus(null);
    expect(politeRegion(wrapper).text()).toBe("");
    expect(alertRegion(wrapper).text()).toBe("");
  });

  it("shows information in the polite region", () => {
    const wrapper = mountStatus({ kind: "info", text: "Opened notes.md." });
    expect(politeRegion(wrapper).text()).toBe("Opened notes.md.");
    expect(alertRegion(wrapper).text()).toBe("");
  });

  it("shows a success without warning", () => {
    const wrapper = mountStatus({
      kind: "success",
      summary: SUMMARY,
      warningSentence: null,
      limitationsAvailable: true,
    });
    expect(politeRegion(wrapper).text()).toBe(SUMMARY);
    expect(wrapper.find("a").exists()).toBe(false);
  });

  it("links the warnings to the known limitations", async () => {
    const wrapper = mountStatus({
      kind: "success",
      summary: SUMMARY,
      warningSentence: WARNING,
      limitationsAvailable: true,
    });
    expect(politeRegion(wrapper).text()).toContain(`${WARNING} See the known limitations.`);
    const link = wrapper.get("a");
    expect(link.text()).toBe("the known limitations");
    expect(link.attributes("href")).toBe("#known-limitations");
    await link.trigger("click");
    expect(wrapper.emitted("show-limitations")).toHaveLength(1);
  });

  it("drops the link when the selected pair has no known limitation", () => {
    const wrapper = mountStatus({
      kind: "success",
      summary: SUMMARY,
      warningSentence: WARNING,
      limitationsAvailable: false,
    });
    expect(politeRegion(wrapper).text()).toContain(WARNING);
    expect(wrapper.find("a").exists()).toBe(false);
  });

  it("shows a failure in the alert region with its reference", () => {
    const wrapper = mountStatus({
      kind: "failure",
      text: "The conversion service is unavailable. Try again later.",
      requestId: REQUEST_ID,
    });
    expect(politeRegion(wrapper).text()).toBe("");
    const alert = alertRegion(wrapper);
    expect(alert.text()).toContain("The conversion service is unavailable. Try again later.");
    expect(alert.text()).toContain(`Reference: ${REQUEST_ID}`);
    expect(alert.get("button").text()).toBe("Copy reference");
  });

  it("shows a failure without reference when it has no request id", () => {
    const wrapper = mountStatus({
      kind: "failure",
      text: "Check your connection.",
      requestId: null,
    });
    expect(alertRegion(wrapper).text()).toBe("Check your connection.");
    expect(wrapper.find("button").exists()).toBe(false);
  });

  it("copies the reference and confirms it for two seconds", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const wrapper = mountStatus({ kind: "failure", text: "Failure.", requestId: REQUEST_ID });
    const button = wrapper.get("button");
    await button.trigger("click");
    await flushPromises();
    expect(writeText).toHaveBeenCalledWith(REQUEST_ID);
    expect(button.text()).toBe("Copied");
    vi.advanceTimersByTime(COPY_FEEDBACK_MS);
    await flushPromises();
    expect(button.text()).toBe("Copy reference");
    vi.useRealTimers();
  });

  it("says when the copy fails", async () => {
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    const wrapper = mountStatus({ kind: "failure", text: "Failure.", requestId: REQUEST_ID });
    await wrapper.get("button").trigger("click");
    await flushPromises();
    expect(wrapper.get("button").text()).toBe("Copy failed");
  });
});
