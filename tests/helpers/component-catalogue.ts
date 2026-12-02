import { vi } from "vitest";
import { listFormats, listThemes, readTheme } from "../../src/api/client";
import type {
  ApiFailure,
  ApiResult,
  FormatDescriptor,
  ThemeDetail,
  ThemeSummary,
} from "../../src/types/api";
import { parseFormatList, parseThemeDetail, parseThemeList } from "../../src/validation/api";
import formatList from "../fixtures/api/format-list.json";
import themeDetailAcademic from "../fixtures/api/theme-detail-academic.json";
import themeDetailCorporate from "../fixtures/api/theme-detail-corporate.json";
import themeDetailDefault from "../fixtures/api/theme-detail-default.json";
import themeDetailTechnical from "../fixtures/api/theme-detail-technical.json";
import themeList from "../fixtures/api/theme-list.json";

const THEME_DETAIL_FIXTURES = new Map<string, object>([
  ["default", themeDetailDefault],
  ["corporate", themeDetailCorporate],
  ["academic", themeDetailAcademic],
  ["technical", themeDetailTechnical],
]);

export const RATE_LIMITED_FAILURE: ApiFailure = {
  kind: "http",
  status: 429,
  code: "RATE_LIMITED",
  requestId: "6f1e9c0c-3b1d-4c8e-9a51-2f0b6d1e7a42",
  retryAfterSeconds: 23,
};

export const NETWORK_FAILURE: ApiFailure = { kind: "network" };

export const fixtureThemes = (): readonly ThemeSummary[] => {
  const parsed = parseThemeList(themeList);
  if (parsed === null) {
    throw new Error("The theme list fixture is invalid.");
  }
  return parsed.themes;
};

export const fixtureFormats = (): readonly FormatDescriptor[] => {
  const parsed = parseFormatList(formatList);
  if (parsed === null) {
    throw new Error("The format list fixture is invalid.");
  }
  return parsed.formats;
};

export const docxFormat = (): FormatDescriptor => {
  const [format] = fixtureFormats();
  if (format === undefined) {
    throw new Error("The format list fixture holds no format.");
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

export const fixtureThemeDetail = (themeId: string): ThemeDetail => {
  const parsed = parseThemeDetail(THEME_DETAIL_FIXTURES.get(themeId));
  if (parsed === null) {
    throw new Error(`No valid theme detail fixture for ${themeId}.`);
  }
  return parsed;
};

export const succeeded = <T>(value: T): ApiResult<T> => ({ ok: true, value });

export const failed = <T>(failure: ApiFailure): ApiResult<T> => ({ ok: false, failure });

export const serveCatalogue = (formats: readonly FormatDescriptor[] = fixtureFormats()): void => {
  vi.mocked(listThemes).mockResolvedValue(succeeded(fixtureThemes()));
  vi.mocked(listFormats).mockResolvedValue(succeeded(formats));
  vi.mocked(readTheme).mockImplementation((themeId) =>
    Promise.resolve(succeeded(fixtureThemeDetail(themeId))),
  );
};

export const failCatalogue = (failure: ApiFailure): void => {
  vi.mocked(listThemes).mockResolvedValue(failed(failure));
  vi.mocked(listFormats).mockResolvedValue(succeeded(fixtureFormats()));
  vi.mocked(readTheme).mockImplementation((themeId) =>
    Promise.resolve(succeeded(fixtureThemeDetail(themeId))),
  );
};
