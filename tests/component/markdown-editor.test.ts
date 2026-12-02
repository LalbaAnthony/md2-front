import { EditorView } from "@codemirror/view";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import type { Pinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import MarkdownEditor from "../../src/components/MarkdownEditor.vue";
import { createMarkdownEditor } from "../../src/editor/setup";
import { SAMPLE_DOCUMENT, useDocumentStore } from "../../src/stores/document";
import { freshPinia, freshStorage } from "../helpers/component-dom";
import { rootElement } from "../helpers/component-queries";

vi.mock("../../src/editor/setup", { spy: true });

enableAutoUnmount(afterEach);

const NOTES = "# Notes\n\nFirst line.";

const mountEditor = (dark = false, pinia: Pinia = freshPinia()) =>
  mount(MarkdownEditor, {
    attachTo: document.body,
    props: { dark },
    global: { plugins: [pinia] },
  });

const editorView = (wrapper: ReturnType<typeof mountEditor>): EditorView => {
  const editor = rootElement(wrapper).querySelector(".cm-editor");
  if (!(editor instanceof HTMLElement)) {
    throw new Error("No CodeMirror editor is mounted.");
  }
  const view = EditorView.findFromDOM(editor);
  if (view === null) {
    throw new Error("The CodeMirror editor has no view.");
  }
  return view;
};

const content = (wrapper: ReturnType<typeof mountEditor>): HTMLElement => {
  const element = rootElement(wrapper).querySelector('[aria-label="Markdown document"]');
  if (!(element instanceof HTMLElement)) {
    throw new Error("The editor content is not named Markdown document.");
  }
  return element;
};

describe("MarkdownEditor", () => {
  beforeEach(() => {
    freshStorage();
  });

  it("mounts a CodeMirror editor named Markdown document holding the document text", () => {
    const wrapper = mountEditor();
    expect(content(wrapper).getAttribute("contenteditable")).toBe("true");
    expect(editorView(wrapper).state.doc.toString()).toBe(SAMPLE_DOCUMENT);
    expect(useDocumentStore().text).toBe(SAMPLE_DOCUMENT);
  });

  it("starts from the text already held by the document store", () => {
    const pinia = freshPinia();
    useDocumentStore().updateFromEditor(NOTES);
    expect(editorView(mountEditor(false, pinia)).state.doc.toString()).toBe(NOTES);
  });

  it("mirrors every edit into the document store", () => {
    const wrapper = mountEditor();
    const view = editorView(wrapper);
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: NOTES } });
    expect(useDocumentStore().text).toBe(NOTES);
  });

  it("applies programmatic changes of the document store through the editor", () => {
    const wrapper = mountEditor();
    const view = editorView(wrapper);
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: NOTES } });
    useDocumentStore().resetAll();
    expect(view.state.doc.toString()).toBe(SAMPLE_DOCUMENT);
    expect(useDocumentStore().text).toBe(SAMPLE_DOCUMENT);
  });

  it("runs the toolbar commands in the editor", () => {
    const wrapper = mountEditor();
    const view = editorView(wrapper);
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: "" } });
    useDocumentStore().runCommand("bold");
    expect(view.state.doc.toString()).toBe("****");
    expect(useDocumentStore().text).toBe("****");
  });

  it("asks to convert on Mod-Enter", () => {
    const wrapper = mountEditor();
    const event = new KeyboardEvent("keydown", {
      key: "Enter",
      code: "Enter",
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    content(wrapper).dispatchEvent(event);
    expect(wrapper.emitted("convert-shortcut")).toHaveLength(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it("follows the appearance", async () => {
    const wrapper = mountEditor(false);
    const view = editorView(wrapper);
    expect(view.state.facet(EditorView.darkTheme)).toBe(false);
    await wrapper.setProps({ dark: true });
    expect(view.state.facet(EditorView.darkTheme)).toBe(true);
    await wrapper.setProps({ dark: false });
    expect(view.state.facet(EditorView.darkTheme)).toBe(false);
  });

  it("starts dark in the dark appearance", () => {
    expect(editorView(mountEditor(true)).state.facet(EditorView.darkTheme)).toBe(true);
  });

  it("reports an editor that fails to start, and unmounts cleanly", () => {
    vi.mocked(createMarkdownEditor).mockImplementationOnce(() => {
      throw new Error("The editor could not start.");
    });
    const errors: string[] = [];
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(MarkdownEditor, { dark: false }).use(freshPinia());
    app.config.errorHandler = (error) => {
      errors.push(error instanceof Error ? error.message : "unknown");
    };
    app.mount(host);
    expect(errors).toEqual(["The editor could not start."]);
    expect(host.querySelector(".cm-editor")).toBeNull();
    app.unmount();
    host.remove();
    expect(errors).toHaveLength(1);
    const documentStore = useDocumentStore();
    documentStore.resetAll();
    expect(documentStore.text).toBe(SAMPLE_DOCUMENT);
  });

  it("removes the editor and hands the text back to the store when unmounted", () => {
    const wrapper = mountEditor();
    const host = rootElement(wrapper);
    wrapper.unmount();
    expect(host.querySelector(".cm-editor")).toBeNull();
    const documentStore = useDocumentStore();
    documentStore.updateFromEditor(NOTES);
    documentStore.resetAll();
    expect(documentStore.text).toBe(SAMPLE_DOCUMENT);
  });
});
