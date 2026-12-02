<script setup lang="ts">
import { CircleAlertIcon } from "@lucide/vue";
import { ref, useId, watch } from "vue";
import type { UrlImportDialogEmits, UrlImportDialogProps } from "../types/ui";
import BaseButton from "./BaseButton.vue";
import BaseDialog from "./BaseDialog.vue";

const props = defineProps<UrlImportDialogProps>();
const emit = defineEmits<UrlImportDialogEmits>();

const formId = useId();
const fieldId = useId();
const errorId = useId();
const value = ref("");

watch(
  () => props.open,
  (open) => {
    if (open) {
      value.value = "";
    }
  },
);

const onInput = (event: Event): void => {
  const target = event.target;
  if (target instanceof HTMLInputElement) {
    value.value = target.value;
  }
};

const submit = (): void => {
  if (!props.busy) {
    emit("submit", value.value);
  }
};
</script>

<template>
  <BaseDialog :open="props.open" title="Open a URL" @close="emit('close')">
    <form :id="formId" class="flex flex-col gap-1.5" novalidate @submit.prevent="submit">
      <label :for="fieldId" class="text-sm font-semibold">URL of a Markdown file</label>
      <input
        :id="fieldId"
        type="text"
        inputmode="url"
        class="field-box w-full"
        autocomplete="url"
        autocapitalize="off"
        spellcheck="false"
        autofocus
        :value="value"
        :aria-invalid="props.error === null ? undefined : 'true'"
        :aria-describedby="props.error === null ? undefined : errorId"
        @input="onInput"
      />
      <div role="alert">
        <p v-if="props.error !== null" :id="errorId" class="mt-1 flex gap-2 text-sm text-danger">
          <CircleAlertIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{{ props.error }}</span>
        </p>
      </div>
    </form>
    <template #actions>
      <BaseButton variant="secondary" @click="emit('close')">Cancel</BaseButton>
      <BaseButton variant="primary" type="submit" :form="formId" :busy="props.busy">
        {{ props.busy ? "Opening..." : "Open" }}
      </BaseButton>
    </template>
  </BaseDialog>
</template>
