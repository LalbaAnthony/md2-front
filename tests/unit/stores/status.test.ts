import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STORAGE_FAILURE_NOTICE } from "../../../src/conversion/messages";
import { useStatusStore } from "../../../src/stores/status";

describe("useStatusStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts without message and without countdown", () => {
    const status = useStatusStore();
    expect(status.message).toBeNull();
    expect(status.countdownRemaining).toBe(0);
    expect(status.countdownRunning).toBe(false);
  });

  it("announces an information", () => {
    const status = useStatusStore();
    status.announce("Opened notes.md.");
    expect(status.message).toStrictEqual({ kind: "info", text: "Opened notes.md." });
  });

  it("shows a success", () => {
    const status = useStatusStore();
    status.showSuccess({
      summary: "Converted to Word (.docx) in 412 ms.",
      warningSentence: null,
      limitationsAvailable: true,
    });
    expect(status.message).toStrictEqual({
      kind: "success",
      summary: "Converted to Word (.docx) in 412 ms.",
      warningSentence: null,
      limitationsAvailable: true,
    });
  });

  it("shows a failure with its request id", () => {
    const status = useStatusStore();
    status.showFailure("The service failed unexpectedly.", "6f1e9c0c");
    expect(status.message).toStrictEqual({
      kind: "failure",
      text: "The service failed unexpectedly.",
      requestId: "6f1e9c0c",
    });
  });

  it("clears any message", () => {
    const status = useStatusStore();
    status.announce("Opened notes.md.");
    status.clear();
    expect(status.message).toBeNull();
  });

  it("clears a failure", () => {
    const status = useStatusStore();
    status.showFailure("The service failed unexpectedly.", null);
    status.clearFailure();
    expect(status.message).toBeNull();
  });

  it("keeps a message that is not a failure when clearing a failure", () => {
    const status = useStatusStore();
    status.announce("Opened notes.md.");
    status.clearFailure();
    expect(status.message).toStrictEqual({ kind: "info", text: "Opened notes.md." });
  });

  it("clears a failure safely when there is no message", () => {
    const status = useStatusStore();
    status.clearFailure();
    expect(status.message).toBeNull();
  });

  it("reports a storage failure once", () => {
    const status = useStatusStore();
    status.reportStorageFailure();
    expect(status.message).toStrictEqual({ kind: "info", text: STORAGE_FAILURE_NOTICE });
    status.announce("Opened notes.md.");
    status.reportStorageFailure();
    expect(status.message).toStrictEqual({ kind: "info", text: "Opened notes.md." });
  });

  it("runs a countdown", () => {
    const status = useStatusStore();
    status.startCountdown(2);
    expect(status.countdownRemaining).toBe(2);
    expect(status.countdownRunning).toBe(true);
    vi.advanceTimersByTime(2_000);
    expect(status.countdownRemaining).toBe(0);
    expect(status.countdownRunning).toBe(false);
  });

  it("stops its countdown timer when the store is disposed", () => {
    const status = useStatusStore();
    status.startCountdown(5);
    expect(vi.getTimerCount()).toBe(1);
    status.$dispose();
    expect(vi.getTimerCount()).toBe(0);
  });
});
