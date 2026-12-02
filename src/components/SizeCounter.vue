<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { classifySize, formatBytes } from "../conversion/size";
import type { SizeCounterProps, SizeState } from "../types/conversion";

const props = defineProps<SizeCounterProps>();

const STATE_SENTENCES: Readonly<Record<SizeState, string | null>> = {
  normal: null,
  warning: "Close to the size limit.",
  over: "Too large to convert. Remove some content.",
};

const STATE_CLASSES: Readonly<Record<SizeState, string>> = {
  normal: "text-text-muted",
  warning: "text-warning",
  over: "font-medium text-danger",
};

const state = computed<SizeState>(() => classifySize(props.bytes, props.limitBytes));

const sizeText = computed(
  () => `Size: ${formatBytes(props.bytes)} of ${formatBytes(props.limitBytes)}`,
);

const visibleText = computed(() => {
  const sentence = STATE_SENTENCES[state.value];
  return sentence === null ? sizeText.value : `${sizeText.value}. ${sentence}`;
});

const announcement = ref("");

watch(state, (current) => {
  announcement.value = current === "normal" ? `${sizeText.value}.` : visibleText.value;
});
</script>

<template>
  <div class="text-sm">
    <p :class="STATE_CLASSES[state]">{{ visibleText }}</p>
    <p class="sr-only" aria-live="polite">{{ announcement }}</p>
  </div>
</template>
