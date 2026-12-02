import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import {
  defaultSettings,
  emptyMetadata,
  isValidFilename,
  resolveSelection,
  useSettingsStore,
} from "../../../src/stores/settings";
import { docxFormat, odtFormat, themeSummaries } from "../../helpers/unit-fixtures";
import type { SettingsSnapshot } from "../../../src/types/settings";

const FILLED_SNAPSHOT = {
  themeId: "corporate",
  formatId: "odt",
  tableOfContents: "on",
  titlePage: "off",
  strict: true,
  metadata: {
    title: "Title",
    subtitle: "Subtitle",
    authors: ["Ada Lovelace"],
    date: "2 December 2026",
    subject: "Subject",
    keywords: ["one", "two"],
    language: "en",
  },
  filename: "report",
} satisfies SettingsSnapshot;

const withoutTheme = (themeId: string): ReturnType<typeof themeSummaries> =>
  themeSummaries().filter((theme) => theme.id !== themeId);

describe("emptyMetadata and defaultSettings", () => {
  it("leave every metadata field empty", () => {
    expect(emptyMetadata()).toStrictEqual({
      title: "",
      subtitle: "",
      authors: [],
      date: "",
      subject: "",
      keywords: [],
      language: "",
    });
  });

  it("select the default theme and format, theme defaults, no strict mode, no file name", () => {
    expect(defaultSettings()).toStrictEqual({
      themeId: "default",
      formatId: "docx",
      tableOfContents: "theme",
      titlePage: "theme",
      strict: false,
      metadata: emptyMetadata(),
      filename: "",
    });
  });

  it("return a fresh metadata object each time", () => {
    expect(emptyMetadata()).not.toBe(emptyMetadata());
    expect(emptyMetadata().authors).not.toBe(emptyMetadata().authors);
  });
});

describe("isValidFilename", () => {
  it.each(["", "   ", "report", " report ", "Report 2026.v1-final_x", "x".repeat(200)])(
    "accepts %j",
    (filename) => {
      expect(isValidFilename(filename)).toBe(true);
    },
  );

  it.each(["x".repeat(201), "rapport é", "a/b", "a\\b", "report:1", "report*", "日本"])(
    "refuses %j",
    (filename) => {
      expect(isValidFilename(filename)).toBe(false);
    },
  );
});

describe("resolveSelection", () => {
  it("keeps a saved theme and format that are still listed", () => {
    expect(resolveSelection("corporate", "docx", themeSummaries(), [docxFormat()])).toStrictEqual({
      themeId: "corporate",
      formatId: "docx",
      fallbackThemeLabel: null,
      fallbackFormatLabel: null,
    });
  });

  it("falls back to the default theme when the saved theme is gone", () => {
    expect(resolveSelection("gone", "docx", themeSummaries(), [docxFormat()])).toStrictEqual({
      themeId: "default",
      formatId: "docx",
      fallbackThemeLabel: "Default",
      fallbackFormatLabel: null,
    });
  });

  it("falls back to the first listed theme when the default theme is not listed either", () => {
    expect(resolveSelection("gone", "docx", withoutTheme("default"), [docxFormat()])).toMatchObject(
      { themeId: "corporate", fallbackThemeLabel: "Corporate" },
    );
  });

  it("keeps the saved theme id without label when no theme is listed", () => {
    expect(resolveSelection("corporate", "docx", [], [docxFormat()])).toMatchObject({
      themeId: "corporate",
      fallbackThemeLabel: null,
    });
  });

  it("falls back to the default format when the saved format is gone", () => {
    expect(
      resolveSelection("default", "pdf", themeSummaries(), [odtFormat(), docxFormat()]),
    ).toMatchObject({ formatId: "docx", fallbackFormatLabel: "Word document" });
  });

  it("falls back to the first listed format when the default format is not listed either", () => {
    expect(resolveSelection("default", "pdf", themeSummaries(), [odtFormat()])).toMatchObject({
      formatId: "odt",
      fallbackFormatLabel: "OpenDocument text",
    });
  });

  it("keeps the saved format id without label when no format is listed", () => {
    expect(resolveSelection("default", "pdf", themeSummaries(), [])).toMatchObject({
      formatId: "pdf",
      fallbackFormatLabel: null,
    });
  });
});

describe("useSettingsStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("starts with the default settings", () => {
    const settings = useSettingsStore();
    expect(settings.snapshot).toStrictEqual(defaultSettings());
    expect(settings.filenameValid).toBe(true);
    expect(settings.limitationsRevealRequest).toBe(0);
  });

  it("applies a snapshot", () => {
    const settings = useSettingsStore();
    settings.applySnapshot(FILLED_SNAPSHOT);
    expect(settings.snapshot).toStrictEqual(FILLED_SNAPSHOT);
    expect(settings.themeId).toBe("corporate");
    expect(settings.tableOfContents).toBe("on");
    expect(settings.titlePage).toBe("off");
    expect(settings.strict).toBe(true);
    expect(settings.filename).toBe("report");
  });

  it("copies the lists of an applied snapshot", () => {
    const authors = ["Ada Lovelace"];
    const settings = useSettingsStore();
    settings.applySnapshot({
      ...FILLED_SNAPSHOT,
      metadata: { ...FILLED_SNAPSHOT.metadata, authors },
    });
    authors.push("Alan Turing");
    expect(settings.metadata.authors).toStrictEqual(["Ada Lovelace"]);
  });

  it("gives a snapshot whose lists do not alias the store", () => {
    const settings = useSettingsStore();
    settings.setMetadataList("keywords", ["one"]);
    const snapshot = settings.snapshot;
    expect(snapshot.metadata.keywords).not.toBe(settings.metadata.keywords);
    expect(snapshot.metadata.keywords).toStrictEqual(["one"]);
  });

  it("resets every setting to its default", () => {
    const settings = useSettingsStore();
    settings.applySnapshot(FILLED_SNAPSHOT);
    settings.reset();
    expect(settings.snapshot).toStrictEqual(defaultSettings());
  });

  it.each(["title", "subtitle", "date", "subject", "language"] as const)(
    "sets the metadata text %s",
    (key) => {
      const settings = useSettingsStore();
      settings.setMetadataText(key, "value");
      expect(settings.metadata[key]).toBe("value");
      expect(settings.snapshot.metadata[key]).toBe("value");
    },
  );

  it.each(["authors", "keywords"] as const)("sets the metadata list %s from a copy", (key) => {
    const entries = ["one", "two"];
    const settings = useSettingsStore();
    settings.setMetadataList(key, entries);
    entries.push("three");
    expect(settings.metadata[key]).toStrictEqual(["one", "two"]);
  });

  it("validates the file name", () => {
    const settings = useSettingsStore();
    settings.filename = "a/b";
    expect(settings.filenameValid).toBe(false);
    settings.filename = "report";
    expect(settings.filenameValid).toBe(true);
  });

  it("counts the requests to reveal the known limitations", () => {
    const settings = useSettingsStore();
    settings.requestLimitationsReveal();
    settings.requestLimitationsReveal();
    expect(settings.limitationsRevealRequest).toBe(2);
  });
});
