import { z } from "zod";
import type { AppConfig, ConfigReadResult } from "../types/config";

const COMMIT_PATTERN = /^(?:[0-9a-fA-F]{7}|local)$/;
const POSITIVE_INTEGER_PATTERN = /^[1-9]\d*$/;
const ALLOWED_API_PROTOCOLS: readonly string[] = ["http:", "https:"];

const isApiBaseUrl = (candidate: string): boolean => {
  if (!URL.canParse(candidate)) {
    return false;
  }
  const url = new URL(candidate);
  return ALLOWED_API_PROTOCOLS.includes(url.protocol) && url.origin === candidate;
};

export const buildEnvSchema = z.object({
  VITE_API_BASE_URL: z
    .string()
    .refine(isApiBaseUrl, "must be an absolute http or https URL without path or trailing slash"),
  VITE_MAX_REQUEST_BYTES: z
    .string()
    .regex(POSITIVE_INTEGER_PATTERN, "must be a positive integer")
    .transform(Number)
    .refine(Number.isSafeInteger, "must be a safe integer"),
  VITE_APP_COMMIT: z.string().regex(COMMIT_PATTERN, "must be 7 hexadecimal characters or local"),
  VITE_APP_VERSION: z.string().min(1, "must not be empty"),
});

const describeIssue = (issue: z.core.$ZodIssue): string =>
  `${issue.path.map(String).join(".")} ${issue.message}`;

export const parseBuildEnv = (raw: unknown): ConfigReadResult => {
  const parsed = buildEnvSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, issues: parsed.error.issues.map(describeIssue) };
  }
  const config: AppConfig = {
    apiBaseUrl: parsed.data.VITE_API_BASE_URL,
    maxRequestBytes: parsed.data.VITE_MAX_REQUEST_BYTES,
    appCommit: parsed.data.VITE_APP_COMMIT,
    appVersion: parsed.data.VITE_APP_VERSION,
  };
  return { ok: true, config };
};

export const readAppConfig = (): ConfigReadResult =>
  parseBuildEnv({
    VITE_API_BASE_URL: import.meta.env["VITE_API_BASE_URL"] as unknown,
    VITE_MAX_REQUEST_BYTES: import.meta.env["VITE_MAX_REQUEST_BYTES"] as unknown,
    VITE_APP_COMMIT: import.meta.env["VITE_APP_COMMIT"] as unknown,
    VITE_APP_VERSION: import.meta.env["VITE_APP_VERSION"] as unknown,
  });
