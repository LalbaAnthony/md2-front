import { describe, expect, it } from "vitest";
import { parseBuildEnv, readAppConfig } from "../../../src/validation/config";
import type { ConfigReadResult } from "../../../src/types/config";

const VALID_ENV = {
  VITE_API_BASE_URL: "https://md2-api.dev-it.app",
  VITE_MAX_REQUEST_BYTES: "2000000",
  VITE_APP_COMMIT: "abc1234",
  VITE_APP_VERSION: "0.1.0",
} as const;

const issuesOf = (result: ConfigReadResult): readonly string[] => (result.ok ? [] : result.issues);

describe("parseBuildEnv", () => {
  it("accepts the production values", () => {
    expect(parseBuildEnv(VALID_ENV)).toStrictEqual({
      ok: true,
      config: {
        apiBaseUrl: "https://md2-api.dev-it.app",
        maxRequestBytes: 2_000_000,
        appCommit: "abc1234",
        appVersion: "0.1.0",
      },
    });
  });

  it("accepts the development values", () => {
    expect(
      parseBuildEnv({
        ...VALID_ENV,
        VITE_API_BASE_URL: "http://localhost:3000",
        VITE_APP_COMMIT: "local",
      }),
    ).toStrictEqual({
      ok: true,
      config: {
        apiBaseUrl: "http://localhost:3000",
        maxRequestBytes: 2_000_000,
        appCommit: "local",
        appVersion: "0.1.0",
      },
    });
  });

  it.each(["http://127.0.0.1:8080", "https://api.example.com"])(
    "accepts the API base URL %s",
    (url) => {
      expect(parseBuildEnv({ ...VALID_ENV, VITE_API_BASE_URL: url }).ok).toBe(true);
    },
  );

  it.each([
    { name: "a trailing slash", url: "https://md2-api.dev-it.app/" },
    { name: "a path", url: "https://md2-api.dev-it.app/v1" },
    { name: "a query string", url: "https://md2-api.dev-it.app?debug=1" },
    { name: "a fragment", url: "https://md2-api.dev-it.app#top" },
    { name: "credentials", url: "https://user:secret@md2-api.dev-it.app" },
    { name: "an ftp scheme", url: "ftp://md2-api.dev-it.app" },
    { name: "no scheme", url: "md2-api.dev-it.app" },
    { name: "a relative path", url: "/api" },
    { name: "an empty value", url: "" },
  ])("rejects an API base URL with $name", ({ url }) => {
    expect(issuesOf(parseBuildEnv({ ...VALID_ENV, VITE_API_BASE_URL: url }))).toStrictEqual([
      "VITE_API_BASE_URL must be an absolute http or https URL without path or trailing slash",
    ]);
  });

  it("converts the maximum request size to a number", () => {
    const result = parseBuildEnv({ ...VALID_ENV, VITE_MAX_REQUEST_BYTES: "1" });
    expect(result.ok ? result.config.maxRequestBytes : null).toBe(1);
  });

  it.each(["0", "-1", "1.5", "2e6", "02000000", " 2000000", "two million", ""])(
    "rejects the maximum request size %j",
    (value) => {
      expect(
        issuesOf(parseBuildEnv({ ...VALID_ENV, VITE_MAX_REQUEST_BYTES: value })),
      ).toStrictEqual(["VITE_MAX_REQUEST_BYTES must be a positive integer"]);
    },
  );

  it("rejects a maximum request size beyond the safe integer range", () => {
    expect(
      issuesOf(parseBuildEnv({ ...VALID_ENV, VITE_MAX_REQUEST_BYTES: "9007199254740993" })),
    ).toStrictEqual(["VITE_MAX_REQUEST_BYTES must be a safe integer"]);
  });

  it.each(["abc1234", "ABCDEF0", "0123456", "local"])("accepts the commit %j", (commit) => {
    expect(parseBuildEnv({ ...VALID_ENV, VITE_APP_COMMIT: commit }).ok).toBe(true);
  });

  it.each(["abc123", "abc12345", "abc123g", "LOCAL", "", "abc1234567890abcdef"])(
    "rejects the commit %j",
    (commit) => {
      expect(issuesOf(parseBuildEnv({ ...VALID_ENV, VITE_APP_COMMIT: commit }))).toStrictEqual([
        "VITE_APP_COMMIT must be 7 hexadecimal characters or local",
      ]);
    },
  );

  it("rejects an empty version", () => {
    expect(issuesOf(parseBuildEnv({ ...VALID_ENV, VITE_APP_VERSION: "" }))).toStrictEqual([
      "VITE_APP_VERSION must not be empty",
    ]);
  });

  it("reports every missing variable by name", () => {
    const issues = issuesOf(parseBuildEnv({}));
    expect(issues.map((issue) => issue.split(" ")[0])).toStrictEqual([
      "VITE_API_BASE_URL",
      "VITE_MAX_REQUEST_BYTES",
      "VITE_APP_COMMIT",
      "VITE_APP_VERSION",
    ]);
  });

  it("rejects values that are not strings", () => {
    expect(parseBuildEnv({ ...VALID_ENV, VITE_MAX_REQUEST_BYTES: 2_000_000 }).ok).toBe(false);
  });

  it("rejects an input that is not an object", () => {
    expect(parseBuildEnv(null).ok).toBe(false);
  });
});

describe("readAppConfig", () => {
  it("reads the build variables of the test environment", () => {
    expect(readAppConfig()).toStrictEqual({
      ok: true,
      config: {
        apiBaseUrl: "http://localhost:3000",
        maxRequestBytes: 2_000_000,
        appCommit: "local",
        appVersion: "0.1.0",
      },
    });
  });
});
