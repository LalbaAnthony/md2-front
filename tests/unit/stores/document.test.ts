import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { STATE_STORAGE_KEY } from "../../../src/constants";
import { STORAGE_FAILURE_NOTICE } from "../../../src/conversion/messages";
import { fetchRemoteText } from "../../../src/import/remote";
import { SAMPLE_DOCUMENT, isBlankDocument, useDocumentStore } from "../../../src/stores/document";
import { defaultSettings, useSettingsStore } from "../../../src/stores/settings";
import { useStatusStore } from "../../../src/stores/status";
import { deferred, fakeEditorController } from "../../helpers/unit-async";
import { installStorage, makeStorageUnavailable, quotaExceeded } from "../../helpers/unit-storage";

vi.mock("../../../src/import/remote");

const fetchRemoteTextMock = vi.mocked(fetchRemoteText);

const STORED_STATE = {
  version: 1,
  markdown: "# Restored",
  themeId: "corporate",
  formatId: "docx",
  tableOfContents: "on",
  titlePage: "off",
  strict: true,
  metadata: {
    title: "Report",
    subtitle: "",
    authors: ["Ada Lovelace"],
    date: "",
    subject: "",
    keywords: ["finance"],
    language: "en",
  },
  filename: "report",
} as const;

const markdownFile = (content: string, name = "notes.md"): File =>
  new File([content], name, { type: "text/markdown" });

const storedState = (storage: Storage): string | null => storage.getItem(STATE_STORAGE_KEY);

const stateOf = (markdown: string): string =>
  JSON.stringify({
    version: 1,
    markdown,
    themeId: "default",
    formatId: "docx",
    tableOfContents: "theme",
    titlePage: "theme",
    strict: false,
    metadata: defaultSettings().metadata,
    filename: "",
  });

beforeEach(() => {
  setActivePinia(createPinia());
  vi.useFakeTimers();
  fetchRemoteTextMock.mockReset();
  fetchRemoteTextMock.mockImplementation((url) =>
    Promise.resolve({ ok: true, text: "# Remote", fetchedUrl: url }),
  );
});

afterEach(() => {
  vi.useRealTimers();
});

describe("isBlankDocument", () => {
  it.each(["", " ", "\n\t \n"])("is true for %j", (text) => {
    expect(isBlankDocument(text)).toBe(true);
  });

  it.each(["a", "  # Title  "])("is false for %j", (text) => {
    expect(isBlankDocument(text)).toBe(false);
  });
});

describe("useDocumentStore, initial state and restore", () => {
  it("starts with the sample document", () => {
    installStorage();
    const documentStore = useDocumentStore();
    expect(documentStore.text).toBe(SAMPLE_DOCUMENT);
    expect(SAMPLE_DOCUMENT.startsWith("---\ntitle: Welcome to md2")).toBe(true);
    expect(documentStore.pendingReplacement).toBeNull();
    expect(documentStore.urlImportBusy).toBe(false);
  });

  it("restores a valid stored state into the document and the settings", () => {
    installStorage({ [STATE_STORAGE_KEY]: JSON.stringify(STORED_STATE) });
    const documentStore = useDocumentStore();
    const settings = useSettingsStore();
    documentStore.restore();
    expect(documentStore.text).toBe("# Restored");
    expect(settings.snapshot).toStrictEqual({
      themeId: "corporate",
      formatId: "docx",
      tableOfContents: "on",
      titlePage: "off",
      strict: true,
      metadata: STORED_STATE.metadata,
      filename: "report",
    });
  });

  it("keeps the first visit state when nothing is stored", () => {
    installStorage();
    const documentStore = useDocumentStore();
    const status = useStatusStore();
    documentStore.restore();
    expect(documentStore.text).toBe(SAMPLE_DOCUMENT);
    expect(useSettingsStore().snapshot).toStrictEqual(defaultSettings());
    expect(status.message).toBeNull();
  });

  it("keeps the first visit state when the stored state is invalid", () => {
    installStorage({ [STATE_STORAGE_KEY]: '{"version":1}' });
    const documentStore = useDocumentStore();
    documentStore.restore();
    expect(documentStore.text).toBe(SAMPLE_DOCUMENT);
  });

  it("reports once that storage is unavailable", () => {
    makeStorageUnavailable();
    const documentStore = useDocumentStore();
    const status = useStatusStore();
    documentStore.restore();
    expect(documentStore.text).toBe(SAMPLE_DOCUMENT);
    expect(status.message).toStrictEqual({ kind: "info", text: STORAGE_FAILURE_NOTICE });
  });
});

