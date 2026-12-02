import type { ApiFailure, ErrorCode, HttpFailure } from "../types/api";
import type { SuccessSummaryInput } from "../types/conversion";
import type { FileImportFailure, RemoteImportFailure } from "../types/import";
import { formatBytes } from "./size";

const httpFailureMessage = (failure: HttpFailure, limitBytes: number): string => {
  const code: ErrorCode = failure.code;
  const seconds = String(failure.retryAfterSeconds ?? 0);
  switch (code) {
    case "VALIDATION_ERROR":
      return "The service rejected the request as invalid.";
    case "PAYLOAD_TOO_LARGE":
      return `The document is too large to convert. The limit is ${formatBytes(limitBytes)}.`;
    case "NESTING_TOO_DEEP":
      return "The document nests lists or quotations too deeply to convert.";
    case "THEME_NOT_FOUND":
      return "The selected theme is no longer available. Another theme has been selected.";
    case "FORMAT_NOT_FOUND":
      return "The selected format is no longer available. Another format has been selected.";
    case "NOT_ACCEPTABLE":
      return "The service cannot produce the requested format.";
    case "UNSUPPORTED_NODE":
      return "The document contains Markdown that cannot be converted, such as raw HTML. Remove it, or turn off strict mode.";
    case "UNSUPPORTED_FEATURE":
      return "The document uses a construct this format cannot render exactly. Turn off strict mode to convert it with a fallback.";
    case "DIRECTIVE_ERROR":
      return "A directive is unknown or has invalid attributes. Check the syntax guide.";
    case "IMAGE_ERROR":
      return "An image could not be included. This service does not fetch remote or local images.";
    case "THEME_EXTENSION_ERROR":
      return "The selected theme is misconfigured for this format. Choose another theme.";
    case "CONVERSION_TIMEOUT":
      return "The conversion took too long. Try a shorter document.";
    case "RATE_LIMITED":
      return `Conversion limit reached. You can convert again in ${seconds} s.`;
    case "OVERLOADED":
      return `The service is busy. You can convert again in ${seconds} s.`;
    case "INTERNAL":
      return "The service failed unexpectedly.";
    case "UNKNOWN":
      return `The service returned an error (HTTP ${String(failure.status)}).`;
  }
};

export const failureMessage = (failure: ApiFailure, limitBytes: number): string => {
  switch (failure.kind) {
    case "http":
      return httpFailureMessage(failure, limitBytes);
    case "unexpected":
      return `The service returned an unexpected response (HTTP ${String(failure.status)}).`;
    case "network":
      return "The service could not be reached. Check your connection and try again.";
    case "timeout":
      return "The service did not answer in time. Try again.";
  }
};

export const successSummary = (input: SuccessSummaryInput): string => {
  const target = `${input.formatLabel} (.${input.fileExtension})`;
  return input.durationMs === null
    ? `Converted to ${target}.`
    : `Converted to ${target} in ${String(input.durationMs)} ms.`;
};

export const warningSentence = (warningCount: number | null): string | null => {
  if (warningCount === null || warningCount <= 0) {
    return null;
  }
  return warningCount === 1
    ? "1 warning: a construct was converted with a fallback."
    : `${String(warningCount)} warnings: some constructs were converted with a fallback.`;
};

export const CATALOGUE_FAILURE_HEADING = "Themes and formats could not be loaded.";

export const CONVERT_REASONS = {
  catalogueLoading: "Loading themes and formats...",
  catalogueFailed: "Themes and formats are unavailable.",
  emptyDocument: "The document is empty.",
  tooLarge: "The document is too large.",
  invalidFilename: "Fix the file name.",
} as const;

export const countdownReason = (seconds: number): string =>
  `Available again in ${String(seconds)} s`;

export const STORAGE_FAILURE_NOTICE =
  "This browser could not save your document. Changes will be lost when you close the page.";

export const openedMessage = (sourceName: string): string => `Opened ${sourceName}.`;

export const themeFallbackMessage = (savedThemeId: string, selectedLabel: string): string =>
  `The theme ${savedThemeId} saved in this browser is no longer available. ${selectedLabel} is selected.`;

export const formatFallbackMessage = (savedFormatId: string, selectedLabel: string): string =>
  `The format ${savedFormatId} saved in this browser is no longer available. ${selectedLabel} is selected.`;

export const fileImportMessage = (reason: FileImportFailure, limitBytes: number): string => {
  switch (reason) {
    case "several-files":
      return "Drop one file at a time.";
    case "too-large":
      return `This file is too large to convert (limit ${formatBytes(limitBytes)}).`;
    case "not-text":
      return "This file is not UTF-8 text.";
  }
};

export const URL_INPUT_MESSAGES = {
  invalid: "Enter a full URL, starting with https://.",
  "not-https": "Only https URLs can be opened.",
} as const;

export const remoteImportMessage = (failure: RemoteImportFailure, limitBytes: number): string => {
  switch (failure.kind) {
    case "network":
      return "The file could not be fetched. The server may not allow downloads from other websites, or it is unreachable.";
    case "timeout":
      return "The server did not answer in time.";
    case "status":
      return `The server answered with an error (HTTP ${String(failure.status)}).`;
    case "too-large":
      return `This file is too large to convert (limit ${formatBytes(limitBytes)}).`;
    case "not-text":
      return "This URL does not point to a text file.";
  }
};

export const replaceConfirmationMessage = (sourceName: string): string =>
  `The editor content will be replaced by ${sourceName}.`;
