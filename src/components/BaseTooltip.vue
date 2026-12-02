<script setup lang="ts">
import { computed, ref, useId } from "vue";
import type { BaseTooltipProps, BaseTooltipSlots } from "../types/ui";

const props = defineProps<BaseTooltipProps>();
defineSlots<BaseTooltipSlots>();

const tooltipId = useId();
const visible = ref(false);

const describedBy = computed(() => (props.shortcut === null ? undefined : tooltipId));

const show = (): void => {
  visible.value = true;
};

const hide = (): void => {
  visible.value = false;
};

const onKeydown = (event: KeyboardEvent): void => {
  if (event.key === "Escape" && visible.value) {
    event.stopPropagation();
    hide();
  }
};
</script>

<template>
  <span
    class="relative inline-flex shrink-0"
    @pointerenter="show"
    @pointerleave="hide"
    @focusin="show"
    @focusout="hide"
    @keydown="onKeydown"
  >
    <slot :described-by="describedBy" />
    <span
      v-show="visible"
      :id="tooltipId"
      role="tooltip"
      class="absolute top-full left-0 z-30 mt-1 rounded-control bg-text px-2 py-1 text-sm whitespace-nowrap text-surface-raised shadow-overlay"
    >
      <span aria-hidden="true">{{ props.label }}</span>
      <kbd v-if="props.shortcut !== null" class="ml-2 font-sans">{{ props.shortcut }}</kbd>
    </span>
  </span>
</template>
