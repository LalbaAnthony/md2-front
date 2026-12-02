<script setup lang="ts">
import { computed, useId } from "vue";
import type {
  TriStateChoice,
  TriStateFieldEmits,
  TriStateFieldProps,
  TriStateOption,
} from "../types/settings";

const props = defineProps<TriStateFieldProps>();
const emit = defineEmits<TriStateFieldEmits>();

const groupName = useId();

const themeDefaultLabel = computed(() => {
  if (props.themeDefault === null) {
    return "Theme default";
  }
  return props.themeDefault ? "Theme default (on)" : "Theme default (off)";
});

const choices = computed<readonly TriStateOption[]>(() => [
  { value: "theme", label: themeDefaultLabel.value },
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
]);

const select = (choice: TriStateChoice): void => {
  emit("update:modelValue", choice);
};
</script>

<template>
  <fieldset class="flex flex-col gap-1">
    <legend class="mb-1 text-sm font-semibold">{{ props.legend }}</legend>
    <div class="flex flex-wrap gap-x-4">
      <label
        v-for="choice in choices"
        :key="choice.value"
        class="flex min-h-11 cursor-pointer items-center gap-2 text-sm lg:min-h-8"
      >
        <input
          type="radio"
          class="size-4 cursor-pointer accent-accent"
          :name="groupName"
          :value="choice.value"
          :checked="props.modelValue === choice.value"
          @change="select(choice.value)"
        />
        {{ choice.label }}
      </label>
    </div>
  </fieldset>
</template>
