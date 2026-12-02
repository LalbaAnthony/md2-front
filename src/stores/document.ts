import { defineStore } from "pinia";
import { nextTick, ref, shallowRef, watch } from "vue";
import { requireAppConfig } from "../config";
import { AUTOSAVE_DEBOUNCE_MS, STORED_STATE_VERSION, URL_IMPORT_TIMEOUT_MS } from "../constants";
import sampleDocument from "../content/sample.md?raw";
import {
  fileImportMessage,
  openedMessage,
  remoteImportMessage,
  URL_INPUT_MESSAGES,
} from "../conversion/messages";
import { readMarkdownFile } from "../import/file";
import { fetchRemoteText } from "../import/remote";
import { describeFetchedUrl, parseImportUrl, rewriteToRawUrl } from "../import/url-rewrite";
import { isStorageAvailable, loadStoredState, saveStoredState } from "../persistence/storage";
import type { PendingReplacement, ReplacementOutcome } from "../types/document";
import type { EditorCommandId, EditorController } from "../types/editor";
import type { UrlImportOutcome } from "../types/import";
import type { StoredState } from "../types/storage";
import { useSettingsStore } from "./settings";
import { useStatusStore } from "./status";

export const SAMPLE_DOCUMENT = sampleDocument;

export const isBlankDocument = (text: string): boolean => text.trim().length === 0;

export const useDocumentStore = defineStore("document", () => {
  const settings = useSettingsStore();
  const status = useStatusStore();

  const text = ref(SAMPLE_DOCUMENT);
  const pendingReplacement = shallowRef<PendingReplacement | null>(null);
  const urlImportBusy = ref(false);
  let controller: EditorController | null = null;
  let autosaveTimer: number | null = null;
  let autosaveStarted = false;

  const registerEditor = (editor: EditorController): void => {
    controller = editor;
  };

  const unregisterEditor = (editor: EditorController): void => {
    if (controller === editor) {
      controller = null;
    }
  };

  const updateFromEditor = (nextText: string): void => {
    text.value = nextText;
  };

  const writeText = (nextText: string): void => {
    if (controller === null) {
      text.value = nextText;
      return;
    }
    controller.replaceText(nextText);
  };

  const focusEditor = (): void => {
    void nextTick(() => {
      controller?.focus();
    });
  };

  const runCommand = (command: EditorCommandId): void => {
    controller?.runCommand(command);
  };

  const applyReplacement = (replacement: PendingReplacement): void => {
    writeText(replacement.text);
    focusEditor();
    status.announce(openedMessage(replacement.statusName));
  };

  const requestReplacement = (replacement: PendingReplacement): ReplacementOutcome => {
    if (isBlankDocument(text.value)) {
      applyReplacement(replacement);
      return "replaced";
    }
    pendingReplacement.value = replacement;
    return "awaiting-confirmation";
  };

  const confirmReplacement = (): void => {
    const replacement = pendingReplacement.value;
    pendingReplacement.value = null;
    if (replacement !== null) {
      applyReplacement(replacement);
    }
  };

  const cancelReplacement = (): void => {
    pendingReplacement.value = null;
  };

  const openFiles = async (files: readonly File[]): Promise<void> => {
    const limitBytes = requireAppConfig().maxRequestBytes;
    const result = await readMarkdownFile(files, limitBytes);
    if (!result.ok) {
      status.showFailure(fileImportMessage(result.reason, limitBytes), null);
      return;
    }
    requestReplacement({ text: result.text, sourceName: result.name, statusName: result.name });
  };

  const openUrl = async (input: string): Promise<UrlImportOutcome> => {
    const parsed = parseImportUrl(input);
    if (!parsed.ok) {
      return { ok: false, message: URL_INPUT_MESSAGES[parsed.reason] };
    }
    const limitBytes = requireAppConfig().maxRequestBytes;
    const fetchedUrl = rewriteToRawUrl(parsed.url);
    urlImportBusy.value = true;
    const result = await fetchRemoteText(fetchedUrl, {
      limitBytes,
      timeoutMs: URL_IMPORT_TIMEOUT_MS,
    });
    urlImportBusy.value = false;
    if (!result.ok) {
      return { ok: false, message: remoteImportMessage(result.failure, limitBytes) };
    }
    const description = describeFetchedUrl(result.fetchedUrl);
    requestReplacement({ text: result.text, sourceName: description, statusName: description });
    return { ok: true };
  };

  const currentState = (): StoredState => {
    const snapshot = settings.snapshot;
    return {
      version: STORED_STATE_VERSION,
      markdown: text.value,
      themeId: snapshot.themeId,
      formatId: snapshot.formatId,
      tableOfContents: snapshot.tableOfContents,
      titlePage: snapshot.titlePage,
      strict: snapshot.strict,
      metadata: {
        title: snapshot.metadata.title,
        subtitle: snapshot.metadata.subtitle,
        authors: [...snapshot.metadata.authors],
        date: snapshot.metadata.date,
        subject: snapshot.metadata.subject,
        keywords: [...snapshot.metadata.keywords],
        language: snapshot.metadata.language,
      },
      filename: snapshot.filename,
    };
  };

  const saveNow = (): void => {
    if (autosaveTimer !== null) {
      window.clearTimeout(autosaveTimer);
      autosaveTimer = null;
    }
    if (saveStoredState(currentState()) === "failed") {
      status.reportStorageFailure();
    }
  };

  const scheduleSave = (): void => {
    if (autosaveTimer !== null) {
      window.clearTimeout(autosaveTimer);
    }
    autosaveTimer = window.setTimeout(saveNow, AUTOSAVE_DEBOUNCE_MS);
  };

  const restore = (): void => {
    if (!isStorageAvailable()) {
      status.reportStorageFailure();
      return;
    }
    const stored = loadStoredState();
    if (stored === null) {
      return;
    }
    text.value = stored.markdown;
    settings.applySnapshot({
      themeId: stored.themeId,
      formatId: stored.formatId,
      tableOfContents: stored.tableOfContents,
      titlePage: stored.titlePage,
      strict: stored.strict,
      metadata: stored.metadata,
      filename: stored.filename,
    });
  };

  const startAutosave = (): void => {
    if (autosaveStarted) {
      return;
    }
    autosaveStarted = true;
    watch([text, () => settings.snapshot], scheduleSave);
    window.addEventListener("pagehide", saveNow);
  };

  const resetAll = (): void => {
    settings.reset();
    writeText(SAMPLE_DOCUMENT);
    saveNow();
  };

  return {
    text,
    pendingReplacement,
    urlImportBusy,
    registerEditor,
    unregisterEditor,
    updateFromEditor,
    focusEditor,
    runCommand,
    confirmReplacement,
    cancelReplacement,
    openFiles,
    openUrl,
    restore,
    startAutosave,
    saveNow,
    resetAll,
  };
});
