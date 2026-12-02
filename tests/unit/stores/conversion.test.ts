import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { convertDocument, listFormats, listThemes, readTheme } from "../../../src/api/client";
import { downloadBlob } from "../../../src/conversion/download";
import { useCatalogueStore } from "../../../src/stores/catalogue";
import { useConversionStore } from "../../../src/stores/conversion";
import { useDocumentStore } from "../../../src/stores/document";
import { useSettingsStore } from "../../../src/stores/settings";
import { useStatusStore } from "../../../src/stores/status";
import { deferred, flushMicrotasks } from "../../helpers/unit-async";
import { docxFormat, odtFormat, themeDetail, themeSummaries } from "../../helpers/unit-fixtures";

vi.mock("../../../src/api/client");
vi.mock("../../../src/conversion/download");

const listThemesMock = vi.mocked(listThemes);
const listFormatsMock = vi.mocked(listFormats);
const readThemeMock = vi.mocked(readTheme);
const convertDocumentMock = vi.mocked(convertDocument);
const downloadBlobMock = vi.mocked(downloadBlob);

const LIMIT_BYTES = 2_000_000;
const DOCX_MEDIA_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const bodyBytes = (body: object): number => new TextEncoder().encode(JSON.stringify(body)).length;

const defaultBody = (markdown: string): object => ({
  markdown,
  theme: "default",
  format: "docx",
  options: { strict: false },
});

const succeeded = (
  headers: Partial<{
    fileName: string;
    durationMs: number | null;
    outputFormatId: string;
    warningCount: number | null;
  }> = {},
): Awaited<ReturnType<typeof convertDocument>> => ({
  ok: true,
  value: {
    blob: new Blob(["docx"], { type: DOCX_MEDIA_TYPE }),
    headers: {
      fileName: "report.docx",
      durationMs: 412,
      outputFormatId: "docx",
      warningCount: 2,
      mediaType: DOCX_MEDIA_TYPE,
      ...headers,
    },
  },
});

const httpFailure = (
  status: number,
  code: "RATE_LIMITED" | "OVERLOADED" | "THEME_NOT_FOUND" | "FORMAT_NOT_FOUND" | "INTERNAL",
  retryAfterSeconds: number | null,
): Awaited<ReturnType<typeof convertDocument>> => ({
  ok: false,
  failure: { kind: "http", status, code, requestId: "6f1e9c0c", retryAfterSeconds },
});

const createStores = () => ({
  catalogue: useCatalogueStore(),
  conversion: useConversionStore(),
  documentStore: useDocumentStore(),
  settings: useSettingsStore(),
  status: useStatusStore(),
});

const readyStores = async (): Promise<ReturnType<typeof createStores>> => {
  const stores = createStores();
  await stores.catalogue.load({ announce: false });
  return stores;
};

