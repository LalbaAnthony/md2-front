import { defineStore } from "pinia";
import { computed, ref, shallowReactive, shallowRef, watch } from "vue";
import { listFormats, listThemes, readTheme } from "../api/client";
import { formatFallbackMessage, themeFallbackMessage } from "../conversion/messages";
import type { ApiFailure, FormatDescriptor, ThemeDetail, ThemeSummary } from "../types/api";
import type { CatalogueStatus } from "../types/settings";
import { resolveSelection, useSettingsStore } from "./settings";
import { useStatusStore } from "./status";

const detailKey = (theme: ThemeSummary): string => `${theme.id}@${theme.hash}`;

export const useCatalogueStore = defineStore("catalogue", () => {
  const settings = useSettingsStore();
  const status = useStatusStore();

  const loadState = ref<CatalogueStatus>("loading");
  const themes = shallowRef<readonly ThemeSummary[]>([]);
  const formats = shallowRef<readonly FormatDescriptor[]>([]);
  const failure = shallowRef<ApiFailure | null>(null);
  const details = shallowReactive(new Map<string, ThemeDetail>());
  const pendingDetails = new Set<string>();
  let loadGeneration = 0;

  const selectedTheme = computed(
    () => themes.value.find((theme) => theme.id === settings.themeId) ?? null,
  );

  const selectedFormat = computed(
    () => formats.value.find((format) => format.id === settings.formatId) ?? null,
  );

  const selectedThemeDetail = computed(() => {
    const theme = selectedTheme.value;
    return theme === null ? null : (details.get(detailKey(theme)) ?? null);
  });

  const selectedCaveats = computed<readonly string[]>(() => {
    const format = selectedFormat.value;
    if (format === null) {
      return [];
    }
    return selectedThemeDetail.value?.caveats[format.id] ?? format.caveats;
  });

  const formatById = (formatId: string): FormatDescriptor | null =>
    formats.value.find((format) => format.id === formatId) ?? null;

  const loadThemeDetail = async (theme: ThemeSummary): Promise<void> => {
    const key = detailKey(theme);
    if (details.has(key) || pendingDetails.has(key)) {
      return;
    }
    pendingDetails.add(key);
    const result = await readTheme(theme.id);
    pendingDetails.delete(key);
    if (result.ok) {
      details.set(key, result.value);
    }
  };

  const applySelectionRules = (announce: boolean): void => {
    const outcome = resolveSelection(
      settings.themeId,
      settings.formatId,
      themes.value,
      formats.value,
    );
    const savedThemeId = settings.themeId;
    const savedFormatId = settings.formatId;
    settings.themeId = outcome.themeId;
    settings.formatId = outcome.formatId;
    if (!announce) {
      return;
    }
    if (outcome.fallbackThemeLabel !== null) {
      status.announce(themeFallbackMessage(savedThemeId, outcome.fallbackThemeLabel));
    } else if (outcome.fallbackFormatLabel !== null) {
      status.announce(formatFallbackMessage(savedFormatId, outcome.fallbackFormatLabel));
    }
  };

  const load = async (options: { readonly announce: boolean }): Promise<void> => {
    loadGeneration += 1;
    const generation = loadGeneration;
    loadState.value = "loading";
    const [themeResult, formatResult] = await Promise.all([listThemes(), listFormats()]);
    if (generation !== loadGeneration) {
      return;
    }
    if (!themeResult.ok || !formatResult.ok) {
      const reason = themeResult.ok
        ? formatResult.ok
          ? null
          : formatResult.failure
        : themeResult.failure;
      failure.value = reason;
      loadState.value = "failed";
      if (reason?.kind === "http" && reason.retryAfterSeconds !== null) {
        status.startCountdown(reason.retryAfterSeconds);
      }
      return;
    }
    themes.value = themeResult.value;
    formats.value = formatResult.value;
    failure.value = null;
    loadState.value = "ready";
    if (options.announce) {
      status.clearFailure();
    }
    applySelectionRules(options.announce);
  };

  watch(
    selectedTheme,
    (theme) => {
      if (theme !== null) {
        void loadThemeDetail(theme);
      }
    },
    { immediate: true },
  );

  return {
    loadState,
    themes,
    formats,
    failure,
    selectedTheme,
    selectedFormat,
    selectedThemeDetail,
    selectedCaveats,
    formatById,
    load,
  };
});
