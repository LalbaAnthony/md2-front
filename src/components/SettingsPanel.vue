<script setup lang="ts">
import { CircleAlertIcon } from "@lucide/vue";
import { computed, useId } from "vue";
import { requireAppConfig } from "../config";
import { CATALOGUE_FAILURE_HEADING, failureMessage } from "../conversion/messages";
import { useCatalogueStore } from "../stores/catalogue";
import { useSettingsStore } from "../stores/settings";
import { useStatusStore } from "../stores/status";
import type { FormatOptionView, ThemeOptionView } from "../types/settings";
import AdvancedOptions from "./AdvancedOptions.vue";
import BaseButton from "./BaseButton.vue";
import FilenameField from "./FilenameField.vue";
import FormatField from "./FormatField.vue";
import MetadataFields from "./MetadataFields.vue";
import ThemeField from "./ThemeField.vue";
import TriStateField from "./TriStateField.vue";

const settings = useSettingsStore();
const catalogue = useCatalogueStore();
const status = useStatusStore();
const limitBytes = requireAppConfig().maxRequestBytes;
const headingId = useId();

const loading = computed(() => catalogue.loadState === "loading");

const themeOptions = computed<readonly ThemeOptionView[]>(() =>
  catalogue.themes.map((theme) => ({
    id: theme.id,
    label: theme.label,
    description: theme.description,
  })),
);

const formatOptions = computed<readonly FormatOptionView[]>(() =>
  catalogue.formats.map((format) => ({
    id: format.id,
    label: format.label,
    fileExtension: format.fileExtension,
  })),
);

const failureText = computed(() =>
  catalogue.failure === null ? null : failureMessage(catalogue.failure, limitBytes),
);

const retryLabel = computed(() =>
  status.countdownRunning ? `Try again in ${String(status.countdownRemaining)} s` : "Try again",
);

const tableOfContentsDefault = computed(
  () => catalogue.selectedThemeDetail?.theme.tableOfContents.enabled ?? null,
);

const titlePageDefault = computed(() => {
  const detail = catalogue.selectedThemeDetail;
  if (detail === null) {
    return null;
  }
  return detail.theme.chrome.titlePage?.enabled ?? false;
});

const fileExtension = computed(() => catalogue.selectedFormat?.fileExtension ?? "docx");

const retry = (): void => {
  void catalogue.load({ announce: true });
};
</script>

<template>
  <section :aria-labelledby="headingId" class="flex flex-col gap-5">
    <h2 :id="headingId" class="text-lg font-semibold">Conversion settings</h2>
    <div
      v-if="catalogue.loadState === 'failed'"
      class="flex flex-col items-start gap-3 rounded-control border border-danger bg-danger-surface p-3 text-sm"
    >
      <div class="flex gap-2">
        <CircleAlertIcon class="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
        <div class="flex flex-col gap-1">
          <p class="font-semibold">{{ CATALOGUE_FAILURE_HEADING }}</p>
          <p v-if="failureText !== null">{{ failureText }}</p>
        </div>
      </div>
      <BaseButton variant="secondary" :disabled="status.countdownRunning" @click="retry">
        {{ retryLabel }}
      </BaseButton>
    </div>
    <template v-else>
      <ThemeField
        :themes="themeOptions"
        :selected-id="settings.themeId"
        :loading="loading"
        @update:selected-id="settings.themeId = $event"
      />
      <FormatField
        :formats="formatOptions"
        :selected-id="settings.formatId"
        :loading="loading"
        :caveats="catalogue.selectedCaveats"
        :reveal-request="settings.limitationsRevealRequest"
        @update:selected-id="settings.formatId = $event"
      />
    </template>
    <TriStateField
      legend="Table of contents"
      :model-value="settings.tableOfContents"
      :theme-default="tableOfContentsDefault"
      @update:model-value="settings.tableOfContents = $event"
    />
    <TriStateField
      legend="Title page"
      :model-value="settings.titlePage"
      :theme-default="titlePageDefault"
      @update:model-value="settings.titlePage = $event"
    />
    <MetadataFields
      :metadata="settings.metadata"
      @update:text="settings.setMetadataText"
      @update:list="settings.setMetadataList"
    />
    <FilenameField
      :model-value="settings.filename"
      :file-extension="fileExtension"
      :invalid="!settings.filenameValid"
      @update:model-value="settings.filename = $event"
    />
    <AdvancedOptions :strict="settings.strict" @update:strict="settings.strict = $event" />
  </section>
</template>