describe("useDocumentStore, autosave", () => {
  it("saves AUTOSAVE_DEBOUNCE_MS after the last text change", async () => {
    const storage = installStorage();
    const documentStore = useDocumentStore();
    documentStore.startAutosave();
    documentStore.updateFromEditor("# One");
    await nextTick();
    vi.advanceTimersByTime(300);
    documentStore.updateFromEditor("# Two");
    await nextTick();
    vi.advanceTimersByTime(499);
    expect(storedState(storage)).toBeNull();
    vi.advanceTimersByTime(1);
    expect(storedState(storage)).toBe(stateOf("# Two"));
  });

  it("saves after a settings change", async () => {
    const storage = installStorage();
    const documentStore = useDocumentStore();
    documentStore.startAutosave();
    useSettingsStore().filename = "report";
    await nextTick();
    vi.advanceTimersByTime(500);
    expect(storedState(storage)).toContain('"filename":"report"');
  });

  it("does not save before autosave starts", async () => {
    const storage = installStorage();
    const documentStore = useDocumentStore();
    documentStore.updateFromEditor("# One");
    await nextTick();
    vi.advanceTimersByTime(500);
    expect(storedState(storage)).toBeNull();
  });

  it("starts autosave only once", async () => {
    const storage = installStorage();
    const setItemSpy = vi.spyOn(storage, "setItem");
    const documentStore = useDocumentStore();
    documentStore.startAutosave();
    documentStore.startAutosave();
    documentStore.updateFromEditor("# One");
    await nextTick();
    vi.advanceTimersByTime(500);
    expect(setItemSpy).toHaveBeenCalledTimes(1);
  });

  it("saves at once on pagehide", () => {
    const storage = installStorage();
    const documentStore = useDocumentStore();
    documentStore.startAutosave();
    documentStore.updateFromEditor("# Leaving");
    window.dispatchEvent(new Event("pagehide"));
    expect(storedState(storage)).toBe(stateOf("# Leaving"));
  });

  it("saves at once on demand and cancels the pending save", async () => {
    const storage = installStorage();
    const setItemSpy = vi.spyOn(storage, "setItem");
    const documentStore = useDocumentStore();
    documentStore.startAutosave();
    documentStore.updateFromEditor("# Now");
    await nextTick();
    documentStore.saveNow();
    expect(storedState(storage)).toBe(stateOf("# Now"));
    vi.advanceTimersByTime(500);
    expect(setItemSpy).toHaveBeenCalledTimes(1);
  });

  it("reports once that a save failed and keeps working", () => {
    const storage = installStorage();
    vi.spyOn(storage, "setItem").mockImplementation(() => {
      throw quotaExceeded();
    });
    const documentStore = useDocumentStore();
    const status = useStatusStore();
    documentStore.saveNow();
    expect(status.message).toStrictEqual({ kind: "info", text: STORAGE_FAILURE_NOTICE });
    status.clear();
    documentStore.saveNow();
    expect(status.message).toBeNull();
  });
});

describe("useDocumentStore, editor controller", () => {
  beforeEach(() => {
    installStorage();
  });

  it("follows the text of the editor", () => {
    const documentStore = useDocumentStore();
    documentStore.updateFromEditor("# Typed");
    expect(documentStore.text).toBe("# Typed");
  });

  it("writes programmatic changes through the registered editor", () => {
    const controller = fakeEditorController();
    const documentStore = useDocumentStore();
    documentStore.registerEditor(controller);
    documentStore.updateFromEditor("# Typed");
    documentStore.resetAll();
    expect(controller.replaceText).toHaveBeenCalledWith(SAMPLE_DOCUMENT);
    expect(documentStore.text).toBe("# Typed");
  });

  it("runs editor commands through the registered editor", () => {
    const controller = fakeEditorController();
    const documentStore = useDocumentStore();
    documentStore.runCommand("bold");
    documentStore.registerEditor(controller);
    documentStore.runCommand("heading");
    expect(controller.runCommand.mock.calls).toStrictEqual([["heading"]]);
  });

  it("focuses the editor on the next tick", async () => {
    const controller = fakeEditorController();
    const documentStore = useDocumentStore();
    documentStore.registerEditor(controller);
    documentStore.focusEditor();
    expect(controller.focus).not.toHaveBeenCalled();
    await nextTick();
    expect(controller.focus).toHaveBeenCalledTimes(1);
  });

  it("focuses nothing without a registered editor", async () => {
    const documentStore = useDocumentStore();
    documentStore.focusEditor();
    await nextTick();
    expect(documentStore.text).toBe(SAMPLE_DOCUMENT);
  });

  it("keeps the registered editor when another one unregisters", () => {
    const controller = fakeEditorController();
    const documentStore = useDocumentStore();
    documentStore.registerEditor(controller);
    documentStore.unregisterEditor(fakeEditorController());
    documentStore.runCommand("italic");
    expect(controller.runCommand).toHaveBeenCalledWith("italic");
  });

  it("forgets the registered editor when it unregisters", () => {
    const controller = fakeEditorController();
    const documentStore = useDocumentStore();
    documentStore.registerEditor(controller);
    documentStore.unregisterEditor(controller);
    documentStore.runCommand("italic");
    documentStore.resetAll();
    expect(controller.runCommand).not.toHaveBeenCalled();
    expect(controller.replaceText).not.toHaveBeenCalled();
    expect(documentStore.text).toBe(SAMPLE_DOCUMENT);
  });
});

