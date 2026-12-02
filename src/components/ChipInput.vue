<script setup lang="ts">
import { XIcon } from "@lucide/vue";
import { computed, nextTick, ref, useId } from "vue";
import type { ChipInputEmits, ChipInputProps } from "../types/ui";
import BaseButton from "./BaseButton.vue";

const SEPARATOR_PATTERN = /[,\r\n]+/;

const props = defineProps<ChipInputProps>();
const emit = defineEmits<ChipInputEmits>();

const inputId = useId();
const hintId = useId();
const draft = ref("");
const input = ref<HTMLInputElement | null>(null);
const list = ref<HTMLElement | null>(null);

const full = computed(() => props.modelValue.length >= props.maxEntries);
const limitHint = computed(
  () => `Maximum of ${String(props.maxEntries)} ${props.entryNamePlural} reached.`,
);

const appendEntries = (candidates: readonly string[]): void => {
  const entries = [...props.modelValue];
  for (const candidate of candidates) {
    const entry = candidate.trim().slice(0, props.maxLength).trim();
    if (entries.length >= props.maxEntries) {
      break;
    }
    if (entry.length > 0 && !entries.includes(entry)) {
      entries.push(entry);
    }
  }
  if (entries.length !== props.modelValue.length) {
    emit("update:modelValue", entries);
  }
};

const commitDraft = (): void => {
  appendEntries([draft.value]);
  draft.value = "";
};

const focusLastChip = (): void => {
  const buttons = list.value?.querySelectorAll("button");
  const last = buttons === undefined ? undefined : buttons[buttons.length - 1];
  if (last instanceof HTMLElement) {
    last.focus();
  }
};

const onKeydown = (event: KeyboardEvent): void => {
  if (event.isComposing) {
    return;
  }
  if (event.key === "Enter" || event.key === ",") {
    event.preventDefault();
    commitDraft();
    return;
  }
  if (event.key === "Backspace" && draft.value.length === 0 && props.modelValue.length > 0) {
    event.preventDefault();
    focusLastChip();
  }
};

const onInput = (event: Event): void => {
  const target = event.target;
  if (target instanceof HTMLInputElement) {
    draft.value = target.value;
  }
};

const onPaste = (event: ClipboardEvent): void => {
  const pasted = event.clipboardData?.getData("text") ?? "";
  if (!SEPARATOR_PATTERN.test(pasted)) {
    return;
  }
  event.preventDefault();
  appendEntries(pasted.split(SEPARATOR_PATTERN));
};

const remove = (entry: string): void => {
  emit(
    "update:modelValue",
    props.modelValue.filter((existing) => existing !== entry),
  );
  void nextTick(() => {
    input.value?.focus();
  });
};
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <label :for="inputId" class="text-sm font-semibold">{{ props.label }}</label>
    <ul v-if="props.modelValue.length > 0" ref="list" class="flex flex-wrap gap-1.5">
      <li
        v-for="entry in props.modelValue"
        :key="entry"
        class="inline-flex max-w-full items-center gap-1 rounded-control border border-border bg-surface-sunken py-0.5 pl-2.5 text-sm text-text"
      >
        <span class="min-w-0 break-words">{{ entry }}</span>
        <BaseButton variant="icon" :aria-label="`Remove ${entry}`" @click="remove(entry)">
          <XIcon class="size-4" aria-hidden="true" />
        </BaseButton>
      </li>
    </ul>
    <input
      :id="inputId"
      ref="input"
      type="text"
      class="field-box w-full"
      autocomplete="off"
      :value="draft"
      :maxlength="props.maxLength"
      :disabled="full"
      :aria-describedby="full ? hintId : undefined"
      @input="onInput"
      @keydown="onKeydown"
      @paste="onPaste"
    />
    <p v-if="full" :id="hintId" class="text-sm text-text-muted">{{ limitHint }}</p>
  </div>
</template>
