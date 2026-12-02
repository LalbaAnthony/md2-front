import { defineStore } from "pinia";
import { computed, reactive, ref } from "vue";
import {
  DEFAULT_FORMAT_ID,
  DEFAULT_THEME_ID,
  FILENAME_MAX_LENGTH,
  FILENAME_PATTERN,
} from "../constants";
import type { FormatDescriptor, ThemeSummary } from "../types/api";
import type {
  MetadataFields,
  MetadataListKey,
  MetadataTextKey,
  SelectionOutcome,
  SettingsSnapshot,
  TriStateChoice,
} from "../types/settings";

export const emptyMetadata = (): MetadataFields => ({
  title: "",
  subtitle: "",
  authors: [],
  date: "",
  subject: "",
  keywords: [],
  language: "",
});

export const defaultSettings = (): SettingsSnapshot => ({
  themeId: DEFAULT_THEME_ID,
  formatId: DEFAULT_FORMAT_ID,
  tableOfContents: "theme",
  titlePage: "theme",
  strict: false,
  metadata: emptyMetadata(),
  filename: "",
});

export const isValidFilename = (filename: string): boolean => {
  const trimmed = filename.trim();
  if (trimmed.length === 0) {
    return true;
  }
  return trimmed.length <= FILENAME_MAX_LENGTH && FILENAME_PATTERN.test(trimmed);
};

const pickTheme = (
  savedId: string,
  themes: readonly ThemeSummary[],
): { readonly theme: ThemeSummary | null; readonly replaced: boolean } => {
  const saved = themes.find((theme) => theme.id === savedId);
  if (saved !== undefined) {
    return { theme: saved, replaced: false };
  }
  const fallback = themes.find((theme) => theme.id === DEFAULT_THEME_ID) ?? themes[0] ?? null;
  return { theme: fallback, replaced: true };
};

const pickFormat = (
  savedId: string,
  formats: readonly FormatDescriptor[],
): { readonly format: FormatDescriptor | null; readonly replaced: boolean } => {
  const saved = formats.find((format) => format.id === savedId);
  if (saved !== undefined) {
    return { format: saved, replaced: false };
  }
  const fallback = formats.find((format) => format.id === DEFAULT_FORMAT_ID) ?? formats[0] ?? null;
  return { format: fallback, replaced: true };
};

export const resolveSelection = (
  savedThemeId: string,
  savedFormatId: string,
  themes: readonly ThemeSummary[],
  formats: readonly FormatDescriptor[],
): SelectionOutcome => {
  const themePick = pickTheme(savedThemeId, themes);
  const formatPick = pickFormat(savedFormatId, formats);
  return {
    themeId: themePick.theme?.id ?? savedThemeId,
    formatId: formatPick.format?.id ?? savedFormatId,
    fallbackThemeLabel: themePick.replaced ? (themePick.theme?.label ?? null) : null,
    fallbackFormatLabel: formatPick.replaced ? (formatPick.format?.label ?? null) : null,
  };
};

export const useSettingsStore = defineStore("settings", () => {
  const initial = defaultSettings();
  const themeId = ref(initial.themeId);
  const formatId = ref(initial.formatId);
  const tableOfContents = ref<TriStateChoice>(initial.tableOfContents);
  const titlePage = ref<TriStateChoice>(initial.titlePage);
  const strict = ref(initial.strict);
  const metadata = reactive<MetadataFields>(emptyMetadata());
  const filename = ref(initial.filename);
  const limitationsRevealRequest = ref(0);

  const filenameValid = computed(() => isValidFilename(filename.value));

  const snapshot = computed<SettingsSnapshot>(() => ({
    themeId: themeId.value,
    formatId: formatId.value,
    tableOfContents: tableOfContents.value,
    titlePage: titlePage.value,
    strict: strict.value,
    metadata: {
      title: metadata.title,
      subtitle: metadata.subtitle,
      authors: [...metadata.authors],
      date: metadata.date,
      subject: metadata.subject,
      keywords: [...metadata.keywords],
      language: metadata.language,
    },
    filename: filename.value,
  }));

  const applySnapshot = (next: SettingsSnapshot): void => {
    themeId.value = next.themeId;
    formatId.value = next.formatId;
    tableOfContents.value = next.tableOfContents;
    titlePage.value = next.titlePage;
    strict.value = next.strict;
    metadata.title = next.metadata.title;
    metadata.subtitle = next.metadata.subtitle;
    metadata.authors = [...next.metadata.authors];
    metadata.date = next.metadata.date;
    metadata.subject = next.metadata.subject;
    metadata.keywords = [...next.metadata.keywords];
    metadata.language = next.metadata.language;
    filename.value = next.filename;
  };

  const reset = (): void => {
    applySnapshot(defaultSettings());
  };

  const setMetadataText = (key: MetadataTextKey, text: string): void => {
    metadata[key] = text;
  };

  const setMetadataList = (key: MetadataListKey, entries: readonly string[]): void => {
    metadata[key] = [...entries];
  };

  const requestLimitationsReveal = (): void => {
    limitationsRevealRequest.value += 1;
  };

  return {
    themeId,
    formatId,
    tableOfContents,
    titlePage,
    strict,
    metadata,
    filename,
    filenameValid,
    snapshot,
    limitationsRevealRequest,
    applySnapshot,
    reset,
    setMetadataText,
    setMetadataList,
    requestLimitationsReveal,
  };
});
