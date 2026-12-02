import { describe, expect, it } from "vitest";
import {
  KNOWN_ERROR_CODES,
  classifyErrorResponse,
  parseRetryAfterHeader,
  resolveRetryAfterSeconds,
  toErrorCode,
} from "../../../src/api/failures";
import { RETRY_AFTER_FALLBACK_SECONDS } from "../../../src/constants";
import { ERROR_FIXTURES } from "../../helpers/unit-fixtures";
import { jsonResponse, textResponse } from "../../helpers/unit-http";
import errorInternal from "../../fixtures/api/error-internal.json";
import errorOverloaded from "../../fixtures/api/error-overloaded.json";
import errorRateLimited from "../../fixtures/api/error-rate-limited.json";

const errorBody = (code: string, details: object = {}, requestId?: string): object => ({
  error: {
    code,
    message: "Message from the API.",
    details,
    ...(requestId === undefined ? {} : { requestId }),
  },
});

describe("classifyErrorResponse, table of section 5.4", () => {
  it("classifies a response outside 2xx with a valid error body as http", async () => {
    await expect(classifyErrorResponse(jsonResponse(errorInternal, 500))).resolves.toStrictEqual({
      kind: "http",
      status: 500,
      code: "INTERNAL",
      requestId: "a0f1a2b3-4c5d-4e6f-9182-93a4b5c6d7e8",
      retryAfterSeconds: null,
    });
  });

  it("classifies a response outside 2xx with a body that is not JSON as unexpected", async () => {
    await expect(
      classifyErrorResponse(textResponse("<html>Bad Gateway</html>", 502)),
    ).resolves.toStrictEqual({ kind: "unexpected", status: 502 });
  });

  it("classifies a response outside 2xx with a JSON body that is not the error body as unexpected", async () => {
    await expect(
      classifyErrorResponse(jsonResponse({ message: "Not Found" }, 404)),
    ).resolves.toStrictEqual({ kind: "unexpected", status: 404 });
  });

  it("classifies a response outside 2xx with an empty body as unexpected", async () => {
    await expect(classifyErrorResponse(textResponse("", 500))).resolves.toStrictEqual({
      kind: "unexpected",
      status: 500,
    });
  });
});

describe("classifyErrorResponse, codes of appendix B", () => {
  it("covers every known code and the unknown code", () => {
    expect(ERROR_FIXTURES.map((fixture) => fixture.code)).toStrictEqual([
      ...KNOWN_ERROR_CODES,
      "UNKNOWN",
    ]);
  });

  it.each(ERROR_FIXTURES)(
    "classifies $file as $code",
    async ({ body, code, status, retryAfterSeconds }) => {
      await expect(classifyErrorResponse(jsonResponse(body, status))).resolves.toStrictEqual({
        kind: "http",
        status,
        code,
        requestId: body.error.requestId,
        retryAfterSeconds,
      });
    },
  );
});

describe("classifyErrorResponse, request id", () => {
  it("prefers the request id of the body over the header", async () => {
    const failure = await classifyErrorResponse(
      jsonResponse(errorBody("INTERNAL", {}, "from-body"), 500, { "X-Request-Id": "from-header" }),
    );
    expect(failure).toMatchObject({ requestId: "from-body" });
  });

  it("reads the request id from the header when the body has none", async () => {
    const failure = await classifyErrorResponse(
      jsonResponse(errorBody("INTERNAL"), 500, { "X-Request-Id": "from-header" }),
    );
    expect(failure).toMatchObject({ requestId: "from-header" });
  });

  it("leaves the request id null when neither the body nor the header carries one", async () => {
    const failure = await classifyErrorResponse(jsonResponse(errorBody("INTERNAL"), 500));
    expect(failure).toMatchObject({ requestId: null });
  });
});

describe("classifyErrorResponse, Retry-After", () => {
  it("reads retryAfterSeconds from the Retry-After header first", async () => {
    const failure = await classifyErrorResponse(
      jsonResponse(errorRateLimited, 429, { "Retry-After": "12" }),
    );
    expect(failure).toMatchObject({ code: "RATE_LIMITED", retryAfterSeconds: 12 });
  });

  it("reads retryAfterSeconds from the body when the header is absent", async () => {
    const failure = await classifyErrorResponse(jsonResponse(errorRateLimited, 429));
    expect(failure).toMatchObject({ retryAfterSeconds: 23 });
  });

  it("reads retryAfterSeconds from the body when the header is not a number of seconds", async () => {
    const failure = await classifyErrorResponse(
      jsonResponse(errorOverloaded, 503, { "Retry-After": "Wed, 21 Oct 2026 07:28:00 GMT" }),
    );
    expect(failure).toMatchObject({ code: "OVERLOADED", retryAfterSeconds: 5 });
  });

  it("falls back to RETRY_AFTER_FALLBACK_SECONDS without header or body value", async () => {
    const failure = await classifyErrorResponse(jsonResponse(errorBody("OVERLOADED"), 503));
    expect(failure).toMatchObject({ retryAfterSeconds: RETRY_AFTER_FALLBACK_SECONDS });
    expect(RETRY_AFTER_FALLBACK_SECONDS).toBe(5);
  });

  it("falls back when the body has no details at all", async () => {
    const failure = await classifyErrorResponse(
      jsonResponse({ error: { code: "RATE_LIMITED", message: "Slow down." } }, 429),
    );
    expect(failure).toMatchObject({ retryAfterSeconds: 5 });
  });

  it("leaves retryAfterSeconds null for a status other than 429 and 503", async () => {
    const failure = await classifyErrorResponse(
      jsonResponse(errorBody("INTERNAL", { retryAfterSeconds: 30 }), 500, { "Retry-After": "30" }),
    );
    expect(failure).toMatchObject({ retryAfterSeconds: null });
  });
});

describe("toErrorCode", () => {
  it.each(KNOWN_ERROR_CODES)("keeps the known code %s", (code) => {
    expect(toErrorCode(code)).toBe(code);
  });

  it.each(["SOMETHING_NEW", "rate_limited", "", "UNKNOWN"])("maps %j to UNKNOWN", (code) => {
    expect(toErrorCode(code)).toBe("UNKNOWN");
  });
});

describe("parseRetryAfterHeader", () => {
  it.each([
    { header: "0", seconds: 0 },
    { header: "30", seconds: 30 },
    { header: " 7 ", seconds: 7 },
  ])("reads $header as $seconds seconds", ({ header, seconds }) => {
    expect(parseRetryAfterHeader(header)).toBe(seconds);
  });

  it.each([null, "", "-1", "1.5", "soon", "Wed, 21 Oct 2026 07:28:00 GMT"])(
    "returns null for %j",
    (header) => {
      expect(parseRetryAfterHeader(header)).toBeNull();
    },
  );
});

describe("resolveRetryAfterSeconds", () => {
  it.each([429, 503])("resolves a delay for status %i", (status) => {
    expect(resolveRetryAfterSeconds(status, null, null)).toBe(5);
    expect(resolveRetryAfterSeconds(status, null, 9)).toBe(9);
    expect(resolveRetryAfterSeconds(status, "4", 9)).toBe(4);
  });

  it.each([400, 404, 500, 502, 504])("returns null for status %i", (status) => {
    expect(resolveRetryAfterSeconds(status, "4", 9)).toBeNull();
  });
});
