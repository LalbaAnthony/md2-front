import { describe, expect, it } from "vitest";
import { STATE_STORAGE_KEY } from "../../../src/constants";
import { parseStoredState, readStoredState } from "../../../src/validation/storage";
import { MemoryStorage } from "../../helpers/unit-storage";

const VALID_METADATA = {
  title: "Quarterly report",
  subtitle: "Second quarter",
  authors: ["Ada Lovelace", "Alan Turing"],
  date: "2 December 2026",
  subject: "Finance",
  keywords: ["report", "finance"],
  language: "en",
} as const;

const VALID_STATE = {
  version: 1,
  markdown: "# Title\n\nBody.",
  themeId: "corporate",
  formatId: "docx",
  tableOfContents: "on",
  titlePage: "theme",
  strict: true,
  metadata: VALID_METADATA,
  filename: "report",
} as const;

const serialize = (value: object): string => JSON.stringify(value);

const longText = (length: number): string => "x".repeat(length);

const entries = (count: number): string[] =>
  Array.from({ length: count }, (_, index) => `e${String(index)}`);

describe("parseStoredState", () => {
  it("accepts a valid state", () => {
    expect(parseStoredState(serialize(VALID_STATE))).toStrictEqual(VALID_STATE);
  });

  it("accepts values exactly at the field limits", () => {
    const atLimits = {
      ...VALID_STATE,
      metadata: {
        title: longText(500),
        subtitle: longText(500),
        authors: Array.from({ length: 20 }, () => longText(200)),
        date: longText(100),
        subject: longText(500),
        keywords: Array.from({ length: 50 }, () => longText(100)),
        language: longText(35),
      },
      filename: longText(200),
    };
    expect(parseStoredState(serialize(atLimits))).toStrictEqual(atLimits);
  });

  it("returns null for a missing value", () => {
    expect(parseStoredState(null)).toBeNull();
  });

  it.each(["", "{", "not json", "{'version':1}"])("returns null for unparsable JSON %j", (text) => {
    expect(parseStoredState(text)).toBeNull();
  });

  it.each([0, 2, "1"])("returns null for the version %j", (version) => {
    expect(parseStoredState(serialize({ ...VALID_STATE, version }))).toBeNull();
  });

  it("returns null for a JSON value that is not an object", () => {
    expect(parseStoredState("[1]")).toBeNull();
  });

  it.each([
    { field: "markdown", value: 42 },
    { field: "themeId", value: null },
    { field: "formatId", value: 1 },
    { field: "tableOfContents", value: "yes" },
    { field: "titlePage", value: true },
    { field: "strict", value: "true" },
    { field: "metadata", value: null },
    { field: "filename", value: longText(201) },
    { field: "filename", value: 7 },
  ])("returns null for an invalid $field ($value)", ({ field, value }) => {
    expect(parseStoredState(serialize({ ...VALID_STATE, [field]: value }))).toBeNull();
  });

  it.each([
    "version",
    "markdown",
    "themeId",
    "formatId",
    "tableOfContents",
    "titlePage",
    "strict",
    "metadata",
    "filename",
  ])("returns null when %s is missing", (field) => {
    const withoutField = Object.fromEntries(
      Object.entries(VALID_STATE).filter(([key]) => key !== field),
    );
    expect(parseStoredState(serialize(withoutField))).toBeNull();
  });

  it.each([
    { field: "title", value: longText(501) },
    { field: "subtitle", value: longText(501) },
    { field: "authors", value: entries(21) },
    { field: "authors", value: [longText(201)] },
    { field: "authors", value: "Ada Lovelace" },
    { field: "date", value: longText(101) },
    { field: "subject", value: longText(501) },
    { field: "keywords", value: entries(51) },
    { field: "keywords", value: [longText(101)] },
    { field: "keywords", value: [1] },
    { field: "language", value: longText(36) },
    { field: "language", value: null },
  ])("returns null for an invalid metadata.$field", ({ field, value }) => {
    expect(
      parseStoredState(
        serialize({ ...VALID_STATE, metadata: { ...VALID_METADATA, [field]: value } }),
      ),
    ).toBeNull();
  });
});

describe("readStoredState", () => {
  it("reads the state stored under its key", () => {
    const storage = new MemoryStorage({ [STATE_STORAGE_KEY]: serialize(VALID_STATE) });
    expect(readStoredState(storage)).toStrictEqual(VALID_STATE);
  });

  it("returns null when the key is missing", () => {
    const storage = new MemoryStorage({ other: serialize(VALID_STATE) });
    expect(readStoredState(storage)).toBeNull();
  });

  it("returns null when the stored value is unparsable", () => {
    const storage = new MemoryStorage({ [STATE_STORAGE_KEY]: "{" });
    expect(readStoredState(storage)).toBeNull();
  });
});
