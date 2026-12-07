<script setup lang="ts">
import { ExternalLinkIcon } from "@lucide/vue";
import { requireAppConfig } from "../config";
import { API_REPOSITORY_URL, FRONT_REPOSITORY_URL, PORTFOLIO_URL } from "../constants";
import AppearanceField from "./AppearanceField.vue";

const config = requireAppConfig();
const versionText = `Version ${config.appVersion} (${config.appCommit})`;

const NAVIGATION_LINK =
  "inline-flex min-h-11 items-center gap-1 rounded-control text-text underline-offset-4 hover:text-accent hover:underline lg:min-h-0";
const TEXT_LINK =
  "inline-flex min-h-11 items-center gap-1 text-accent underline underline-offset-2 hover:text-accent-hover lg:min-h-0";
</script>

<template>
  <footer class="border-t border-border bg-surface-raised px-4 py-3 text-sm">
    <div class="flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
      <nav aria-label="Site">
        <ul class="flex flex-wrap items-center gap-x-6 gap-y-1">
          <li>
            <RouterLink to="/legal" :class="NAVIGATION_LINK">Legal notice</RouterLink>
          </li>
          <li>
            <RouterLink to="/privacy" :class="NAVIGATION_LINK">Privacy</RouterLink>
          </li>
          <li>
            <a
              :href="FRONT_REPOSITORY_URL"
              target="_blank"
              rel="noopener noreferrer"
              :class="NAVIGATION_LINK"
            >
              Source code of md2-front<span class="sr-only"> (opens GitHub)</span>
              <ExternalLinkIcon class="size-4" aria-hidden="true" />
            </a>
          </li>
          <li>
            <a
              :href="API_REPOSITORY_URL"
              target="_blank"
              rel="noopener noreferrer"
              :class="NAVIGATION_LINK"
            >
              Source code of md2-api<span class="sr-only"> (opens GitHub)</span>
              <ExternalLinkIcon class="size-4" aria-hidden="true" />
            </a>
          </li>
        </ul>
      </nav>
      <div class="flex flex-wrap items-center gap-x-6 gap-y-2">
        <AppearanceField />
        <p class="text-text-muted">{{ versionText }}</p>
        <p class="text-text-muted">
          Made by
          <a :href="PORTFOLIO_URL" target="_blank" rel="noopener noreferrer" :class="TEXT_LINK">
            Anthony Lalba<span class="sr-only"> (opens portfolio)</span>
            <ExternalLinkIcon class="size-4" aria-hidden="true" />
          </a>
        </p>
      </div>
    </div>
  </footer>
</template>
