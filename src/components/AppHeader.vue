<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import { CONVERTER_ROUTE_NAME } from "../constants";
import AppearanceField from "./AppearanceField.vue";
import BrandMark from "./BrandMark.vue";

const route = useRoute();
const onConverter = computed(() => route.name === CONVERTER_ROUTE_NAME);
</script>

<template>
  <header
    class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border bg-surface-raised px-4 py-3"
  >
    <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
      <h1 v-if="onConverter" tabindex="-1" class="flex rounded-control">
        <BrandMark class="size-10" />
      </h1>
      <RouterLink
        v-else
        to="/"
        class="inline-flex min-h-11 items-center rounded-control lg:min-h-0"
      >
        <BrandMark class="size-10" />
      </RouterLink>
      <p class="text-sm text-text-muted">Convert Markdown into styled Word documents.</p>
    </div>
    <AppearanceField />
  </header>
</template>
