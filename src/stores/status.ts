import { defineStore } from "pinia";
import { shallowRef } from "vue";
import { useCountdown } from "../composables/use-countdown";
import { STORAGE_FAILURE_NOTICE } from "../conversion/messages";
import type { StatusMessage, SuccessStatus } from "../types/conversion";

export const useStatusStore = defineStore("status", () => {
  const message = shallowRef<StatusMessage | null>(null);
  const countdown = useCountdown();
  let storageNoticeShown = false;

  const announce = (text: string): void => {
    message.value = { kind: "info", text };
  };

  const showSuccess = (success: Omit<SuccessStatus, "kind">): void => {
    message.value = { kind: "success", ...success };
  };

  const showFailure = (text: string, requestId: string | null): void => {
    message.value = { kind: "failure", text, requestId };
  };

  const clear = (): void => {
    message.value = null;
  };

  const clearFailure = (): void => {
    if (message.value?.kind === "failure") {
      message.value = null;
    }
  };

  const reportStorageFailure = (): void => {
    if (storageNoticeShown) {
      return;
    }
    storageNoticeShown = true;
    announce(STORAGE_FAILURE_NOTICE);
  };

  return {
    message,
    countdownRemaining: countdown.remaining,
    countdownRunning: countdown.running,
    startCountdown: countdown.start,
    announce,
    showSuccess,
    showFailure,
    clear,
    clearFailure,
    reportStorageFailure,
  };
});
