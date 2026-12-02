import { RETRY_AFTER_FALLBACK_SECONDS } from "../constants";
import type { ApiFailure, ErrorCode, KnownErrorCode } from "../types/api";
import { readErrorBody } from "../validation/error-body";

export const KNOWN_ERROR_CODES = [
  "VALIDATION_ERROR",
  "PAYLOAD_TOO_LARGE",
  "NESTING_TOO_DEEP",
  "THEME_NOT_FOUND",
  "FORMAT_NOT_FOUND",
  "NOT_ACCEPTABLE",
  "UNSUPPORTED_NODE",
  "UNSUPPORTED_FEATURE",
  "DIRECTIVE_ERROR",
  "IMAGE_ERROR",
  "THEME_EXTENSION_ERROR",
  "CONVERSION_TIMEOUT",
  "RATE_LIMITED",
  "OVERLOADED",
  "INTERNAL",
] as const satisfies readonly KnownErrorCode[];

const RETRYABLE_STATUSES: readonly number[] = [429, 503];
const DELAY_SECONDS_PATTERN = /^\d+$/;
const REQUEST_ID_HEADER = "X-Request-Id";
const RETRY_AFTER_HEADER = "Retry-After";

export const toErrorCode = (code: string): ErrorCode =>
  KNOWN_ERROR_CODES.find((known) => known === code) ?? "UNKNOWN";

export const parseRetryAfterHeader = (headerValue: string | null): number | null => {
  if (headerValue === null) {
    return null;
  }
  const trimmed = headerValue.trim();
  return DELAY_SECONDS_PATTERN.test(trimmed) ? Number(trimmed) : null;
};

export const resolveRetryAfterSeconds = (
  status: number,
  headerValue: string | null,
  bodySeconds: number | null,
): number | null => {
  if (!RETRYABLE_STATUSES.includes(status)) {
    return null;
  }
  return parseRetryAfterHeader(headerValue) ?? bodySeconds ?? RETRY_AFTER_FALLBACK_SECONDS;
};

export const classifyErrorResponse = async (response: Response): Promise<ApiFailure> => {
  const body = await readErrorBody(response);
  if (body === null) {
    return { kind: "unexpected", status: response.status };
  }
  return {
    kind: "http",
    status: response.status,
    code: toErrorCode(body.error.code),
    requestId: body.error.requestId ?? response.headers.get(REQUEST_ID_HEADER),
    retryAfterSeconds: resolveRetryAfterSeconds(
      response.status,
      response.headers.get(RETRY_AFTER_HEADER),
      body.error.details?.retryAfterSeconds ?? null,
    ),
  };
};
