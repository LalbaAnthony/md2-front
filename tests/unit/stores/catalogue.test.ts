import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { listFormats, listThemes, readTheme } from "../../../src/api/client";
import { useCatalogueStore } from "../../../src/stores/catalogue";
import { useSettingsStore } from "../../../src/stores/settings";
import { useStatusStore } from "../../../src/stores/status";
import { deferred } from "../../helpers/unit-async";
import { docxFormat, odtFormat, themeDetail, themeSummaries } from "../../helpers/unit-fixtures";

vi.mock("../../../src/api/client");

const listThemesMock = vi.mocked(listThemes);
const listFormatsMock = vi.mocked(listFormats);
const readThemeMock = vi.mocked(readTheme);

const RATE_LIMITED = {
  kind: "http",
  status: 429,
  code: "RATE_LIMITED",
  requestId: "8d9e0f1a",
  retryAfterSeconds: 23,
} as const;

const respondWithCatalogue = (): void => {
  listThemesMock.mockResolvedValue({ ok: true, value: themeSummaries() });
  listFormatsMock.mockResolvedValue({ ok: true, value: [docxFormat(), odtFormat()] });
};

const respondWithDetails = (): void => {
  readThemeMock.mockImplementation((themeId) =>
    Promise.resolve(
      themeId === "corporate"
        ? { ok: true, value: themeDetail("corporate") }
        : { ok: true, value: themeDetail("default") },
    ),
  );
};

const settle = async (): Promise<void> => {
  await nextTick();
  await Promise.resolve();
  await nextTick();
};

describe("useCatalogueStore, loading", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.useFakeTimers();
    listThemesMock.mockReset();
    listFormatsMock.mockReset();
    readThemeMock.mockReset();
    respondWithDetails();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts loading, without themes or formats", () => {
    const catalogue = useCatalogueStore();
    expect(catalogue.loadState).toBe("loading");
    expect(catalogue.themes).toStrictEqual([]);
    expect(catalogue.formats).toStrictEqual([]);
    expect(catalogue.failure).toBeNull();
    expect(catalogue.selectedTheme).toBeNull();
    expect(catalogue.selectedFormat).toBeNull();
    expect(catalogue.selectedThemeDetail).toBeNull();
  });

  it("loads the themes and formats", async () => {
    respondWithCatalogue();
    const catalogue = useCatalogueStore();
    await catalogue.load({ announce: true });
    expect(catalogue.loadState).toBe("ready");
    expect(catalogue.themes.map((theme) => theme.id)).toStrictEqual([
      "default",
      "corporate",
      "academic",
      "technical",
    ]);
    expect(catalogue.formats.map((format) => format.id)).toStrictEqual(["docx", "odt"]);
    expect(catalogue.failure).toBeNull();
    expect(catalogue.selectedTheme?.id).toBe("default");
    expect(catalogue.selectedFormat?.id).toBe("docx");
  });

  it("is loading again while a reload is in flight", async () => {
    respondWithCatalogue();
    const catalogue = useCatalogueStore();
    await catalogue.load({ announce: true });
    const reload = catalogue.load({ announce: false });
    expect(catalogue.loadState).toBe("loading");
    await reload;
    expect(catalogue.loadState).toBe("ready");
  });

  it("fails with the failure of the theme list", async () => {
    listThemesMock.mockResolvedValue({ ok: false, failure: { kind: "network" } });
    listFormatsMock.mockResolvedValue({ ok: true, value: [docxFormat()] });
    const catalogue = useCatalogueStore();
    await catalogue.load({ announce: true });
    expect(catalogue.loadState).toBe("failed");
    expect(catalogue.failure).toStrictEqual({ kind: "network" });
  });

  it("fails with the failure of the format list", async () => {
    listThemesMock.mockResolvedValue({ ok: true, value: themeSummaries() });
    listFormatsMock.mockResolvedValue({ ok: false, failure: { kind: "timeout" } });
    const catalogue = useCatalogueStore();
    await catalogue.load({ announce: true });
    expect(catalogue.loadState).toBe("failed");
    expect(catalogue.failure).toStrictEqual({ kind: "timeout" });
  });

  it("reports the failure of the theme list first when both fail", async () => {
    listThemesMock.mockResolvedValue({ ok: false, failure: { kind: "network" } });
    listFormatsMock.mockResolvedValue({ ok: false, failure: { kind: "timeout" } });
    const catalogue = useCatalogueStore();
    await catalogue.load({ announce: true });
    expect(catalogue.failure).toStrictEqual({ kind: "network" });
  });

  it("starts the countdown of a failure that carries retryAfterSeconds", async () => {
    listThemesMock.mockResolvedValue({ ok: false, failure: RATE_LIMITED });
    listFormatsMock.mockResolvedValue({ ok: true, value: [docxFormat()] });
    const catalogue = useCatalogueStore();
    const status = useStatusStore();
    await catalogue.load({ announce: true });
    expect(status.countdownRunning).toBe(true);
    expect(status.countdownRemaining).toBe(23);
  });

  it("starts no countdown for an http failure without retryAfterSeconds", async () => {
    listThemesMock.mockResolvedValue({
      ok: false,
      failure: { ...RATE_LIMITED, status: 500, code: "INTERNAL", retryAfterSeconds: null },
    });
    listFormatsMock.mockResolvedValue({ ok: true, value: [docxFormat()] });
    const catalogue = useCatalogueStore();
    const status = useStatusStore();
    await catalogue.load({ announce: true });
    expect(status.countdownRunning).toBe(false);
  });

  it("clears the failure after a successful reload", async () => {
    listThemesMock.mockResolvedValueOnce({ ok: false, failure: { kind: "network" } });
    listFormatsMock.mockResolvedValue({ ok: true, value: [docxFormat()] });
    const catalogue = useCatalogueStore();
    await catalogue.load({ announce: true });
    respondWithCatalogue();
    await catalogue.load({ announce: true });
    expect(catalogue.loadState).toBe("ready");
    expect(catalogue.failure).toBeNull();
  });

  it("ignores a load that a newer load overtook", async () => {
    const staleThemes = deferred<Awaited<ReturnType<typeof listThemes>>>();
    listThemesMock.mockReturnValueOnce(staleThemes.promise);
    listFormatsMock.mockResolvedValue({ ok: true, value: [docxFormat()] });
    const catalogue = useCatalogueStore();
    const stale = catalogue.load({ announce: true });
    listThemesMock.mockResolvedValue({ ok: true, value: themeSummaries() });
    await catalogue.load({ announce: true });
    staleThemes.resolve({ ok: false, failure: { kind: "network" } });
    await stale;
    expect(catalogue.loadState).toBe("ready");
    expect(catalogue.failure).toBeNull();
    expect(catalogue.themes).toHaveLength(4);
  });
});

