import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import SizeCounter from "../../src/components/SizeCounter.vue";

const LIMIT_BYTES = 2_000_000;

const mountCounter = (bytes: number) =>
  mount(SizeCounter, { props: { bytes, limitBytes: LIMIT_BYTES } });

const visibleLine = (wrapper: ReturnType<typeof mountCounter>) => wrapper.get("p:not([aria-live])");

const announcement = (wrapper: ReturnType<typeof mountCounter>): string =>
  wrapper.get('[aria-live="polite"]').text();

describe("SizeCounter", () => {
  it("shows the size in muted text below the warning threshold", () => {
    const line = visibleLine(mountCounter(12_400));
    expect(line.text()).toBe("Size: 12.4 kB of 2 MB");
    expect(line.classes()).toContain("text-text-muted");
  });

  it("warns from 90 percent of the limit", () => {
    const line = visibleLine(mountCounter(1_800_000));
    expect(line.text()).toBe("Size: 1.8 MB of 2 MB. Close to the size limit.");
    expect(line.classes()).toContain("text-warning");
  });

  it("still warns exactly at the limit", () => {
    expect(visibleLine(mountCounter(LIMIT_BYTES)).text()).toContain("Close to the size limit.");
  });

  it("shows the over limit state above the limit", () => {
    const line = visibleLine(mountCounter(LIMIT_BYTES + 1));
    expect(line.text()).toContain("Too large to convert. Remove some content.");
    expect(line.classes()).toContain("text-danger");
  });

  it("announces nothing on first render", () => {
    expect(announcement(mountCounter(LIMIT_BYTES + 1))).toBe("");
  });

  it("announces only when the state changes", async () => {
    const wrapper = mountCounter(12_400);
    await wrapper.setProps({ bytes: 500_000 });
    expect(announcement(wrapper)).toBe("");
    await wrapper.setProps({ bytes: 1_800_000 });
    expect(announcement(wrapper)).toBe("Size: 1.8 MB of 2 MB. Close to the size limit.");
    await wrapper.setProps({ bytes: 1_900_000 });
    expect(announcement(wrapper)).toBe("Size: 1.8 MB of 2 MB. Close to the size limit.");
    await wrapper.setProps({ bytes: 2_100_000 });
    expect(announcement(wrapper)).toBe(
      "Size: 2.1 MB of 2 MB. Too large to convert. Remove some content.",
    );
    await wrapper.setProps({ bytes: 1_000 });
    expect(announcement(wrapper)).toBe("Size: 1 kB of 2 MB.");
  });
});
