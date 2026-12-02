<script setup lang="ts">
import { ChevronDownIcon } from "@lucide/vue";
import { useId } from "vue";
import {
  AUTHOR_MAX_LENGTH,
  AUTHORS_MAX_ENTRIES,
  DATE_MAX_LENGTH,
  KEYWORD_MAX_LENGTH,
  KEYWORDS_MAX_ENTRIES,
  LANGUAGE_MAX_LENGTH,
  SUBJECT_MAX_LENGTH,
  SUBTITLE_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from "../constants";
import type {
  MetadataFieldSpec,
  MetadataFieldsEmits,
  MetadataFieldsProps,
  MetadataTextKey,
} from "../types/settings";
import ChipInput from "./ChipInput.vue";

const props = defineProps<MetadataFieldsProps>();
const emit = defineEmits<MetadataFieldsEmits>();

const FIELDS: readonly MetadataFieldSpec[] = [
  { kind: "text", key: "title", label: "Title", maxLength: TITLE_MAX_LENGTH, hint: null },
  { kind: "text", key: "subtitle", label: "Subtitle", maxLength: SUBTITLE_MAX_LENGTH, hint: null },
  {
    kind: "list",
    key: "authors",
    label: "Authors",
    entryNamePlural: "authors",
    maxEntries: AUTHORS_MAX_ENTRIES,
    maxLength: AUTHOR_MAX_LENGTH,
  },
  {
    kind: "text",
    key: "date",
    label: "Date",
    maxLength: DATE_MAX_LENGTH,
    hint: "As it should appear, for example 2 December 2026.",
  },
  { kind: "text", key: "subject", label: "Subject", maxLength: SUBJECT_MAX_LENGTH, hint: null },
  {
    kind: "list",
    key: "keywords",
    label: "Keywords",
    entryNamePlural: "keywords",
    maxEntries: KEYWORDS_MAX_ENTRIES,
    maxLength: KEYWORD_MAX_LENGTH,
  },
  {
    kind: "text",
    key: "language",
    label: "Language",
    maxLength: LANGUAGE_MAX_LENGTH,
    hint: "A language tag, for example en or fr-FR.",
  },
];

const idPrefix = useId();
const fieldId = (key: string): string => `${idPrefix}-${key}`;
const hintId = (key: string): string => `${idPrefix}-${key}-hint`;

const onTextInput = (key: MetadataTextKey, event: Event): void => {
  const target = event.target;
  if (target instanceof HTMLInputElement) {
    emit("update:text", key, target.value);
  }
};
</script>

<template>
  <details class="group">
    <summary
      class="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-control text-sm font-semibold hover:underline lg:min-h-8"
    >
      <ChevronDownIcon
        class="size-4 shrink-0 -rotate-90 transition-transform duration-control group-open:rotate-0"
        aria-hidden="true"
      />
      Document metadata
    </summary>
    <div class="mt-2 flex flex-col gap-4">
      <p class="text-sm text-text-muted">
        These fields override the front matter of the document, field by field. Leave a field empty
        to keep the value from the front matter.
      </p>
      <template v-for="field in FIELDS" :key="field.key">
        <div v-if="field.kind === 'text'" class="flex flex-col gap-1.5">
          <label :for="fieldId(field.key)" class="text-sm font-semibold">{{ field.label }}</label>
          <input
            :id="fieldId(field.key)"
            type="text"
            class="field-box w-full"
            autocomplete="off"
            :maxlength="field.maxLength"
            :value="props.metadata[field.key]"
            :aria-describedby="field.hint === null ? undefined : hintId(field.key)"
            @input="onTextInput(field.key, $event)"
          />
          <p v-if="field.hint !== null" :id="hintId(field.key)" class="text-sm text-text-muted">
            {{ field.hint }}
          </p>
        </div>
        <ChipInput
          v-else
          :label="field.label"
          :model-value="props.metadata[field.key]"
          :max-entries="field.maxEntries"
          :max-length="field.maxLength"
          :entry-name-plural="field.entryNamePlural"
          @update:model-value="emit('update:list', field.key, $event)"
        />
      </template>
    </div>
  </details>
</template>
