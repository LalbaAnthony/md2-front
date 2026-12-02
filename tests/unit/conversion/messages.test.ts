import { describe, expect, it } from "vitest";
import { KNOWN_ERROR_CODES } from "../../../src/api/failures";
import {
  CATALOGUE_FAILURE_HEADING,
  CONVERT_REASONS,
  STORAGE_FAILURE_NOTICE,
  URL_INPUT_MESSAGES,
  countdownReason,
  failureMessage,
  fileImportMessage,
  formatFallbackMessage,
  openedMessage,
  remoteImportMessage,
  replaceConfirmationMessage,
  successSummary,
  themeFallbackMessage,
  warningSentence,
} from "../../../src/conversion/messages";

const LIMIT_BYTES = 2_000_000;

const APPENDIX_B = [
  ["VALIDATION_ERROR", "The service rejected the request as invalid."],
  ["PAYLOAD_TOO_LARGE", "The document is too large to convert. The limit is 2 MB."],
  ["NESTING_TOO_DEEP", "The document nests lists or quotations too deeply to convert."],
  [
    "THEME_NOT_FOUND",
    "The selected theme is no longer available. Another theme has been selected.",
  ],
  [
    "FORMAT_NOT_FOUND",
    "The selected format is no longer available. Another format has been selected.",
  ],
  ["NOT_ACCEPTABLE", "The service cannot produce the requested format."],
  [
    "UNSUPPORTED_NODE",
    "The document contains Markdown that cannot be converted, such as raw HTML. Remove it, or turn off strict mode.",
  ],
  [
    "UNSUPPORTED_FEATURE",
    "The document uses a construct this format cannot render exactly. Turn off strict mode to convert it with a fallback.",
  ],
  ["DIRECTIVE_ERROR", "A directive is unknown or has invalid attributes. Check the syntax guide."],
  [
    "IMAGE_ERROR",
    "An image could not be included. This service does not fetch remote or local images.",
  ],
  [
    "THEME_EXTENSION_ERROR",
    "The selected theme is misconfigured for this format. Choose another theme.",
  ],
  ["CONVERSION_TIMEOUT", "The conversion took too long. Try a shorter document."],
  ["RATE_LIMITED", "Conversion limit reached. You can convert again in 23 s."],
  ["OVERLOADED", "The service is busy. You can convert again in 23 s."],
  ["INTERNAL", "The service failed unexpectedly."],
  ["UNKNOWN", "The service returned an error (HTTP 418)."],
] as const;

describe("failureMessage", () => {
  it("has one message per code of appendix B", () => {
    expect(APPENDIX_B.map(([code]) => code)).toStrictEqual([...KNOWN_ERROR_CODES, "UNKNOWN"]);
  });

  it.each(APPENDIX_B)("gives the message of appendix B for %s", (code, message) => {
    expect(
      failureMessage(
        { kind: "http", status: 418, code, requestId: "id", retryAfterSeconds: 23 },
        LIMIT_BYTES,
      ),
    ).toBe(message);
  });

  it("formats the size limit of PAYLOAD_TOO_LARGE from the configured limit", () => {
    expect(
      failureMessage(
        {
          kind: "http",
          status: 413,
          code: "PAYLOAD_TOO_LARGE",
          requestId: null,
          retryAfterSeconds: null,
        },
        1_500_000,
      ),
    ).toBe("The document is too large to convert. The limit is 1.5 MB.");
  });

  it("shows zero seconds when a countdown code carries no delay", () => {
    expect(
      failureMessage(
        {
          kind: "http",
          status: 429,
          code: "RATE_LIMITED",
          requestId: null,
          retryAfterSeconds: null,
        },
        LIMIT_BYTES,
      ),
    ).toBe("Conversion limit reached. You can convert again in 0 s.");
  });

  it("gives the message of an unexpected response with its status", () => {
    expect(failureMessage({ kind: "unexpected", status: 502 }, LIMIT_BYTES)).toBe(
      "The service returned an unexpected response (HTTP 502).",
    );
  });

  it("gives the message of a network failure", () => {
    expect(failureMessage({ kind: "network" }, LIMIT_BYTES)).toBe(
      "The service could not be reached. Check your connection and try again.",
    );
  });

  it("gives the message of a timeout", () => {
    expect(failureMessage({ kind: "timeout" }, LIMIT_BYTES)).toBe(
      "The service did not answer in time. Try again.",
    );
  });
});

