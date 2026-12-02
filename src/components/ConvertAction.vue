<script setup lang="ts">
import { DownloadIcon } from "@lucide/vue";
import { useId } from "vue";
import type { ConvertActionEmits, ConvertActionProps } from "../types/conversion";
import BaseButton from "./BaseButton.vue";

const props = defineProps<ConvertActionProps>();
const emit = defineEmits<ConvertActionEmits>();

const reasonId = useId();
</script>

<template>
  <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
    <BaseButton
      variant="primary"
      class="w-full sm:w-auto lg:w-full"
      :disabled="!props.availability.enabled"
      :busy="props.availability.busy"
      :aria-describedby="props.availability.reason === null ? undefined : reasonId"
      @click="emit('convert')"
    >
      <DownloadIcon v-if="!props.availability.busy" class="size-4" aria-hidden="true" />
      {{ props.availability.busy ? "Converting..." : "Convert and download" }}
    </BaseButton>
    <p v-if="props.availability.reason !== null" :id="reasonId" class="text-sm text-text-muted">
      {{ props.availability.reason }}
    </p>
  </div>
</template>