describe("useCatalogueStore, selection rules", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    listThemesMock.mockReset();
    listFormatsMock.mockReset();
    readThemeMock.mockReset();
    respondWithCatalogue();
    respondWithDetails();
  });

  it("keeps a restored theme and format that are still listed, silently", async () => {
    const settings = useSettingsStore();
    const status = useStatusStore();
    settings.themeId = "corporate";
    settings.formatId = "odt";
    await useCatalogueStore().load({ announce: true });
    expect(settings.themeId).toBe("corporate");
    expect(settings.formatId).toBe("odt");
    expect(status.message).toBeNull();
  });

  it("falls back to the default theme and announces it", async () => {
    const settings = useSettingsStore();
    const status = useStatusStore();
    settings.themeId = "Retired";
    await useCatalogueStore().load({ announce: true });
    expect(settings.themeId).toBe("default");
    expect(status.message).toStrictEqual({
      kind: "info",
      text: "The theme Retired saved in this browser is no longer available. Default is selected.",
    });
  });

  it("falls back to the default format and announces it", async () => {
    const settings = useSettingsStore();
    const status = useStatusStore();
    settings.formatId = "pdf";
    await useCatalogueStore().load({ announce: true });
    expect(settings.formatId).toBe("docx");
    expect(status.message).toStrictEqual({
      kind: "info",
      text: "The format pdf saved in this browser is no longer available. Word document is selected.",
    });
  });

  it("announces the theme fallback when both the theme and the format fall back", async () => {
    const settings = useSettingsStore();
    const status = useStatusStore();
    settings.themeId = "Retired";
    settings.formatId = "pdf";
    await useCatalogueStore().load({ announce: true });
    expect(settings.themeId).toBe("default");
    expect(settings.formatId).toBe("docx");
    expect(status.message).toMatchObject({
      text: "The theme Retired saved in this browser is no longer available. Default is selected.",
    });
  });

  it("applies the fallback without announcing it on a silent reload", async () => {
    const settings = useSettingsStore();
    const status = useStatusStore();
    settings.themeId = "Retired";
    await useCatalogueStore().load({ announce: false });
    expect(settings.themeId).toBe("default");
    expect(status.message).toBeNull();
  });

  it("clears a failure shown in the status on an announced reload", async () => {
    const status = useStatusStore();
    status.showFailure("The service could not be reached.", null);
    await useCatalogueStore().load({ announce: true });
    expect(status.message).toBeNull();
  });

  it("keeps a failure shown in the status on a silent reload", async () => {
    const status = useStatusStore();
    status.showFailure("The selected theme is no longer available.", "id");
    await useCatalogueStore().load({ announce: false });
    expect(status.message).toMatchObject({ kind: "failure" });
  });
});