describe("successSummary", () => {
  it("includes the duration when it is known", () => {
    expect(
      successSummary({
        formatLabel: "Word",
        fileExtension: "docx",
        durationMs: 412,
        warningCount: 2,
      }),
    ).toBe("Converted to Word (.docx) in 412 ms.");
  });

  it("leaves the duration out when it is unknown", () => {
    expect(
      successSummary({
        formatLabel: "Word",
        fileExtension: "docx",
        durationMs: null,
        warningCount: null,
      }),
    ).toBe("Converted to Word (.docx).");
  });

  it("includes a zero duration", () => {
    expect(
      successSummary({
        formatLabel: "Word",
        fileExtension: "docx",
        durationMs: 0,
        warningCount: 0,
      }),
    ).toBe("Converted to Word (.docx) in 0 ms.");
  });
});

describe("warningSentence", () => {
  it("is singular for exactly one warning", () => {
    expect(warningSentence(1)).toBe("1 warning: a construct was converted with a fallback.");
  });

  it("is plural for several warnings", () => {
    expect(warningSentence(2)).toBe("2 warnings: some constructs were converted with a fallback.");
    expect(warningSentence(17)).toBe(
      "17 warnings: some constructs were converted with a fallback.",
    );
  });

  it.each([0, -1, null])("is left out for %j warnings", (count) => {
    expect(warningSentence(count)).toBeNull();
  });
});

describe("informational messages", () => {
  it("gives the reasons of a disabled Convert of section 7.10", () => {
    expect(CONVERT_REASONS).toStrictEqual({
      catalogueLoading: "Loading themes and formats...",
      catalogueFailed: "Themes and formats are unavailable.",
      emptyDocument: "The document is empty.",
      tooLarge: "The document is too large.",
      invalidFilename: "Fix the file name.",
    });
    expect(countdownReason(23)).toBe("Available again in 23 s");
  });

  it("gives the catalogue failure heading and the storage notice", () => {
    expect(CATALOGUE_FAILURE_HEADING).toBe("Themes and formats could not be loaded.");
    expect(STORAGE_FAILURE_NOTICE).toBe(
      "This browser could not save your document. Changes will be lost when you close the page.",
    );
  });

  it("names the opened source", () => {
    expect(openedMessage("notes.md")).toBe("Opened notes.md.");
    expect(replaceConfirmationMessage("notes.md")).toBe(
      "The editor content will be replaced by notes.md.",
    );
  });

  it("announces a theme or format fallback", () => {
    expect(themeFallbackMessage("Corporate", "Default")).toBe(
      "The theme Corporate saved in this browser is no longer available. Default is selected.",
    );
    expect(formatFallbackMessage("pdf", "Word document")).toBe(
      "The format pdf saved in this browser is no longer available. Word document is selected.",
    );
  });

  it.each([
    ["several-files", "Drop one file at a time."],
    ["too-large", "This file is too large to convert (limit 2 MB)."],
    ["not-text", "This file is not UTF-8 text."],
  ] as const)("gives the file import message for %s", (reason, message) => {
    expect(fileImportMessage(reason, LIMIT_BYTES)).toBe(message);
  });

  it("gives the URL input messages", () => {
    expect(URL_INPUT_MESSAGES).toStrictEqual({
      invalid: "Enter a full URL, starting with https://.",
      "not-https": "Only https URLs can be opened.",
    });
  });

  it.each([
    [
      { kind: "network" },
      "The file could not be fetched. The server may not allow downloads from other websites, or it is unreachable.",
    ],
    [{ kind: "timeout" }, "The server did not answer in time."],
    [{ kind: "status", status: 404 }, "The server answered with an error (HTTP 404)."],
    [{ kind: "too-large" }, "This file is too large to convert (limit 2 MB)."],
    [{ kind: "not-text" }, "This URL does not point to a text file."],
  ] as const)("gives the URL import message for %o", (failure, message) => {
    expect(remoteImportMessage(failure, LIMIT_BYTES)).toBe(message);
  });
});
