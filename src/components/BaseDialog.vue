<script setup lang="ts">
import { XIcon } from "@lucide/vue";
import { onBeforeUnmount, onMounted, ref, useId, watch } from "vue";
import type { BaseDialogEmits, BaseDialogProps } from "../types/ui";
import BaseButton from "./BaseButton.vue";

const props = withDefaults(defineProps<BaseDialogProps>(), { wide: false });
const emit = defineEmits<BaseDialogEmits>();

const dialog = ref<HTMLDialogElement | null>(null);
const titleId = useId();
let opener: HTMLElement | null = null;

const restoreFocus = (element: HTMLDialogElement): void => {
  const target = opener;
  opener = null;
  if (target === null || !target.isConnected) {
    return;
  }
  const active = document.activeElement;
  const focusIsFree = active === null || active === document.body || element.contains(active);
  if (focusIsFree) {
    target.focus();
  }
};

const sync = (open: boolean): void => {
  const element = dialog.value;
  if (element === null) {
    return;
  }
  if (open && !element.open) {
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    element.showModal();
    return;
  }
  if (!open && element.open) {
    element.close();
    restoreFocus(element);
  }
};

const onCancel = (event: Event): void => {
  event.preventDefault();
  emit("close");
};

let pressStartedOnBackdrop = false;

const isOnBackdrop = (event: MouseEvent): boolean => {
  const element = dialog.value;
  if (element === null || event.target !== element) {
    return false;
  }
  const box = element.getBoundingClientRect();
  return (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  );
};

const onPointerDown = (event: PointerEvent): void => {
  pressStartedOnBackdrop = isOnBackdrop(event);
};

const onClick = (event: MouseEvent): void => {
  const startedOnBackdrop = pressStartedOnBackdrop;
  pressStartedOnBackdrop = false;
  if (startedOnBackdrop && isOnBackdrop(event)) {
    emit("close");
  }
};

watch(
  () => props.open,
  (open) => {
    sync(open);
  },
  { flush: "post" },
);

onMounted(() => {
  sync(props.open);
});

onBeforeUnmount(() => {
  const element = dialog.value;
  if (element?.open === true) {
    element.close();
    restoreFocus(element);
  }
});
</script>

<template>
  <dialog
    ref="dialog"
    :aria-labelledby="titleId"
    class="m-auto hidden w-full flex-col rounded-overlay border border-border bg-surface-raised p-0 text-text shadow-overlay open:flex"
    :class="props.wide ? 'max-w-2xl' : 'max-w-lg'"
    @cancel="onCancel"
    @pointerdown="onPointerDown"
    @click="onClick"
  >
    <div class="flex items-start justify-between gap-4 border-b border-border px-5 py-3">
      <h2 :id="titleId" class="pt-2 text-lg font-semibold">{{ props.title }}</h2>
      <BaseButton variant="icon" aria-label="Close" class="-mr-2" @click="emit('close')">
        <XIcon class="size-5" aria-hidden="true" />
      </BaseButton>
    </div>
    <div class="min-h-0 flex-1 overflow-y-auto px-5 py-4">
      <slot />
    </div>
    <div
      v-if="$slots['actions'] !== undefined"
      class="flex flex-wrap justify-end gap-3 border-t border-border px-5 py-3"
    >
      <slot name="actions" />
    </div>
  </dialog>
</template>
