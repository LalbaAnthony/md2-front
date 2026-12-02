<script setup lang="ts">
import { UploadIcon } from "@lucide/vue";
import type { DropOverlayProps } from "../types/ui";

const props = defineProps<DropOverlayProps>();
</script>

<template>
  <div
    v-show="props.visible"
    class="pointer-events-none absolute inset-2 z-20 flex flex-col items-center justify-center gap-3 rounded-overlay border-2 border-dashed border-accent bg-accent-subtle text-text"
  >
    <UploadIcon class="size-8 text-accent" aria-hidden="true" />
    <p class="text-lg font-semibold">Drop a Markdown file to open it.</p>
  </div>
</template>
