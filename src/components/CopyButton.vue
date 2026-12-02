<script setup lang="ts">
import { CheckIcon, CopyIcon } from "@lucide/vue";
import { computed, onBeforeUnmount, ref } from "vue";
import { COPY_FEEDBACK_MS } from "../constants";
import type { CopyButtonProps, CopyState } from "../types/ui";
import BaseButton from "./BaseButton.vue";

const COPIED_LABEL = "Copied";
const FAILED_LABEL = "Copy failed";

const props = defineProps<CopyButtonProps>();

const state = ref<CopyState>("idle");
let resetTimer: number | null = null;

const visibleLabel = computed(() => {
  switch (state.value) {
    case "idle":
      return props.label;
    case "copied":
      return COPIED_LABEL;
    case "failed":
      return FAILED_LABEL;
  }
});

const clearTimer = (): void => {
  if (resetTimer !== null) {
    window.clearTimeout(resetTimer);
    resetTimer = null;
  }
};

const showFeedback = (next: CopyState): void => {
  clearTimer();
  state.value = next;
  resetTimer = window.setTimeout(() => {
    state.value = "idle";
    resetTimer = null;
  }, COPY_FEEDBACK_MS);
};

const copy = async (): Promise<void> => {
  try {
    await navigator.clipboard.writeText(props.text);
    showFeedback("copied");
  } catch {
    showFeedback("failed");
  }
};

onBeforeUnmount(clearTimer);
</script>

<template>
  <BaseButton variant="secondary" @click="copy">
    <CheckIcon v-if="state === 'copied'" class="size-4" aria-hidden="true" />
    <CopyIcon v-else class="size-4" aria-hidden="true" />
    <span aria-live="polite">{{ visibleLabel }}</span>
  </BaseButton>
</template>
