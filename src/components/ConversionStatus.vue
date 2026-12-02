<script setup lang="ts">
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon } from "@lucide/vue";
import { computed } from "vue";
import { KNOWN_LIMITATIONS_ID } from "../constants";
import type { ConversionStatusEmits, ConversionStatusProps } from "../types/conversion";
import CopyButton from "./CopyButton.vue";

const props = defineProps<ConversionStatusProps>();
const emit = defineEmits<ConversionStatusEmits>();

const LIMITATIONS_LEAD = " See ";
const LIMITATIONS_LINK_TEXT = "the known limitations";

const politeStatus = computed(() => {
  const status = props.status;
  return status === null || status.kind === "failure" ? null : status;
});

const failure = computed(() => {
  const status = props.status;
  return status !== null && status.kind === "failure" ? status : null;
});

const showLimitations = (): void => {
  emit("show-limitations");
};
</script>

<template>
  <div class="text-sm">
    <div role="status">
      <div v-if="politeStatus?.kind === 'info'" class="flex gap-2">
        <InfoIcon class="mt-0.5 size-4 shrink-0 text-text-muted" aria-hidden="true" />
        <p>{{ politeStatus.text }}</p>
      </div>
      <div v-else-if="politeStatus?.kind === 'success'" class="flex gap-2">
        <CircleCheckIcon class="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
        <div class="flex flex-col gap-1">
          <p>{{ politeStatus.summary }}</p>
          <p v-if="politeStatus.warningSentence !== null" class="flex gap-2">
            <TriangleAlertIcon class="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
            <span
              >{{ politeStatus.warningSentence
              }}<template v-if="politeStatus.limitationsAvailable"
                >{{ LIMITATIONS_LEAD
                }}<a
                  :href="`#${KNOWN_LIMITATIONS_ID}`"
                  class="text-accent underline underline-offset-2 hover:text-accent-hover"
                  @click.prevent="showLimitations"
                  >{{ LIMITATIONS_LINK_TEXT }}</a
                >.</template
              ></span
            >
          </p>
        </div>
      </div>
    </div>
    <div role="alert">
      <div
        v-if="failure !== null"
        class="flex gap-2 rounded-control border border-danger bg-danger-surface p-3"
      >
        <CircleAlertIcon class="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
        <div class="flex min-w-0 flex-col gap-2">
          <p>{{ failure.text }}</p>
          <div v-if="failure.requestId !== null" class="flex flex-wrap items-center gap-2">
            <p class="min-w-0 text-sm break-all text-text-muted">
              Reference: <span class="font-mono">{{ failure.requestId }}</span>
            </p>
            <CopyButton :text="failure.requestId" label="Copy reference" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
