<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import AppFooter from "./components/AppFooter.vue";
import AppHeader from "./components/AppHeader.vue";
import { CONVERTER_ROUTE_NAME } from "./constants";

const route = useRoute();
const fillsViewport = computed(() => route.name === CONVERTER_ROUTE_NAME);
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <div class="flex flex-col" :class="fillsViewport ? 'shrink-0 lg:h-dvh' : 'flex-1'">
      <AppHeader />
      <main class="flex-1" :class="fillsViewport ? 'lg:min-h-0' : ''">
        <RouterView />
      </main>
    </div>
    <AppFooter />
  </div>
</template>
