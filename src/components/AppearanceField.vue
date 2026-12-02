<script setup lang="ts">
import { ChevronDownIcon } from "@lucide/vue";
import { useId } from "vue";
import { useAppearanceStore } from "../stores/appearance";
import type { AppearanceOption, AppearancePreference } from "../types/appearance";

const OPTIONS: readonly AppearanceOption[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

const appearance = useAppearanceStore();
const fieldId = useId();

const onChange = (event: Event): void => {
  const target = event.target;
  if (!(target instanceof HTMLSelectElement)) {
    return;
  }
  const chosen = OPTIONS.find((option) => option.value === target.value);
  if (chosen !== undefined) {
    appearance.setPreference(chosen.value);
  }
};

const isSelected = (value: AppearancePreference): boolean => appearance.preference === value;
</script>

<template>
  <div class="flex items-center gap-2">
    <label :for="fieldId" class="text-sm font-medium">Appearance</label>
    <div class="relative">
      <select :id="fieldId" class="field-box field-select" @change="onChange">
        <option
          v-for="option in OPTIONS"
          :key="option.value"
          :value="option.value"
          :selected="isSelected(option.value)"
        >
          {{ option.label }}
        </option>
      </select>
      <ChevronDownIcon
        class="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-text-muted"
        aria-hidden="true"
      />
    </div>
  </div>
</template>
