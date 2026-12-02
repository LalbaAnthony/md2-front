import { describe, expect, it } from "vitest";
import { parseErrorBody, readErrorBody } from "../../../src/validation/error-body";
import { jsonResponse, textResponse } from "../../helpers/unit-http";
import errorRateLimited from "../../fixtures/api/error-rate-limited.json";
import errorThemeNotFound from "../../fixtures/api/error-theme-not-found.json";
import errorUnknownCode from "../../fixtures/api/error-unknown-code.json";

describe("parseErrorBody", () => {
  it("accepts an error body with a known code", () => {
    expect(parseErrorBody(errorThemeNotFound)).toStrictEqual({
      error: {
        code: "THEME_NOT_FOUND",
        message: "Unknown theme: nope",
        details: {},
        requestId: "391559bd-3fd3-4e84-bc64-acf222143017",
      },
    });
  });

  it("keeps retryAfterSeconds from the details", () => {
    expect(parseErrorBody(errorRateLimited)?.error.details?.retryAfterSeconds).toBe(23);
  });

  it("accepts an error body with an unknown code", () => {
    expect(parseErrorBody(errorUnknownCode)?.error.code).toBe("SOMETHING_NEW");
  });

  it("accepts an error body without details and without requestId", () => {
    expect(parseErrorBody({ error: { code: "INTERNAL", message: "Failed." } })).toStrictEqual({
      error: { code: "INTERNAL", message: "Failed." },
    });
  });

  it("drops a retryAfterSeconds that is not a non-negative integer", () => {
    expect(
      parseErrorBody({
        error: { code: "OVERLOADED", message: "Busy.", details: { retryAfterSeconds: -3 } },
      })?.error.details?.retryAfterSeconds,
    ).toBeUndefined();
    expect(
      parseErrorBody({
        error: { code: "OVERLOADED", message: "Busy.", details: { retryAfterSeconds: 1.5 } },
      })?.error.details?.retryAfterSeconds,
    ).toBeUndefined();
  });

  it("drops details that are not an object", () => {
    expect(
      parseErrorBody({ error: { code: "INTERNAL", message: "Failed.", details: "stack" } })?.error
        .details,
    ).toBeUndefined();
  });

  it("drops a requestId that is empty or not a string", () => {
    expect(
      parseErrorBody({ error: { code: "INTERNAL", message: "Failed.", requestId: "" } })?.error
        .requestId,
    ).toBeUndefined();
    expect(
      parseErrorBody({ error: { code: "INTERNAL", message: "Failed.", requestId: 42 } })?.error
        .requestId,
    ).toBeUndefined();
  });

  it.each([
    { name: "null", body: null },
    { name: "a string", body: "Internal Server Error" },
    { name: "an object without error", body: { message: "Failed." } },
    { name: "an error that is not an object", body: { error: "INTERNAL" } },
    { name: "an error without code", body: { error: { message: "Failed." } } },
    { name: "an empty code", body: { error: { code: "", message: "Failed." } } },
    { name: "a code that is not a string", body: { error: { code: 500, message: "Failed." } } },
    { name: "an error without message", body: { error: { code: "INTERNAL" } } },
  ])("rejects a malformed body: $name", ({ body }) => {
    expect(parseErrorBody(body)).toBeNull();
  });
});

describe("readErrorBody", () => {
  it("reads an error body from a JSON response", async () => {
    await expect(readErrorBody(jsonResponse(errorThemeNotFound, 404))).resolves.toStrictEqual(
      parseErrorBody(errorThemeNotFound),
    );
  });

  it("returns null for a body that is not JSON", async () => {
    await expect(readErrorBody(textResponse("Bad Gateway", 502))).resolves.toBeNull();
  });

  it("returns null for a JSON body that is not an error body", async () => {
    await expect(readErrorBody(jsonResponse({ status: "down" }, 503))).resolves.toBeNull();
  });
});
