<script setup lang="ts">
import { useId } from "vue";
import { FALLBACK_FILE_BASENAME, FILENAME_MAX_LENGTH } from "../constants";
import type { FilenameFieldEmits, FilenameFieldProps } from "../types/settings";

const props = defineProps<FilenameFieldProps>();
const emit = defineEmits<FilenameFieldEmits>();

const fieldId = useId();
const errorId = useId();
const extensionId = useId();

const onInput = (event: Event): void => {
  const target = event.target;
  if (target instanceof HTMLInputElement) {
    emit("update:modelValue", target.value);
  }
};
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <label :for="fieldId" class="text-sm font-semibold">File name</label>
    <div class="flex items-center gap-2">
      <input
        :id="fieldId"
        type="text"
        class="field-box w-full min-w-0 flex-1"
        autocomplete="off"
        spellcheck="false"
        :placeholder="FALLBACK_FILE_BASENAME"
        :maxlength="FILENAME_MAX_LENGTH"
        :value="props.modelValue"
        :aria-invalid="props.invalid ? 'true' : undefined"
        :aria-describedby="props.invalid ? `${extensionId} ${errorId}` : extensionId"
        @input="onInput"
      />
      <span :id="extensionId" class="font-mono text-sm text-text-muted">
        .{{ props.fileExtension }}
      </span>
    </div>
    <p v-if="props.invalid" :id="errorId" class="text-sm font-medium text-danger">
      Use only letters A to Z, digits, spaces, dots, hyphens and underscores.
    </p>
  </div>
</template>
