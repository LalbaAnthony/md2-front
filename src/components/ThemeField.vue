<script setup lang="ts">
import { ChevronDownIcon } from "@lucide/vue";
import { computed, useId } from "vue";
import type { ThemeFieldEmits, ThemeFieldProps } from "../types/settings";

const props = defineProps<ThemeFieldProps>();
const emit = defineEmits<ThemeFieldEmits>();

const fieldId = useId();
const descriptionId = useId();

const selected = computed(
  () => props.themes.find((theme) => theme.id === props.selectedId) ?? null,
);

const onChange = (event: Event): void => {
  const target = event.target;
  if (target instanceof HTMLSelectElement) {
    emit("update:selectedId", target.value);
  }
};
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <label :for="fieldId" class="text-sm font-semibold">Theme</label>
    <div class="relative">
      <select
        :id="fieldId"
        class="field-box w-full field-select"
        :disabled="props.loading"
        :aria-describedby="selected?.description ? descriptionId : undefined"
        @change="onChange"
      >
        <option v-if="props.loading" value="" selected>Loading themes...</option>
        <template v-else>
          <option
            v-for="theme in props.themes"
            :key="theme.id"
            :value="theme.id"
            :selected="theme.id === props.selectedId"
          >
            {{ theme.label }}
          </option>
        </template>
      </select>
      <ChevronDownIcon
        class="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-text-muted"
        aria-hidden="true"
      />
    </div>
    <p v-if="selected?.description" :id="descriptionId" class="text-sm text-text-muted">
      {{ selected.description }}
    </p>
  </div>
</template>
