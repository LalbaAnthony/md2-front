import type {
  ConvertRequestBody,
  ConvertRequestMetadata,
  ConvertRequestOptions,
} from "../types/api";
import type { MetadataFields, SettingsSnapshot, TriStateChoice } from "../types/settings";

const trimmedOrNull = (text: string): string | null => {
  const trimmed = text.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const nonEmptyEntries = (entries: readonly string[]): string[] | null => {
  const kept = entries.map((entry) => entry.trim()).filter((entry) => entry.length > 0);
  return kept.length > 0 ? kept : null;
};

export const buildRequestMetadata = (
  metadata: Readonly<MetadataFields>,
): ConvertRequestMetadata | null => {
  const title = trimmedOrNull(metadata.title);
  const subtitle = trimmedOrNull(metadata.subtitle);
  const authors = nonEmptyEntries(metadata.authors);
  const date = trimmedOrNull(metadata.date);
  const subject = trimmedOrNull(metadata.subject);
  const keywords = nonEmptyEntries(metadata.keywords);
  const language = trimmedOrNull(metadata.language);
  const built: ConvertRequestMetadata = {
    ...(title === null ? {} : { title }),
    ...(subtitle === null ? {} : { subtitle }),
    ...(authors === null ? {} : { author: authors }),
    ...(date === null ? {} : { date }),
    ...(subject === null ? {} : { subject }),
    ...(keywords === null ? {} : { keywords }),
    ...(language === null ? {} : { language }),
  };
  return Object.keys(built).length > 0 ? built : null;
};

const choiceToBoolean = (choice: TriStateChoice): boolean | null => {
  switch (choice) {
    case "theme":
      return null;
    case "on":
      return true;
    case "off":
      return false;
  }
};

export const buildRequestOptions = (settings: SettingsSnapshot): ConvertRequestOptions => {
  const tableOfContents = choiceToBoolean(settings.tableOfContents);
  const titlePage = choiceToBoolean(settings.titlePage);
  return {
    ...(tableOfContents === null ? {} : { tableOfContents }),
    ...(titlePage === null ? {} : { titlePage }),
    strict: settings.strict,
  };
};

export const buildConvertRequestBody = (
  markdown: string,
  settings: SettingsSnapshot,
): ConvertRequestBody => {
  const filename = trimmedOrNull(settings.filename);
  const metadata = buildRequestMetadata(settings.metadata);
  return {
    markdown,
    theme: settings.themeId,
    format: settings.formatId,
    ...(filename === null ? {} : { filename }),
    ...(metadata === null ? {} : { metadata }),
    options: buildRequestOptions(settings),
  };
};
