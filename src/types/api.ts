import type { z } from "zod";
import type { paths } from "./api-contract";
import type { apiErrorBodySchema } from "../validation/error-body";

export type ThemeListBody =
  paths["/v1/themes"]["get"]["responses"][200]["content"]["application/json"];

export type ThemeSummary = ThemeListBody["themes"][number];

export type ThemeDetail =
  paths["/v1/themes/{id}"]["get"]["responses"][200]["content"]["application/json"];

export type FormatListBody =
  paths["/v1/formats"]["get"]["responses"][200]["content"]["application/json"];

export type FormatDescriptor = FormatListBody["formats"][number];

export type ConvertRequestBody =
  paths["/v1/convert"]["post"]["requestBody"]["content"]["application/json"];

export type ConvertRequestMetadata = NonNullable<ConvertRequestBody["metadata"]>;

export type ConvertRequestOptions = NonNullable<ConvertRequestBody["options"]>;

export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>;

export type KnownErrorCode =
  | "VALIDATION_ERROR"
  | "PAYLOAD_TOO_LARGE"
  | "NESTING_TOO_DEEP"
  | "THEME_NOT_FOUND"
  | "FORMAT_NOT_FOUND"
  | "NOT_ACCEPTABLE"
  | "UNSUPPORTED_NODE"
  | "UNSUPPORTED_FEATURE"
  | "DIRECTIVE_ERROR"
  | "IMAGE_ERROR"
  | "THEME_EXTENSION_ERROR"
  | "CONVERSION_TIMEOUT"
  | "RATE_LIMITED"
  | "OVERLOADED"
  | "INTERNAL";

export type ErrorCode = KnownErrorCode | "UNKNOWN";

export interface HttpFailure {
  readonly kind: "http";
  readonly status: number;
  readonly code: ErrorCode;
  readonly requestId: string | null;
  readonly retryAfterSeconds: number | null;
}

export interface UnexpectedFailure {
  readonly kind: "unexpected";
  readonly status: number;
}

export interface NetworkFailure {
  readonly kind: "network";
}

export interface TimeoutFailure {
  readonly kind: "timeout";
}

export type ApiFailure = HttpFailure | UnexpectedFailure | NetworkFailure | TimeoutFailure;

export type ApiResult<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly failure: ApiFailure };

export type HttpOutcome =
  | { readonly kind: "response"; readonly response: Response; readonly signal: AbortSignal }
  | { readonly kind: "network" }
  | { readonly kind: "timeout" };

export interface ApiRequest {
  readonly path: string;
  readonly method: "GET" | "POST";
  readonly body: string | null;
  readonly timeoutMs: number;
}

export type BlobReadResult =
  { readonly ok: true; readonly blob: Blob } | { readonly ok: false; readonly timedOut: boolean };

export interface ConvertResponse {
  readonly blob: Blob;
  readonly headers: ConversionHeaders;
}

export interface ConversionHeaders {
  readonly fileName: string;
  readonly durationMs: number | null;
  readonly outputFormatId: string;
  readonly warningCount: number | null;
  readonly mediaType: string;
}
