import { parseFormatList, parseThemeDetail, parseThemeList } from "../../src/validation/api";
import type { FormatDescriptor, ThemeDetail, ThemeSummary } from "../../src/types/api";
import type { ErrorFixture } from "../types/unit";
import errorConversionTimeout from "../fixtures/api/error-conversion-timeout.json";
import errorDirectiveError from "../fixtures/api/error-directive-error.json";
import errorFormatNotFound from "../fixtures/api/error-format-not-found.json";
import errorImageError from "../fixtures/api/error-image-error.json";
import errorInternal from "../fixtures/api/error-internal.json";
import errorNestingTooDeep from "../fixtures/api/error-nesting-too-deep.json";
import errorNotAcceptable from "../fixtures/api/error-not-acceptable.json";
import errorOverloaded from "../fixtures/api/error-overloaded.json";
import errorPayloadTooLarge from "../fixtures/api/error-payload-too-large.json";
import errorRateLimited from "../fixtures/api/error-rate-limited.json";
import errorThemeExtensionError from "../fixtures/api/error-theme-extension-error.json";
import errorThemeNotFound from "../fixtures/api/error-theme-not-found.json";
import errorUnknownCode from "../fixtures/api/error-unknown-code.json";
import errorUnsupportedFeature from "../fixtures/api/error-unsupported-feature.json";
import errorUnsupportedNode from "../fixtures/api/error-unsupported-node.json";
import errorValidationError from "../fixtures/api/error-validation-error.json";
import formatList from "../fixtures/api/format-list.json";
import themeDetailAcademic from "../fixtures/api/theme-detail-academic.json";
import themeDetailCorporate from "../fixtures/api/theme-detail-corporate.json";
import themeDetailDefault from "../fixtures/api/theme-detail-default.json";
import themeDetailTechnical from "../fixtures/api/theme-detail-technical.json";
import themeList from "../fixtures/api/theme-list.json";

export const ERROR_FIXTURES: readonly ErrorFixture[] = [
  {
    file: "error-validation-error.json",
    body: errorValidationError,
    code: "VALIDATION_ERROR",
    status: 400,
    retryAfterSeconds: null,
  },
  {
    file: "error-payload-too-large.json",
    body: errorPayloadTooLarge,
    code: "PAYLOAD_TOO_LARGE",
    status: 413,
    retryAfterSeconds: null,
  },
  {
    file: "error-nesting-too-deep.json",
    body: errorNestingTooDeep,
    code: "NESTING_TOO_DEEP",
    status: 422,
    retryAfterSeconds: null,
  },
  {
    file: "error-theme-not-found.json",
    body: errorThemeNotFound,
    code: "THEME_NOT_FOUND",
    status: 404,
    retryAfterSeconds: null,
  },
  {
    file: "error-format-not-found.json",
    body: errorFormatNotFound,
    code: "FORMAT_NOT_FOUND",
    status: 404,
    retryAfterSeconds: null,
  },
  {
    file: "error-not-acceptable.json",
    body: errorNotAcceptable,
    code: "NOT_ACCEPTABLE",
    status: 406,
    retryAfterSeconds: null,
  },
  {
    file: "error-unsupported-node.json",
    body: errorUnsupportedNode,
    code: "UNSUPPORTED_NODE",
    status: 422,
    retryAfterSeconds: null,
  },
  {
    file: "error-unsupported-feature.json",
    body: errorUnsupportedFeature,
    code: "UNSUPPORTED_FEATURE",
    status: 422,
    retryAfterSeconds: null,
  },
  {
    file: "error-directive-error.json",
    body: errorDirectiveError,
    code: "DIRECTIVE_ERROR",
    status: 422,
    retryAfterSeconds: null,
  },
  {
    file: "error-image-error.json",
    body: errorImageError,
    code: "IMAGE_ERROR",
    status: 422,
    retryAfterSeconds: null,
  },
  {
    file: "error-theme-extension-error.json",
    body: errorThemeExtensionError,
    code: "THEME_EXTENSION_ERROR",
    status: 422,
    retryAfterSeconds: null,
  },
  {
    file: "error-conversion-timeout.json",
    body: errorConversionTimeout,
    code: "CONVERSION_TIMEOUT",
    status: 504,
    retryAfterSeconds: null,
  },
  {
    file: "error-rate-limited.json",
    body: errorRateLimited,
    code: "RATE_LIMITED",
    status: 429,
    retryAfterSeconds: 23,
  },
  {
    file: "error-overloaded.json",
    body: errorOverloaded,
    code: "OVERLOADED",
    status: 503,
    retryAfterSeconds: 5,
  },
  {
    file: "error-internal.json",
    body: errorInternal,
    code: "INTERNAL",
    status: 500,
    retryAfterSeconds: null,
  },
  {
    file: "error-unknown-code.json",
    body: errorUnknownCode,
    code: "UNKNOWN",
    status: 418,
    retryAfterSeconds: null,
  },
];

export const docxFormat = (): FormatDescriptor => {
  const format = parseFormatList(formatList)?.formats[0];
  if (format === undefined) {
    throw new Error("The format list fixture holds no valid format.");
  }
  return format;
};

export const odtFormat = (): FormatDescriptor => ({
  ...docxFormat(),
  id: "odt",
  label: "OpenDocument text",
  mediaType: "application/vnd.oasis.opendocument.text",
  fileExtension: "odt",
  caveats: [],
});

export const themeSummaries = (): readonly ThemeSummary[] => {
  const list = parseThemeList(themeList);
  if (list === null) {
    throw new Error("The theme list fixture is invalid.");
  }
  return list.themes;
};

const THEME_DETAIL_FIXTURES = {
  default: themeDetailDefault,
  corporate: themeDetailCorporate,
  academic: themeDetailAcademic,
  technical: themeDetailTechnical,
} as const;

export const themeDetail = (name: keyof typeof THEME_DETAIL_FIXTURES): ThemeDetail => {
  const detail = parseThemeDetail(THEME_DETAIL_FIXTURES[name]);
  if (detail === null) {
    throw new Error(`The ${name} theme detail fixture is invalid.`);
  }
  return detail;
};

export const defaultThemeDetail = (): ThemeDetail => themeDetail("default");
