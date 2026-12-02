import { requireAppConfig } from "../config";
import {
  CATALOGUE_TIMEOUT_MS,
  CONVERT_PATH,
  CONVERT_TIMEOUT_MS,
  FORMATS_PATH,
  THEMES_PATH,
} from "../constants";
import type {
  ApiFailure,
  ApiRequest,
  ApiResult,
  ConvertResponse,
  FormatDescriptor,
  ThemeDetail,
  ThemeSummary,
} from "../types/api";
import { readFormatList, readThemeDetail, readThemeList } from "../validation/api";
import { classifyErrorResponse } from "./failures";
import { readConversionHeaders } from "./headers";
import { readBodyAsBlob, sendApiRequest } from "./http";

const failed = <T>(failure: ApiFailure): ApiResult<T> => ({ ok: false, failure });

const succeeded = <T>(value: T): ApiResult<T> => ({ ok: true, value });

const fetchJson = async <T>(
  request: ApiRequest,
  read: (response: Response) => Promise<T | null>,
): Promise<ApiResult<T>> => {
  const outcome = await sendApiRequest(requireAppConfig().apiBaseUrl, request);
  if (outcome.kind !== "response") {
    return failed({ kind: outcome.kind });
  }
  const { response } = outcome;
  if (!response.ok) {
    return failed(await classifyErrorResponse(response));
  }
  const body = await read(response);
  return body === null ? failed({ kind: "unexpected", status: response.status }) : succeeded(body);
};

const catalogueRequest = (path: string): ApiRequest => ({
  path,
  method: "GET",
  body: null,
  timeoutMs: CATALOGUE_TIMEOUT_MS,
});

export const listThemes = async (): Promise<ApiResult<readonly ThemeSummary[]>> => {
  const result = await fetchJson(catalogueRequest(THEMES_PATH), readThemeList);
  return result.ok ? succeeded(result.value.themes) : result;
};

export const readTheme = async (themeId: string): Promise<ApiResult<ThemeDetail>> =>
  fetchJson(catalogueRequest(`${THEMES_PATH}/${encodeURIComponent(themeId)}`), readThemeDetail);

export const listFormats = async (): Promise<ApiResult<readonly FormatDescriptor[]>> => {
  const result = await fetchJson(catalogueRequest(FORMATS_PATH), readFormatList);
  return result.ok ? succeeded(result.value.formats) : result;
};

export const convertDocument = async (
  serializedBody: string,
  format: FormatDescriptor,
): Promise<ApiResult<ConvertResponse>> => {
  const outcome = await sendApiRequest(requireAppConfig().apiBaseUrl, {
    path: CONVERT_PATH,
    method: "POST",
    body: serializedBody,
    timeoutMs: CONVERT_TIMEOUT_MS,
  });
  if (outcome.kind !== "response") {
    return failed({ kind: outcome.kind });
  }
  const { response, signal } = outcome;
  if (!response.ok) {
    return failed(await classifyErrorResponse(response));
  }
  const body = await readBodyAsBlob(response, signal);
  if (!body.ok) {
    return failed(body.timedOut ? { kind: "timeout" } : { kind: "network" });
  }
  const headers = readConversionHeaders(response.headers, format);
  return succeeded({ blob: new Blob([body.blob], { type: headers.mediaType }), headers });
};
