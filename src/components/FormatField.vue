<script setup lang="ts">
import { ChevronDownIcon } from "@lucide/vue";
import { nextTick, ref, useId, watch } from "vue";
import { KNOWN_LIMITATIONS_ID } from "../constants";
import type { FormatFieldEmits, FormatFieldProps } from "../types/settings";

const props = defineProps<FormatFieldProps>();
const emit = defineEmits<FormatFieldEmits>();

const fieldId = useId();
const disclosure = ref<HTMLDetailsElement | null>(null);
const summary = ref<HTMLElement | null>(null);

const onChange = (event: Event): void => {
  const target = event.target;
  if (target instanceof HTMLSelectElement) {
    emit("update:selectedId", target.value);
  }
};

watch(
  () => props.revealRequest,
  async () => {
    await nextTick();
    if (disclosure.value === null || summary.value === null) {
      return;
    }
    disclosure.value.open = true;
    summary.value.focus();
  },
);
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <label :for="fieldId" class="text-sm font-semibold">Format</label>
    <div class="relative">
      <select
        :id="fieldId"
        class="field-box w-full field-select"
        :disabled="props.loading"
        @change="onChange"
      >
        <option v-if="props.loading" value="" selected>Loading formats...</option>
        <template v-else>
          <option
            v-for="format in props.formats"
            :key="format.id"
            :value="format.id"
            :selected="format.id === props.selectedId"
          >
            {{ format.label }} (.{{ format.fileExtension }})
          </option>
        </template>
      </select>
      <ChevronDownIcon
        class="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-text-muted"
        aria-hidden="true"
      />
    </div>
    <details
      v-if="props.caveats.length > 0"
      :id="KNOWN_LIMITATIONS_ID"
      ref="disclosure"
      class="group text-sm"
    >
      <summary
        ref="summary"
        class="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-control font-medium text-text hover:underline lg:min-h-8"
      >
        <ChevronDownIcon
          class="size-4 shrink-0 -rotate-90 transition-transform duration-control group-open:rotate-0"
          aria-hidden="true"
        />
        Known limitations ({{ props.caveats.length }})
      </summary>
      <ul class="mt-1 flex list-disc flex-col gap-1 pl-10 text-text-muted">
        <li v-for="caveat in props.caveats" :key="caveat">{{ caveat }}</li>
      </ul>
    </details>
  </div>
</template>