describe("useDocumentStore, replacement", () => {
  beforeEach(() => {
    installStorage();
  });

  it("replaces a blank document at once, focuses the editor and announces it", async () => {
    const controller = fakeEditorController();
    controller.replaceText.mockImplementation((text) => {
      useDocumentStore().updateFromEditor(text);
    });
    const documentStore = useDocumentStore();
    const status = useStatusStore();
    documentStore.registerEditor(controller);
    documentStore.updateFromEditor("  ");
    await documentStore.openFiles([markdownFile("# Opened")]);
    await nextTick();
    expect(documentStore.text).toBe("# Opened");
    expect(documentStore.pendingReplacement).toBeNull();
    expect(controller.focus).toHaveBeenCalledTimes(1);
    expect(status.message).toStrictEqual({ kind: "info", text: "Opened notes.md." });
  });

  it("waits for a confirmation before replacing a document that is not blank", async () => {
    const documentStore = useDocumentStore();
    const status = useStatusStore();
    await documentStore.openFiles([markdownFile("# Opened")]);
    expect(documentStore.text).toBe(SAMPLE_DOCUMENT);
    expect(documentStore.pendingReplacement).toStrictEqual({
      text: "# Opened",
      sourceName: "notes.md",
      statusName: "notes.md",
    });
    expect(status.message).toBeNull();
  });

  it("replaces the document when the replacement is confirmed", async () => {
    const documentStore = useDocumentStore();
    const status = useStatusStore();
    await documentStore.openFiles([markdownFile("# Opened")]);
    documentStore.confirmReplacement();
    expect(documentStore.text).toBe("# Opened");
    expect(documentStore.pendingReplacement).toBeNull();
    expect(status.message).toStrictEqual({ kind: "info", text: "Opened notes.md." });
  });

  it("leaves everything as it was when the replacement is cancelled", async () => {
    const documentStore = useDocumentStore();
    const status = useStatusStore();
    await documentStore.openFiles([markdownFile("# Opened")]);
    documentStore.cancelReplacement();
    expect(documentStore.text).toBe(SAMPLE_DOCUMENT);
    expect(documentStore.pendingReplacement).toBeNull();
    expect(status.message).toBeNull();
  });

  it("does nothing when a confirmation arrives without a pending replacement", () => {
    const documentStore = useDocumentStore();
    const status = useStatusStore();
    documentStore.confirmReplacement();
    expect(documentStore.text).toBe(SAMPLE_DOCUMENT);
    expect(status.message).toBeNull();
  });

  it("does not change the file name setting", async () => {
    const documentStore = useDocumentStore();
    const settings = useSettingsStore();
    documentStore.updateFromEditor("");
    await documentStore.openFiles([markdownFile("# Opened", "chapter.md")]);
    expect(settings.filename).toBe("");
  });
});

