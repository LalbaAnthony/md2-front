import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope } from "vue";
import { useCountdown } from "../../../src/composables/use-countdown";

describe("useCountdown", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("is idle before it starts", () => {
    const countdown = useCountdown();
    expect(countdown.remaining.value).toBe(0);
    expect(countdown.running.value).toBe(false);
  });

  it("counts down one second per tick and stops at zero", () => {
    const countdown = useCountdown();
    countdown.start(3);
    expect(countdown.remaining.value).toBe(3);
    expect(countdown.running.value).toBe(true);

    vi.advanceTimersByTime(1_000);
    expect(countdown.remaining.value).toBe(2);
    vi.advanceTimersByTime(1_000);
    expect(countdown.remaining.value).toBe(1);
    vi.advanceTimersByTime(1_000);
    expect(countdown.remaining.value).toBe(0);
    expect(countdown.running.value).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("does not change between ticks", () => {
    const countdown = useCountdown();
    countdown.start(2);
    vi.advanceTimersByTime(999);
    expect(countdown.remaining.value).toBe(2);
  });

  it("rounds a fractional delay up to whole seconds", () => {
    const countdown = useCountdown();
    countdown.start(2.2);
    expect(countdown.remaining.value).toBe(3);
  });

  it.each([0, -4])("does not run for %i seconds", (seconds) => {
    const countdown = useCountdown();
    countdown.start(seconds);
    expect(countdown.remaining.value).toBe(0);
    expect(countdown.running.value).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("follows the clock when ticks are delayed", () => {
    const countdown = useCountdown();
    countdown.start(10);
    vi.setSystemTime(Date.now() + 6_500);
    vi.advanceTimersByTime(1_000);
    expect(countdown.remaining.value).toBe(3);
  });

  it("restarts from the new delay and keeps a single timer", () => {
    const countdown = useCountdown();
    countdown.start(5);
    vi.advanceTimersByTime(2_000);
    countdown.start(23);
    expect(countdown.remaining.value).toBe(23);
    expect(vi.getTimerCount()).toBe(1);
    vi.advanceTimersByTime(1_000);
    expect(countdown.remaining.value).toBe(22);
  });

  it("stops at once and clears its timer", () => {
    const countdown = useCountdown();
    countdown.start(5);
    countdown.stop();
    expect(countdown.remaining.value).toBe(0);
    expect(countdown.running.value).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(5_000);
    expect(countdown.remaining.value).toBe(0);
  });

  it("stops safely when it is not running", () => {
    const countdown = useCountdown();
    countdown.stop();
    expect(countdown.remaining.value).toBe(0);
  });

  it("clears its timer when its effect scope is disposed", () => {
    const scope = effectScope();
    const countdown = scope.run(() => useCountdown());
    countdown?.start(5);
    expect(vi.getTimerCount()).toBe(1);
    scope.stop();
    expect(vi.getTimerCount()).toBe(0);
  });
});
