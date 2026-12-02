<script setup lang="ts">
import { LoaderCircleIcon } from "@lucide/vue";
import { computed } from "vue";
import type { BaseButtonEmits, BaseButtonProps, ButtonVariant } from "../types/ui";

const props = withDefaults(defineProps<BaseButtonProps>(), {
  variant: "secondary",
  type: "button",
  disabled: false,
  busy: false,
});

const emit = defineEmits<BaseButtonEmits>();

const SHAPE: Readonly<Record<ButtonVariant, string>> = {
  primary: "min-h-11 px-4 lg:min-h-9",
  secondary: "min-h-11 px-4 lg:min-h-9",
  danger: "min-h-11 px-4 lg:min-h-9",
  toolbar: "min-h-11 min-w-11 px-2.5 lg:min-h-9 lg:min-w-9",
  menu: "min-h-11 w-full justify-start px-3 lg:min-h-9",
  icon: "min-h-11 min-w-11 lg:min-h-8 lg:min-w-8",
};

const ENABLED: Readonly<Record<ButtonVariant, string>> = {
  primary: "cursor-pointer bg-accent text-on-accent hover:bg-accent-hover",
  secondary:
    "cursor-pointer border border-border-strong bg-surface-raised text-text hover:bg-surface-sunken",
  danger: "cursor-pointer bg-danger text-on-danger hover:bg-danger-hover",
  toolbar:
    "cursor-pointer border border-border bg-surface-raised text-text hover:border-border-strong hover:bg-surface-sunken",
  menu: "cursor-pointer text-text hover:bg-surface-sunken",
  icon: "cursor-pointer text-text-muted hover:bg-surface-sunken hover:text-text",
};

const DISABLED: Readonly<Record<ButtonVariant, string>> = {
  primary: "cursor-not-allowed bg-surface-sunken text-text-muted",
  secondary: "cursor-not-allowed border border-border bg-surface-sunken text-text-muted",
  danger: "cursor-not-allowed bg-surface-sunken text-text-muted",
  toolbar: "cursor-not-allowed border border-border bg-surface-sunken text-text-muted",
  menu: "cursor-not-allowed text-text-muted",
  icon: "cursor-not-allowed text-text-muted",
};

const inactive = computed(() => props.disabled || props.busy);

const classes = computed(() => [
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-control text-sm font-medium whitespace-nowrap transition-colors duration-control select-none",
  SHAPE[props.variant],
  inactive.value ? DISABLED[props.variant] : ENABLED[props.variant],
]);

const onClick = (event: MouseEvent): void => {
  if (inactive.value) {
    event.preventDefault();
    return;
  }
  emit("click", event);
};
</script>

<template>
  <button
    :type="props.type"
    :class="classes"
    :aria-disabled="inactive ? 'true' : undefined"
    :aria-busy="props.busy ? 'true' : undefined"
    @click="onClick"
  >
    <LoaderCircleIcon v-if="props.busy" class="size-4 shrink-0 animate-spin" aria-hidden="true" />
    <slot />
  </button>
</template>
