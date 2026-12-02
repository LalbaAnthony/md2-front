import { describe, expect, it } from "vitest";
import { parseContentDispositionFileName } from "../../../src/api/content-disposition";

describe("parseContentDispositionFileName", () => {
  it("decodes filename* with Unicode characters", () => {
    expect(
      parseContentDispositionFileName(
        "attachment; filename*=UTF-8''r%C3%A9sum%C3%A9%20%E6%97%A5.docx",
      ),
    ).toBe("résumé 日.docx");
  });

  it("reads the quoted filename when it is the only parameter", () => {
    expect(parseContentDispositionFileName('attachment; filename="report.docx"')).toBe(
      "report.docx",
    );
  });

  it("reads an unquoted filename", () => {
    expect(parseContentDispositionFileName("attachment; filename=report.docx")).toBe("report.docx");
  });

  it("prefers filename* over filename when both are present", () => {
    expect(
      parseContentDispositionFileName(
        "attachment; filename=\"resume.docx\"; filename*=UTF-8''r%C3%A9sum%C3%A9.docx",
      ),
    ).toBe("résumé.docx");
  });

  it("prefers filename* over filename whatever their order", () => {
    expect(
      parseContentDispositionFileName(
        "attachment; filename*=UTF-8''r%C3%A9sum%C3%A9.docx; filename=\"resume.docx\"",
      ),
    ).toBe("résumé.docx");
  });

  it("returns null when the header is absent", () => {
    expect(parseContentDispositionFileName(null)).toBeNull();
  });

  it("returns null when neither parameter is present", () => {
    expect(parseContentDispositionFileName("attachment")).toBeNull();
    expect(parseContentDispositionFileName("inline; size=1024")).toBeNull();
  });

  it("accepts a lowercase charset and a language tag in filename*", () => {
    expect(parseContentDispositionFileName("attachment; filename*=utf-8'fr'caf%C3%A9.docx")).toBe(
      "café.docx",
    );
  });

  it("accepts a quoted filename* value", () => {
    expect(parseContentDispositionFileName("attachment; filename*=\"UTF-8''notes.docx\"")).toBe(
      "notes.docx",
    );
  });

  it("matches parameter names without regard to case", () => {
    expect(parseContentDispositionFileName('attachment; FileName="report.docx"')).toBe(
      "report.docx",
    );
  });

  it("keeps the first occurrence of a repeated parameter", () => {
    expect(
      parseContentDispositionFileName('attachment; filename="first.docx"; filename="second.docx"'),
    ).toBe("first.docx");
  });

  it("keeps a semicolon inside a quoted filename", () => {
    expect(parseContentDispositionFileName('attachment; filename="a;b.docx"')).toBe("a;b.docx");
  });

  it("unescapes quoted pairs inside a quoted filename", () => {
    expect(parseContentDispositionFileName('attachment; filename="say \\"hi\\".docx"')).toBe(
      'say "hi".docx',
    );
  });

  it("reads a quoted filename whose closing quote is missing", () => {
    expect(parseContentDispositionFileName('attachment; filename="report.docx')).toBe(
      "report.docx",
    );
  });

  it("ignores parameters without a name or without a value", () => {
    expect(parseContentDispositionFileName('attachment; =x; flag; filename="report.docx"')).toBe(
      "report.docx",
    );
  });

  it("falls back to filename when filename* uses another charset", () => {
    expect(
      parseContentDispositionFileName(
        "attachment; filename*=ISO-8859-1''%A3%20rates.docx; filename=\"rates.docx\"",
      ),
    ).toBe("rates.docx");
  });

  it("falls back to filename when filename* is not percent-decodable", () => {
    expect(
      parseContentDispositionFileName(
        "attachment; filename*=UTF-8''broken%E0%A4%A.docx; filename=\"broken.docx\"",
      ),
    ).toBe("broken.docx");
  });

  it("falls back to filename when filename* has no charset delimiters", () => {
    expect(
      parseContentDispositionFileName('attachment; filename*=notes.docx; filename="notes.docx"'),
    ).toBe("notes.docx");
  });

  it("returns null when filename* is unusable and filename is absent", () => {
    expect(
      parseContentDispositionFileName("attachment; filename*=ISO-8859-1''rates.docx"),
    ).toBeNull();
  });

  it.each([
    { name: "a slash in filename", header: 'attachment; filename="../etc/passwd"' },
    { name: "a backslash in filename", header: 'attachment; filename="..\\\\boot.ini"' },
    {
      name: "an encoded slash in filename*",
      header: "attachment; filename*=UTF-8''..%2Fsecret.docx",
    },
    {
      name: "an encoded backslash in filename*",
      header: "attachment; filename*=UTF-8''C%3A%5Csecret.docx",
    },
  ])("returns null for a path separator: $name", ({ header }) => {
    expect(parseContentDispositionFileName(header)).toBeNull();
  });

  it.each([
    { name: "a line feed", encoded: "a%0Ab.docx" },
    { name: "a NUL", encoded: "a%00b.docx" },
    { name: "a unit separator", encoded: "a%1Fb.docx" },
    { name: "a DEL", encoded: "a%7Fb.docx" },
    { name: "a C1 control", encoded: "a%C2%85b.docx" },
    { name: "the last C1 control", encoded: "a%C2%9Fb.docx" },
  ])("returns null for a control character: $name", ({ encoded }) => {
    expect(parseContentDispositionFileName(`attachment; filename*=UTF-8''${encoded}`)).toBeNull();
  });

  it("returns null for a tab in a quoted filename", () => {
    expect(parseContentDispositionFileName('attachment; filename="a\tb.docx"')).toBeNull();
  });

  it("keeps characters just outside the control ranges", () => {
    expect(parseContentDispositionFileName("attachment; filename*=UTF-8''%20a%C2%A0b~.docx")).toBe(
      " a b~.docx",
    );
  });

  it.each(['attachment; filename=""', 'attachment; filename="   "', 'attachment; filename="'])(
    "returns null for an empty or blank name: %s",
    (header) => {
      expect(parseContentDispositionFileName(header)).toBeNull();
    },
  );
});
