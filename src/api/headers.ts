import { FALLBACK_FILE_BASENAME } from "../constants";
import type { ConversionHeaders, FormatDescriptor } from "../types/api";
import { parseContentDispositionFileName } from "./content-disposition";

const NON_NEGATIVE_INTEGER_PATTERN = /^\d+$/;

const readNonNegativeInteger = (headerValue: string | null): number | null => {
  if (headerValue === null) {
    return null;
  }
  const trimmed = headerValue.trim();
  return NON_NEGATIVE_INTEGER_PATTERN.test(trimmed) ? Number(trimmed) : null;
};

const readNonEmpty = (headerValue: string | null): string | null => {
  const trimmed = headerValue?.trim() ?? "";
  return trimmed.length > 0 ? trimmed : null;
};

export const fallbackFileName = (format: FormatDescriptor): string =>
  `${FALLBACK_FILE_BASENAME}.${format.fileExtension}`;

export const readConversionHeaders = (
  headers: Headers,
  format: FormatDescriptor,
): ConversionHeaders => ({
  fileName:
    parseContentDispositionFileName(headers.get("Content-Disposition")) ?? fallbackFileName(format),
  durationMs: readNonNegativeInteger(headers.get("X-Convert-Ms")),
  outputFormatId: readNonEmpty(headers.get("X-Output-Format")) ?? format.id,
  warningCount: readNonNegativeInteger(headers.get("X-Conversion-Warnings")),
  mediaType: readNonEmpty(headers.get("Content-Type")) ?? format.mediaType,
});
