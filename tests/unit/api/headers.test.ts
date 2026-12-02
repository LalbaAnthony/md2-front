import { describe, expect, it } from "vitest";
import { fallbackFileName, readConversionHeaders } from "../../../src/api/headers";
import { docxFormat } from "../../helpers/unit-fixtures";

const DOCX_MEDIA_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

describe("readConversionHeaders", () => {
  it("reads every header when all are present", () => {
    const headers = new Headers({
      "Content-Disposition":
        "attachment; filename=\"report.docx\"; filename*=UTF-8''r%C3%A9port.docx",
      "X-Convert-Ms": "412",
      "X-Output-Format": "odt",
      "X-Conversion-Warnings": "2",
      "Content-Type": "application/vnd.oasis.opendocument.text",
    });
    expect(readConversionHeaders(headers, docxFormat())).toStrictEqual({
      fileName: "réport.docx",
      durationMs: 412,
      outputFormatId: "odt",
      warningCount: 2,
      mediaType: "application/vnd.oasis.opendocument.text",
    });
  });

  it("falls back to the selected format when every header is absent", () => {
    expect(readConversionHeaders(new Headers(), docxFormat())).toStrictEqual({
      fileName: "document.docx",
      durationMs: null,
      outputFormatId: "docx",
      warningCount: null,
      mediaType: DOCX_MEDIA_TYPE,
    });
  });

  it("reads zero warnings and a zero duration", () => {
    const headers = new Headers({ "X-Convert-Ms": "0", "X-Conversion-Warnings": "0" });
    expect(readConversionHeaders(headers, docxFormat())).toMatchObject({
      durationMs: 0,
      warningCount: 0,
    });
  });

  it("trims numeric header values", () => {
    const headers = new Headers({ "X-Convert-Ms": " 35 ", "X-Conversion-Warnings": " 1 " });
    expect(readConversionHeaders(headers, docxFormat())).toMatchObject({
      durationMs: 35,
      warningCount: 1,
    });
  });

  it.each(["-1", "1.5", "fast", ""])("ignores the numeric header value %j", (value) => {
    const headers = new Headers({ "X-Convert-Ms": value, "X-Conversion-Warnings": value });
    expect(readConversionHeaders(headers, docxFormat())).toMatchObject({
      durationMs: null,
      warningCount: null,
    });
  });

  it("falls back for blank text headers", () => {
    const headers = new Headers({ "X-Output-Format": "  ", "Content-Type": " " });
    expect(readConversionHeaders(headers, docxFormat())).toMatchObject({
      outputFormatId: "docx",
      mediaType: DOCX_MEDIA_TYPE,
    });
  });

  it("falls back to the default file name when Content-Disposition holds an unsafe name", () => {
    const headers = new Headers({ "Content-Disposition": 'attachment; filename="../report.docx"' });
    expect(readConversionHeaders(headers, docxFormat()).fileName).toBe("document.docx");
  });
});

describe("fallbackFileName", () => {
  it("names the file document with the extension of the format", () => {
    expect(fallbackFileName(docxFormat())).toBe("document.docx");
    expect(fallbackFileName({ ...docxFormat(), fileExtension: "odt" })).toBe("document.odt");
  });
});
