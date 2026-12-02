<script setup lang="ts">
import { ChevronDownIcon } from "@lucide/vue";
import { useId } from "vue";
import type { AdvancedOptionsEmits, AdvancedOptionsProps } from "../types/settings";

const props = defineProps<AdvancedOptionsProps>();
const emit = defineEmits<AdvancedOptionsEmits>();

const fieldId = useId();
const helpId = useId();

const onChange = (event: Event): void => {
  const target = event.target;
  if (target instanceof HTMLInputElement) {
    emit("update:strict", target.checked);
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
      Advanced
    </summary>
    <div class="mt-2 flex flex-col gap-1">
      <label
        :for="fieldId"
        class="flex min-h-11 cursor-pointer items-center gap-2 text-sm lg:min-h-8"
      >
        <input
          :id="fieldId"
          type="checkbox"
          class="size-4 cursor-pointer accent-accent"
          :checked="props.strict"
          :aria-describedby="helpId"
          @change="onChange"
        />
        Strict mode
      </label>
      <p :id="helpId" class="text-sm text-text-muted">
        Refuse to convert when a construct cannot be rendered exactly, instead of converting it with
        a fallback.
      </p>
    </div>
  </details>
</template>
