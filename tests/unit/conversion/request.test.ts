import { describe, expect, it } from "vitest";
import {
  buildConvertRequestBody,
  buildRequestMetadata,
  buildRequestOptions,
} from "../../../src/conversion/request";
import type { SettingsSnapshot } from "../../../src/types/settings";

const EMPTY_METADATA = {
  title: "",
  subtitle: "",
  authors: [],
  date: "",
  subject: "",
  keywords: [],
  language: "",
} as const;

const DEFAULT_SETTINGS: SettingsSnapshot = {
  themeId: "default",
  formatId: "docx",
  tableOfContents: "theme",
  titlePage: "theme",
  strict: false,
  metadata: { ...EMPTY_METADATA, authors: [], keywords: [] },
  filename: "",
};

describe("buildConvertRequestBody", () => {
  it("sends only markdown, theme, format and options.strict with default settings", () => {
    expect(buildConvertRequestBody("# Title", DEFAULT_SETTINGS)).toStrictEqual({
      markdown: "# Title",
      theme: "default",
      format: "docx",
      options: { strict: false },
    });
  });

  it("sends the markdown as is, without trimming", () => {
    const markdown = "  \n# Title  \n\n";
    expect(buildConvertRequestBody(markdown, DEFAULT_SETTINGS).markdown).toBe(markdown);
  });

  it("always sends the selected theme and format", () => {
    const body = buildConvertRequestBody("", {
      ...DEFAULT_SETTINGS,
      themeId: "corporate",
      formatId: "odt",
    });
    expect(body).toMatchObject({ theme: "corporate", format: "odt" });
  });

  it("sends the trimmed file name", () => {
    const body = buildConvertRequestBody("x", { ...DEFAULT_SETTINGS, filename: "  report 2026 " });
    expect(body.filename).toBe("report 2026");
  });

  it.each(["", "   "])("omits the file name %j", (filename) => {
    const body = buildConvertRequestBody("x", { ...DEFAULT_SETTINGS, filename });
    expect(Object.keys(body)).not.toContain("filename");
  });

  it("omits the metadata object when every field is empty", () => {
    const body = buildConvertRequestBody("x", {
      ...DEFAULT_SETTINGS,
      metadata: {
        title: "  ",
        subtitle: "",
        authors: [" ", ""],
        date: "",
        subject: "\t",
        keywords: [],
        language: "",
      },
    });
    expect(Object.keys(body)).not.toContain("metadata");
  });

  it("sends the non-empty metadata fields", () => {
    const body = buildConvertRequestBody("x", {
      ...DEFAULT_SETTINGS,
      metadata: { ...EMPTY_METADATA, authors: ["Ada Lovelace"], keywords: [], title: " Report " },
    });
    expect(body.metadata).toStrictEqual({ title: "Report", author: ["Ada Lovelace"] });
  });

  it("always sends options.strict", () => {
    expect(
      buildConvertRequestBody("x", { ...DEFAULT_SETTINGS, strict: true }).options,
    ).toStrictEqual({ strict: true });
    expect(buildConvertRequestBody("x", DEFAULT_SETTINGS).options).toStrictEqual({
      strict: false,
    });
  });

  it("sends a complete body when every setting is filled", () => {
    expect(
      buildConvertRequestBody("# Report", {
        themeId: "academic",
        formatId: "docx",
        tableOfContents: "on",
        titlePage: "off",
        strict: true,
        metadata: {
          title: "Title",
          subtitle: "Subtitle",
          authors: ["Ada Lovelace", "Alan Turing"],
          date: "2 December 2026",
          subject: "Subject",
          keywords: ["one", "two"],
          language: "en",
        },
        filename: "report",
      }),
    ).toStrictEqual({
      markdown: "# Report",
      theme: "academic",
      format: "docx",
      filename: "report",
      metadata: {
        title: "Title",
        subtitle: "Subtitle",
        author: ["Ada Lovelace", "Alan Turing"],
        date: "2 December 2026",
        subject: "Subject",
        keywords: ["one", "two"],
        language: "en",
      },
      options: { tableOfContents: true, titlePage: false, strict: true },
    });
  });
});

describe("buildRequestMetadata", () => {
  it("returns null when every field is empty", () => {
    expect(buildRequestMetadata({ ...EMPTY_METADATA, authors: [], keywords: [] })).toBeNull();
  });

  it.each([
    { field: "title", value: " Title ", sent: { title: "Title" } },
    { field: "subtitle", value: "Subtitle\n", sent: { subtitle: "Subtitle" } },
    { field: "date", value: " 2 December 2026", sent: { date: "2 December 2026" } },
    { field: "subject", value: "Subject ", sent: { subject: "Subject" } },
    { field: "language", value: " fr-FR ", sent: { language: "fr-FR" } },
  ])(
    "sends only the trimmed $field when it is the only non-empty field",
    ({ field, value, sent }) => {
      expect(
        buildRequestMetadata({ ...EMPTY_METADATA, authors: [], keywords: [], [field]: value }),
      ).toStrictEqual(sent);
    },
  );

  it("sends the authors under author, trimmed, without empty entries", () => {
    expect(
      buildRequestMetadata({
        ...EMPTY_METADATA,
        authors: [" Ada Lovelace ", "", "  ", "Alan Turing"],
        keywords: [],
      }),
    ).toStrictEqual({ author: ["Ada Lovelace", "Alan Turing"] });
  });

  it("sends the keywords trimmed, without empty entries", () => {
    expect(
      buildRequestMetadata({ ...EMPTY_METADATA, authors: [], keywords: ["", " report ", "x"] }),
    ).toStrictEqual({ keywords: ["report", "x"] });
  });

  it("omits a list whose entries are all blank", () => {
    expect(
      buildRequestMetadata({ ...EMPTY_METADATA, authors: [" "], keywords: [""], title: "T" }),
    ).toStrictEqual({ title: "T" });
  });
});

describe("buildRequestOptions", () => {
  it("omits tableOfContents and titlePage on theme default", () => {
    expect(buildRequestOptions(DEFAULT_SETTINGS)).toStrictEqual({ strict: false });
  });

  it.each([
    { choice: "on", sent: true },
    { choice: "off", sent: false },
  ] as const)("sends tableOfContents $sent for $choice", ({ choice, sent }) => {
    expect(buildRequestOptions({ ...DEFAULT_SETTINGS, tableOfContents: choice })).toStrictEqual({
      tableOfContents: sent,
      strict: false,
    });
  });

  it.each([
    { choice: "on", sent: true },
    { choice: "off", sent: false },
  ] as const)("sends titlePage $sent for $choice", ({ choice, sent }) => {
    expect(buildRequestOptions({ ...DEFAULT_SETTINGS, titlePage: choice })).toStrictEqual({
      titlePage: sent,
      strict: false,
    });
  });
});
