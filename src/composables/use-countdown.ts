import { computed, getCurrentScope, onScopeDispose, ref } from "vue";
import { COUNTDOWN_TICK_MS } from "../constants";
import type { CountdownHandle } from "../types/ui";

const MILLISECONDS_PER_SECOND = 1_000;

export const useCountdown = (): CountdownHandle => {
  const remaining = ref(0);
  let intervalId: number | null = null;
  let endsAt = 0;

  const clearTimer = (): void => {
    if (intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  };

  const stop = (): void => {
    clearTimer();
    remaining.value = 0;
  };

  const tick = (): void => {
    const left = Math.ceil((endsAt - Date.now()) / MILLISECONDS_PER_SECOND);
    remaining.value = Math.max(0, left);
    if (remaining.value === 0) {
      clearTimer();
    }
  };

  const start = (seconds: number): void => {
    clearTimer();
    const whole = Math.max(0, Math.ceil(seconds));
    endsAt = Date.now() + whole * MILLISECONDS_PER_SECOND;
    remaining.value = whole;
    if (whole > 0) {
      intervalId = window.setInterval(tick, COUNTDOWN_TICK_MS);
    }
  };

  if (getCurrentScope() !== undefined) {
    onScopeDispose(clearTimer);
  }

  return { remaining, running: computed(() => remaining.value > 0), start, stop };
};