describe("useCatalogueStore, theme details and caveats", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    listThemesMock.mockReset();
    listFormatsMock.mockReset();
    readThemeMock.mockReset();
    respondWithCatalogue();
    respondWithDetails();
  });

  it("loads the detail of the selected theme", async () => {
    const catalogue = useCatalogueStore();
    await catalogue.load({ announce: true });
    await settle();
    expect(readThemeMock.mock.calls).toStrictEqual([["default"]]);
    expect(catalogue.selectedThemeDetail).toStrictEqual(themeDetail("default"));
  });

  it("caches the details by id and hash", async () => {
    const settings = useSettingsStore();
    const catalogue = useCatalogueStore();
    await catalogue.load({ announce: true });
    await settle();
    settings.themeId = "corporate";
    await settle();
    settings.themeId = "default";
    await settle();
    settings.themeId = "corporate";
    await settle();
    expect(readThemeMock.mock.calls).toStrictEqual([["default"], ["corporate"]]);
    expect(catalogue.selectedThemeDetail).toStrictEqual(themeDetail("corporate"));
  });

  it("loads the detail again when the hash of the theme changes", async () => {
    const catalogue = useCatalogueStore();
    await catalogue.load({ announce: true });
    await settle();
    listThemesMock.mockResolvedValue({
      ok: true,
      value: themeSummaries().map((theme) => ({ ...theme, hash: `${theme.hash}-2` })),
    });
    await catalogue.load({ announce: false });
    await settle();
    expect(readThemeMock.mock.calls).toStrictEqual([["default"], ["default"]]);
  });

  it("does not request a detail twice while it is pending", async () => {
    const pending = deferred<Awaited<ReturnType<typeof readTheme>>>();
    readThemeMock.mockReturnValueOnce(pending.promise);
    const settings = useSettingsStore();
    const catalogue = useCatalogueStore();
    await catalogue.load({ announce: true });
    await settle();
    settings.themeId = "corporate";
    await settle();
    settings.themeId = "default";
    await settle();
    expect(readThemeMock.mock.calls).toStrictEqual([["default"], ["corporate"]]);
    pending.resolve({ ok: true, value: themeDetail("default") });
    await settle();
    expect(catalogue.selectedThemeDetail).toStrictEqual(themeDetail("default"));
  });

  it("leaves the detail unknown when it fails to load, and tries again later", async () => {
    readThemeMock.mockResolvedValueOnce({ ok: false, failure: { kind: "network" } });
    const settings = useSettingsStore();
    const catalogue = useCatalogueStore();
    await catalogue.load({ announce: true });
    await settle();
    expect(catalogue.selectedThemeDetail).toBeNull();
    settings.themeId = "corporate";
    await settle();
    settings.themeId = "default";
    await settle();
    expect(readThemeMock.mock.calls).toStrictEqual([["default"], ["corporate"], ["default"]]);
    expect(catalogue.selectedThemeDetail).toStrictEqual(themeDetail("default"));
  });

  it("lists the caveats of the selected theme for the selected format", async () => {
    const settings = useSettingsStore();
    const catalogue = useCatalogueStore();
    settings.themeId = "corporate";
    await catalogue.load({ announce: true });
    await settle();
    expect(catalogue.selectedCaveats).toStrictEqual(themeDetail("corporate").caveats["docx"]);
  });

  it("lists the caveats of the format while the theme detail is unknown", async () => {
    readThemeMock.mockResolvedValue({ ok: false, failure: { kind: "network" } });
    const catalogue = useCatalogueStore();
    await catalogue.load({ announce: true });
    await settle();
    expect(catalogue.selectedCaveats).toStrictEqual(docxFormat().caveats);
  });

  it("lists the caveats of the format when the theme detail has none for it", async () => {
    listFormatsMock.mockResolvedValue({
      ok: true,
      value: [docxFormat(), { ...odtFormat(), caveats: ["Page numbers are not rendered."] }],
    });
    const settings = useSettingsStore();
    const catalogue = useCatalogueStore();
    await catalogue.load({ announce: true });
    await settle();
    settings.formatId = "odt";
    expect(catalogue.selectedCaveats).toStrictEqual(["Page numbers are not rendered."]);
  });

  it("lists the empty caveats of the theme detail rather than those of the format", async () => {
    const catalogue = useCatalogueStore();
    await catalogue.load({ announce: true });
    await settle();
    expect(catalogue.selectedThemeDetail?.caveats["docx"]).toStrictEqual([]);
    expect(catalogue.selectedCaveats).toStrictEqual([]);
  });

  it("lists no caveat when no format is selected", () => {
    expect(useCatalogueStore().selectedCaveats).toStrictEqual([]);
  });

  it("finds a format by id", async () => {
    const catalogue = useCatalogueStore();
    await catalogue.load({ announce: true });
    expect(catalogue.formatById("odt")?.label).toBe("OpenDocument text");
    expect(catalogue.formatById("pdf")).toBeNull();
  });
});