describe("useDocumentStore, openFiles failures", () => {
  beforeEach(() => {
    installStorage();
  });

  it.each([
    {
      name: "several files",
      files: () => [markdownFile("a", "a.md"), markdownFile("b", "b.md")],
      message: "Drop one file at a time.",
    },
    {
      name: "a file above the limit",
      files: () => [markdownFile("x".repeat(2_000_001))],
      message: "This file is too large to convert (limit 2 MB).",
    },
    {
      name: "a file that is not UTF-8",
      files: () => [new File([new Uint8Array([0x63, 0xe9])], "latin1.md")],
      message: "This file is not UTF-8 text.",
    },
  ])("shows the failure for $name and keeps the document", async ({ files, message }) => {
    const documentStore = useDocumentStore();
    const status = useStatusStore();
    await documentStore.openFiles(files());
    expect(status.message).toStrictEqual({ kind: "failure", text: message, requestId: null });
    expect(documentStore.text).toBe(SAMPLE_DOCUMENT);
    expect(documentStore.pendingReplacement).toBeNull();
  });
});

describe("useDocumentStore, openUrl", () => {
  beforeEach(() => {
    installStorage();
  });

  it("refuses an input that is not a URL", async () => {
    await expect(useDocumentStore().openUrl("notes.md")).resolves.toStrictEqual({
      ok: false,
      message: "Enter a full URL, starting with https://.",
    });
    expect(fetchRemoteTextMock).not.toHaveBeenCalled();
  });

  it("refuses a URL that is not https", async () => {
    await expect(useDocumentStore().openUrl("http://example.com/a.md")).resolves.toStrictEqual({
      ok: false,
      message: "Only https URLs can be opened.",
    });
    expect(fetchRemoteTextMock).not.toHaveBeenCalled();
  });

  it("fetches the rewritten URL with the size limit and the import timeout", async () => {
    const documentStore = useDocumentStore();
    await documentStore.openUrl(" https://github.com/owner/repo/blob/main/README.md?plain=1 ");
    expect(
      fetchRemoteTextMock.mock.calls.map(([url, options]) => [url.href, options]),
    ).toStrictEqual([
      [
        "https://raw.githubusercontent.com/owner/repo/main/README.md",
        { limitBytes: 2_000_000, timeoutMs: 15_000 },
      ],
    ]);
  });

  it("replaces a blank document and names the fetched URL without its scheme", async () => {
    const documentStore = useDocumentStore();
    const status = useStatusStore();
    documentStore.updateFromEditor("");
    await expect(
      documentStore.openUrl("https://github.com/owner/repo/blob/main/README.md"),
    ).resolves.toStrictEqual({ ok: true });
    expect(documentStore.text).toBe("# Remote");
    expect(status.message).toStrictEqual({
      kind: "info",
      text: "Opened raw.githubusercontent.com/owner/repo/main/README.md.",
    });
  });

  it("asks for a confirmation before replacing a document that is not blank", async () => {
    const documentStore = useDocumentStore();
    await documentStore.openUrl("https://example.com/notes.md");
    expect(documentStore.pendingReplacement).toStrictEqual({
      text: "# Remote",
      sourceName: "example.com/notes.md",
      statusName: "example.com/notes.md",
    });
  });

  it("is busy while the fetch is in flight", async () => {
    const pending = deferred<Awaited<ReturnType<typeof fetchRemoteText>>>();
    fetchRemoteTextMock.mockReturnValue(pending.promise);
    const documentStore = useDocumentStore();
    const opening = documentStore.openUrl("https://example.com/notes.md");
    expect(documentStore.urlImportBusy).toBe(true);
    pending.resolve({ ok: false, failure: { kind: "timeout" } });
    await opening;
    expect(documentStore.urlImportBusy).toBe(false);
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
  ] as const)("returns the message of %o and keeps the document", async (failure, message) => {
    fetchRemoteTextMock.mockResolvedValue({ ok: false, failure });
    const documentStore = useDocumentStore();
    await expect(documentStore.openUrl("https://example.com/notes.md")).resolves.toStrictEqual({
      ok: false,
      message,
    });
    expect(documentStore.text).toBe(SAMPLE_DOCUMENT);
    expect(documentStore.pendingReplacement).toBeNull();
    expect(documentStore.urlImportBusy).toBe(false);
  });
});

describe("useDocumentStore, resetAll", () => {
  it("returns to the first visit state and saves it at once", () => {
    const storage = installStorage();
    const documentStore = useDocumentStore();
    const settings = useSettingsStore();
    settings.applySnapshot({ ...defaultSettings(), themeId: "corporate", strict: true });
    documentStore.updateFromEditor("# Mine");
    documentStore.resetAll();
    expect(documentStore.text).toBe(SAMPLE_DOCUMENT);
    expect(settings.snapshot).toStrictEqual(defaultSettings());
    expect(storedState(storage)).toBe(stateOf(SAMPLE_DOCUMENT));
  });
});
