import { describe, expect, it, vi } from "vitest";
import { convertDocument, listFormats, listThemes, readTheme } from "../../../src/api/client";
import { CATALOGUE_TIMEOUT_MS, CONVERT_TIMEOUT_MS } from "../../../src/constants";
import { docxFormat } from "../../helpers/unit-fixtures";
import {
  abortedByTimeout,
  fetchUntilAborted,
  jsonResponse,
  requestHeaderOf,
  requestInitOf,
  requestUrlOf,
  stubFetch,
  stubFetchRejection,
  stubFetchResponse,
  textResponse,
  timeoutError,
} from "../../helpers/unit-http";
import errorFormatNotFound from "../../fixtures/api/error-format-not-found.json";
import errorRateLimited from "../../fixtures/api/error-rate-limited.json";
import errorThemeNotFound from "../../fixtures/api/error-theme-not-found.json";
import formatList from "../../fixtures/api/format-list.json";
import themeDetailCorporate from "../../fixtures/api/theme-detail-corporate.json";
import themeList from "../../fixtures/api/theme-list.json";

const SERIALIZED_BODY = '{"markdown":"# Title","theme":"default","format":"docx"}';

const DOCX_MEDIA_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const convertResponse = (headers: Readonly<Record<string, string>>): Response =>
  new Response(new Uint8Array([80, 75, 3, 4]), { status: 200, headers });

describe("listThemes", () => {
  it("returns the themes of the theme list", async () => {
    stubFetchResponse(jsonResponse(themeList, 200));
    await expect(listThemes()).resolves.toStrictEqual({ ok: true, value: themeList.themes });
  });

  it("sends GET /v1/themes to the configured API without credentials", async () => {
    const fetchMock = stubFetchResponse(jsonResponse(themeList, 200));
    await listThemes();
    expect(requestUrlOf(fetchMock)).toBe("http://localhost:3000/v1/themes");
    expect(requestInitOf(fetchMock)).toMatchObject({
      method: "GET",
      credentials: "omit",
      cache: "default",
      body: null,
    });
    expect(requestHeaderOf(requestInitOf(fetchMock), "Content-Type")).toBeNull();
  });

  it("uses the catalogue timeout", async () => {
    const timeoutSpy = vi.spyOn(AbortSignal, "timeout");
    stubFetchResponse(jsonResponse(themeList, 200));
    await listThemes();
    expect(timeoutSpy).toHaveBeenCalledWith(CATALOGUE_TIMEOUT_MS);
  });

  it("classifies a 2xx body that fails its schema as unexpected", async () => {
    stubFetchResponse(jsonResponse({ themes: [{ id: "default" }] }, 200));
    await expect(listThemes()).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "unexpected", status: 200 },
    });
  });

  it("classifies a 2xx body that is not JSON as unexpected", async () => {
    stubFetchResponse(textResponse("<html></html>", 200));
    await expect(listThemes()).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "unexpected", status: 200 },
    });
  });

  it("classifies an error body outside 2xx as http", async () => {
    stubFetchResponse(jsonResponse(errorRateLimited, 429, { "Retry-After": "17" }));
    await expect(listThemes()).resolves.toStrictEqual({
      ok: false,
      failure: {
        kind: "http",
        status: 429,
        code: "RATE_LIMITED",
        requestId: "8d9e0f1a-2b3c-4d4e-9f60-718293a4b5c6",
        retryAfterSeconds: 17,
      },
    });
  });

  it("classifies another body outside 2xx as unexpected", async () => {
    stubFetchResponse(textResponse("Bad Gateway", 502));
    await expect(listThemes()).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "unexpected", status: 502 },
    });
  });

  it("classifies a fetch rejection as network", async () => {
    stubFetchRejection(new TypeError("Failed to fetch"));
    await expect(listThemes()).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "network" },
    });
  });

  it("classifies an elapsed timeout as timeout", async () => {
    vi.spyOn(AbortSignal, "timeout").mockReturnValue(abortedByTimeout());
    stubFetch(fetchUntilAborted);
    await expect(listThemes()).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "timeout" },
    });
  });
});

describe("readTheme", () => {
  it("returns the theme detail", async () => {
    stubFetchResponse(jsonResponse(themeDetailCorporate, 200));
    await expect(readTheme("corporate")).resolves.toStrictEqual({
      ok: true,
      value: themeDetailCorporate,
    });
  });

  it("encodes the theme id in the path", async () => {
    const fetchMock = stubFetchResponse(jsonResponse(themeDetailCorporate, 200));
    await readTheme("my theme/../x");
    expect(requestUrlOf(fetchMock)).toBe("http://localhost:3000/v1/themes/my%20theme%2F..%2Fx");
  });

  it("classifies THEME_NOT_FOUND as http", async () => {
    stubFetchResponse(jsonResponse(errorThemeNotFound, 404));
    await expect(readTheme("nope")).resolves.toMatchObject({
      ok: false,
      failure: { kind: "http", status: 404, code: "THEME_NOT_FOUND", retryAfterSeconds: null },
    });
  });

  it("classifies a detail that fails its schema as unexpected", async () => {
    stubFetchResponse(jsonResponse(themeList, 200));
    await expect(readTheme("corporate")).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "unexpected", status: 200 },
    });
  });
});