beforeEach(() => {
  setActivePinia(createPinia());
  vi.useFakeTimers();
  listThemesMock.mockReset();
  listFormatsMock.mockReset();
  readThemeMock.mockReset();
  convertDocumentMock.mockReset();
  downloadBlobMock.mockReset();
  listThemesMock.mockResolvedValue({ ok: true, value: themeSummaries() });
  listFormatsMock.mockResolvedValue({ ok: true, value: [docxFormat(), odtFormat()] });
  readThemeMock.mockResolvedValue({ ok: false, failure: { kind: "network" } });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("availability, reasons of section 7.10", () => {
  it("is blocked while the catalogue loads", () => {
    const { conversion } = createStores();
    expect(conversion.availability).toStrictEqual({
      enabled: false,
      busy: false,
      reason: "Loading themes and formats...",
    });
  });

  it("is blocked when the catalogue failed", async () => {
    listThemesMock.mockResolvedValue({ ok: false, failure: { kind: "network" } });
    const { conversion } = await readyStores();
    expect(conversion.availability).toStrictEqual({
      enabled: false,
      busy: false,
      reason: "Themes and formats are unavailable.",
    });
  });

  it("is busy without reason while a conversion is in flight", async () => {
    const pending = deferred<Awaited<ReturnType<typeof convertDocument>>>();
    convertDocumentMock.mockReturnValue(pending.promise);
    const { conversion } = await readyStores();
    const converting = conversion.convert();
    expect(conversion.busy).toBe(true);
    expect(conversion.availability).toStrictEqual({ enabled: false, busy: true, reason: null });
    pending.resolve(succeeded());
    await converting;
    expect(conversion.busy).toBe(false);
  });

  it("is blocked during a countdown, with the remaining seconds", async () => {
    const { conversion, status } = await readyStores();
    status.startCountdown(23);
    expect(conversion.availability.reason).toBe("Available again in 23 s");
    vi.advanceTimersByTime(1_000);
    expect(conversion.availability.reason).toBe("Available again in 22 s");
  });

  it("is blocked for an empty document", async () => {
    const { conversion, documentStore } = await readyStores();
    documentStore.updateFromEditor(" \n\t ");
    expect(conversion.availability.reason).toBe("The document is empty.");
  });

  it("is blocked when the request is above the size limit", async () => {
    const { conversion, documentStore } = await readyStores();
    documentStore.updateFromEditor("x".repeat(LIMIT_BYTES));
    conversion.measureNow();
    expect(conversion.sizeState).toBe("over");
    expect(conversion.availability.reason).toBe("The document is too large.");
  });

  it("is blocked for an invalid file name", async () => {
    const { conversion, settings } = await readyStores();
    settings.filename = "../report";
    expect(conversion.availability.reason).toBe("Fix the file name.");
  });

  it("is enabled when every condition holds", async () => {
    const { conversion } = await readyStores();
    expect(conversion.availability).toStrictEqual({ enabled: true, busy: false, reason: null });
  });

  it("shows the first unmet reason in the order of section 7.10", async () => {
    listThemesMock.mockResolvedValueOnce({ ok: false, failure: { kind: "network" } });
    const { catalogue, conversion, documentStore, settings, status } = createStores();
    status.startCountdown(30);
    documentStore.updateFromEditor("   ");
    settings.filename = "a/b";
    expect(conversion.availability.reason).toBe("Loading themes and formats...");

    await catalogue.load({ announce: false });
    expect(conversion.availability.reason).toBe("Themes and formats are unavailable.");

    await catalogue.load({ announce: false });
    expect(conversion.availability.reason).toBe("Available again in 30 s");

    vi.advanceTimersByTime(30_000);
    expect(conversion.availability.reason).toBe("The document is empty.");

    documentStore.updateFromEditor("x".repeat(LIMIT_BYTES));
    conversion.measureNow();
    expect(conversion.availability.reason).toBe("The document is too large.");

    documentStore.updateFromEditor("# Title");
    conversion.measureNow();
    expect(conversion.availability.reason).toBe("Fix the file name.");

    settings.filename = "";
    expect(conversion.availability.enabled).toBe(true);
  });

  it("shows busy before a countdown started during the conversion", async () => {
    const pending = deferred<Awaited<ReturnType<typeof convertDocument>>>();
    convertDocumentMock.mockReturnValue(pending.promise);
    const { conversion, status } = await readyStores();
    const converting = conversion.convert();
    status.startCountdown(5);
    expect(conversion.availability).toStrictEqual({ enabled: false, busy: true, reason: null });
    pending.resolve(succeeded());
    await converting;
  });
});

describe("convert", () => {
  it("announces the reason and sends nothing when disabled", async () => {
    const { conversion, documentStore, status } = await readyStores();
    documentStore.updateFromEditor("");
    await conversion.convert();
    expect(status.message).toStrictEqual({ kind: "info", text: "The document is empty." });
    expect(convertDocumentMock).not.toHaveBeenCalled();
  });

  it("announces nothing and sends nothing while busy", async () => {
    const pending = deferred<Awaited<ReturnType<typeof convertDocument>>>();
    convertDocumentMock.mockReturnValue(pending.promise);
    const { conversion, status } = await readyStores();
    const first = conversion.convert();
    await conversion.convert();
    expect(status.message).toBeNull();
    expect(convertDocumentMock).toHaveBeenCalledTimes(1);
    pending.resolve(succeeded());
    await first;
  });

  it("announces the catalogue reason when the selected format is not listed", async () => {
    const { conversion, settings, status } = await readyStores();
    settings.formatId = "pdf";
    await conversion.convert();
    expect(status.message).toStrictEqual({
      kind: "info",
      text: "Themes and formats are unavailable.",
    });
    expect(convertDocumentMock).not.toHaveBeenCalled();
  });

  it("measures the body again before sending and refuses it above the limit", async () => {
    const { conversion, documentStore, status } = await readyStores();
    documentStore.updateFromEditor("x".repeat(LIMIT_BYTES));
    expect(conversion.availability.enabled).toBe(true);
    await conversion.convert();
    expect(status.message).toStrictEqual({ kind: "info", text: "The document is too large." });
    expect(conversion.requestBytes).toBe(bodyBytes(defaultBody("x".repeat(LIMIT_BYTES))));
    expect(convertDocumentMock).not.toHaveBeenCalled();
  });

  it("sends the serialized body with the selected format", async () => {
    convertDocumentMock.mockResolvedValue(succeeded());
    const { conversion, documentStore, settings } = await readyStores();
    documentStore.updateFromEditor("# Title");
    settings.strict = true;
    settings.filename = " report ";
    await conversion.convert();
    expect(convertDocumentMock).toHaveBeenCalledWith(
      JSON.stringify({
        markdown: "# Title",
        theme: "default",
        format: "docx",
        filename: "report",
        options: { strict: true },
      }),
      docxFormat(),
    );
  });

  it("clears the previous status when it sends", async () => {
    const pending = deferred<Awaited<ReturnType<typeof convertDocument>>>();
    convertDocumentMock.mockReturnValue(pending.promise);
    const { conversion, status } = await readyStores();
    status.showFailure("The service failed unexpectedly.", "id");
    const converting = conversion.convert();
    expect(status.message).toBeNull();
    pending.resolve(succeeded());
    await converting;
  });

  it("downloads the document and shows the summary with the warning sentence", async () => {
    const result = succeeded();
    convertDocumentMock.mockResolvedValue(result);
    const { conversion, status } = await readyStores();
    await conversion.convert();
    expect(downloadBlobMock).toHaveBeenCalledWith(
      result.ok ? result.value.blob : null,
      "report.docx",
    );
    expect(status.message).toStrictEqual({
      kind: "success",
      summary: "Converted to Word document (.docx) in 412 ms.",
      warningSentence: "2 warnings: some constructs were converted with a fallback.",
      limitationsAvailable: true,
    });
  });

  it("uses the singular warning sentence for one warning", async () => {
    convertDocumentMock.mockResolvedValue(succeeded({ warningCount: 1 }));
    const { conversion, status } = await readyStores();
    await conversion.convert();
    expect(status.message).toMatchObject({
      warningSentence: "1 warning: a construct was converted with a fallback.",
    });
  });

  it("leaves out the duration and the warning sentence when the headers are absent", async () => {
    convertDocumentMock.mockResolvedValue(succeeded({ durationMs: null, warningCount: null }));
    const { conversion, status } = await readyStores();
    await conversion.convert();
    expect(status.message).toMatchObject({
      summary: "Converted to Word document (.docx).",
      warningSentence: null,
    });
  });

  it("names the output format from X-Output-Format and the format list", async () => {
    convertDocumentMock.mockResolvedValue(succeeded({ outputFormatId: "odt" }));
    const { conversion, status } = await readyStores();
    await conversion.convert();
    expect(status.message).toMatchObject({
      summary: "Converted to OpenDocument text (.odt) in 412 ms.",
    });
  });

  it("names the sent format when the output format is not listed", async () => {
    convertDocumentMock.mockResolvedValue(succeeded({ outputFormatId: "pdf" }));
    const { conversion, status } = await readyStores();
    await conversion.convert();
    expect(status.message).toMatchObject({
      summary: "Converted to Word document (.docx) in 412 ms.",
    });
  });

  it("offers no known limitations when the selected pair has no caveat", async () => {
    readThemeMock.mockResolvedValue({ ok: true, value: themeDetail("default") });
    convertDocumentMock.mockResolvedValue(succeeded());
    const { conversion, status } = await readyStores();
    await flushMicrotasks();
    await conversion.convert();
    expect(status.message).toMatchObject({ limitationsAvailable: false });
  });

  it.each([
    {
      status: 429,
      code: "RATE_LIMITED",
      message: "Conversion limit reached. You can convert again in 23 s.",
    },
    {
      status: 503,
      code: "OVERLOADED",
      message: "The service is busy. You can convert again in 23 s.",
    },
  ] as const)("starts a countdown on $status $code without retrying", async (failure) => {
    convertDocumentMock.mockResolvedValue(httpFailure(failure.status, failure.code, 23));
    const { conversion, status } = await readyStores();
    await conversion.convert();
    expect(status.message).toStrictEqual({
      kind: "failure",
      text: failure.message,
      requestId: "6f1e9c0c",
    });
    expect(conversion.availability.reason).toBe("Available again in 23 s");
    vi.advanceTimersByTime(23_000);
    expect(conversion.availability.enabled).toBe(true);
    expect(convertDocumentMock).toHaveBeenCalledTimes(1);
  });

  it("reloads the catalogue and applies the selection rules on THEME_NOT_FOUND", async () => {
    convertDocumentMock.mockResolvedValue(httpFailure(404, "THEME_NOT_FOUND", null));
    const { conversion, settings, status } = await readyStores();
    settings.themeId = "corporate";
    listThemesMock.mockResolvedValue({
      ok: true,
      value: themeSummaries().filter((theme) => theme.id !== "corporate"),
    });
    await conversion.convert();
    await flushMicrotasks();
    expect(listThemesMock).toHaveBeenCalledTimes(2);
    expect(settings.themeId).toBe("default");
    expect(status.message).toStrictEqual({
      kind: "failure",
      text: "The selected theme is no longer available. Another theme has been selected.",
      requestId: "6f1e9c0c",
    });
  });

  it("reloads the catalogue on FORMAT_NOT_FOUND", async () => {
    convertDocumentMock.mockResolvedValue(httpFailure(404, "FORMAT_NOT_FOUND", null));
    const { conversion, settings } = await readyStores();
    settings.formatId = "odt";
    listFormatsMock.mockResolvedValue({ ok: true, value: [docxFormat()] });
    await conversion.convert();
    await flushMicrotasks();
    expect(listFormatsMock).toHaveBeenCalledTimes(2);
    expect(settings.formatId).toBe("docx");
  });

  it("neither reloads nor counts down on another http failure", async () => {
    convertDocumentMock.mockResolvedValue(httpFailure(500, "INTERNAL", null));
    const { conversion, status } = await readyStores();
    await conversion.convert();
    await flushMicrotasks();
    expect(status.message).toStrictEqual({
      kind: "failure",
      text: "The service failed unexpectedly.",
      requestId: "6f1e9c0c",
    });
    expect(status.countdownRunning).toBe(false);
    expect(listThemesMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    [{ kind: "network" }, "The service could not be reached. Check your connection and try again."],
    [{ kind: "timeout" }, "The service did not answer in time. Try again."],
    [
      { kind: "unexpected", status: 502 },
      "The service returned an unexpected response (HTTP 502).",
    ],
  ] as const)("shows %o without reference", async (failure, text) => {
    convertDocumentMock.mockResolvedValue({ ok: false, failure });
    const { conversion, status } = await readyStores();
    await conversion.convert();
    expect(status.message).toStrictEqual({ kind: "failure", text, requestId: null });
    expect(status.countdownRunning).toBe(false);
    expect(downloadBlobMock).not.toHaveBeenCalled();
  });
});

describe("request size", () => {
  it("measures the initial request at once", async () => {
    const { conversion, documentStore } = await readyStores();
    expect(conversion.limitBytes).toBe(LIMIT_BYTES);
    expect(conversion.requestBytes).toBe(bodyBytes(defaultBody(documentStore.text)));
    expect(conversion.sizeState).toBe("normal");
  });

  it("measures again SIZE_COUNTER_DEBOUNCE_MS after the last text change", async () => {
    const { conversion, documentStore } = await readyStores();
    const initial = conversion.requestBytes;
    documentStore.updateFromEditor("first");
    await nextTick();
    vi.advanceTimersByTime(150);
    documentStore.updateFromEditor("é second");
    await nextTick();
    vi.advanceTimersByTime(199);
    expect(conversion.requestBytes).toBe(initial);
    vi.advanceTimersByTime(1);
    expect(conversion.requestBytes).toBe(bodyBytes(defaultBody("é second")));
  });

  it("measures again after a settings change", async () => {
    const { conversion, documentStore, settings } = await readyStores();
    settings.filename = "report";
    await nextTick();
    vi.advanceTimersByTime(200);
    expect(conversion.requestBytes).toBe(
      bodyBytes({ ...defaultBody(documentStore.text), filename: "report" }),
    );
  });

  it("measures at once on demand and cancels the pending measure", async () => {
    const { conversion, documentStore } = await readyStores();
    documentStore.updateFromEditor("abc");
    await nextTick();
    expect(vi.getTimerCount()).toBe(1);
    expect(conversion.measureNow()).toBe(bodyBytes(defaultBody("abc")));
    expect(vi.getTimerCount()).toBe(0);
  });

  it("warns from 90 % of the limit", async () => {
    const { conversion, documentStore } = await readyStores();
    documentStore.updateFromEditor("x".repeat(1_800_000));
    conversion.measureNow();
    expect(conversion.sizeState).toBe("warning");
    expect(conversion.availability.enabled).toBe(true);
  });

  it("cancels the pending measure when the store is disposed", async () => {
    const { conversion, documentStore } = await readyStores();
    documentStore.updateFromEditor("abc");
    await nextTick();
    expect(vi.getTimerCount()).toBe(1);
    conversion.$dispose();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("disposes cleanly without a pending measure", async () => {
    const { conversion } = await readyStores();
    conversion.$dispose();
    expect(vi.getTimerCount()).toBe(0);
  });
});