describe("listFormats", () => {
  it("returns the formats of the format list", async () => {
    const fetchMock = stubFetchResponse(jsonResponse(formatList, 200));
    await expect(listFormats()).resolves.toStrictEqual({ ok: true, value: formatList.formats });
    expect(requestUrlOf(fetchMock)).toBe("http://localhost:3000/v1/formats");
  });

  it("classifies a format list that fails its schema as unexpected", async () => {
    stubFetchResponse(jsonResponse({ formats: [{ id: "docx" }] }, 200));
    await expect(listFormats()).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "unexpected", status: 200 },
    });
  });

  it("classifies a fetch rejection as network", async () => {
    stubFetchRejection(new TypeError("Failed to fetch"));
    await expect(listFormats()).resolves.toStrictEqual({ ok: false, failure: { kind: "network" } });
  });
});

describe("convertDocument", () => {
  it("returns the document as a Blob of the response content type, with the parsed headers", async () => {
    stubFetchResponse(
      convertResponse({
        "Content-Type": DOCX_MEDIA_TYPE,
        "Content-Disposition": 'attachment; filename="report.docx"',
        "X-Convert-Ms": "412",
        "X-Output-Format": "docx",
        "X-Conversion-Warnings": "2",
      }),
    );
    const result = await convertDocument(SERIALIZED_BODY, docxFormat());
    expect(result.ok ? result.value.headers : null).toStrictEqual({
      fileName: "report.docx",
      durationMs: 412,
      outputFormatId: "docx",
      warningCount: 2,
      mediaType: DOCX_MEDIA_TYPE,
    });
    expect(result.ok ? result.value.blob.type : null).toBe(DOCX_MEDIA_TYPE);
    expect(result.ok ? result.value.blob.size : null).toBe(4);
  });

  it("types the Blob with the media type of the format when Content-Type is absent", async () => {
    const response = convertResponse({});
    response.headers.delete("Content-Type");
    stubFetchResponse(response);
    const result = await convertDocument(SERIALIZED_BODY, docxFormat());
    expect(result.ok ? result.value.blob.type : null).toBe(DOCX_MEDIA_TYPE);
    expect(result.ok ? result.value.headers.fileName : null).toBe("document.docx");
  });

  it("sends POST /v1/convert with JSON, credentials omit and cache no-store", async () => {
    const fetchMock = stubFetchResponse(convertResponse({ "Content-Type": DOCX_MEDIA_TYPE }));
    await convertDocument(SERIALIZED_BODY, docxFormat());
    const init = requestInitOf(fetchMock);
    expect(requestUrlOf(fetchMock)).toBe("http://localhost:3000/v1/convert");
    expect(init).toMatchObject({
      method: "POST",
      body: SERIALIZED_BODY,
      credentials: "omit",
      cache: "no-store",
    });
    expect(requestHeaderOf(init, "Content-Type")).toBe("application/json");
  });

  it("uses the conversion timeout", async () => {
    const timeoutSpy = vi.spyOn(AbortSignal, "timeout");
    stubFetchResponse(convertResponse({ "Content-Type": DOCX_MEDIA_TYPE }));
    await convertDocument(SERIALIZED_BODY, docxFormat());
    expect(timeoutSpy).toHaveBeenCalledWith(CONVERT_TIMEOUT_MS);
  });

  it("classifies an error body as http", async () => {
    stubFetchResponse(jsonResponse(errorFormatNotFound, 404));
    await expect(convertDocument(SERIALIZED_BODY, docxFormat())).resolves.toStrictEqual({
      ok: false,
      failure: {
        kind: "http",
        status: 404,
        code: "FORMAT_NOT_FOUND",
        requestId: "a2bf18cc-b18a-453e-a168-9fd42749376b",
        retryAfterSeconds: null,
      },
    });
  });

  it("classifies a body outside 2xx that is not the error body as unexpected", async () => {
    stubFetchResponse(textResponse("<html>Gateway Timeout</html>", 504));
    await expect(convertDocument(SERIALIZED_BODY, docxFormat())).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "unexpected", status: 504 },
    });
  });

  it("classifies a fetch rejection as network", async () => {
    stubFetchRejection(new TypeError("Failed to fetch"));
    await expect(convertDocument(SERIALIZED_BODY, docxFormat())).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "network" },
    });
  });

  it("classifies an elapsed timeout as timeout", async () => {
    vi.spyOn(AbortSignal, "timeout").mockReturnValue(abortedByTimeout());
    stubFetch(fetchUntilAborted);
    await expect(convertDocument(SERIALIZED_BODY, docxFormat())).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "timeout" },
    });
  });

  it("classifies a timeout while reading the body as timeout", async () => {
    const response = convertResponse({ "Content-Type": DOCX_MEDIA_TYPE });
    vi.spyOn(response, "blob").mockRejectedValue(timeoutError());
    stubFetchResponse(response);
    await expect(convertDocument(SERIALIZED_BODY, docxFormat())).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "timeout" },
    });
  });

  it("classifies another failure while reading the body as network", async () => {
    const response = convertResponse({ "Content-Type": DOCX_MEDIA_TYPE });
    vi.spyOn(response, "blob").mockRejectedValue(new TypeError("Network connection lost."));
    stubFetchResponse(response);
    await expect(convertDocument(SERIALIZED_BODY, docxFormat())).resolves.toStrictEqual({
      ok: false,
      failure: { kind: "network" },
    });
  });
});
