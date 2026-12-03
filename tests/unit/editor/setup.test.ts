import { undo } from "@codemirror/commands";
import { EditorView, runScopeHandlers } from "@codemirror/view";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LINE_NUMBERS_QUERY } from "../../../src/constants";
import { markdownHighlighting } from "../../../src/editor/highlight";
import { createMarkdownEditor } from "../../../src/editor/setup";
import { dragEvent, fileDataTransfer } from "../../helpers/component-dom";
import { appendCspNonceMeta, stubMatchMedia } from "../../helpers/unit-dom";

const FILE_READ_SETTLE_MS = 50;

const parents: HTMLElement[] = [];

const createEditor = (
  initialText: string,
  options: { readonly dark?: boolean; readonly wide?: boolean } = {},
) => {
  const mediaList = stubMatchMedia(options.wide === false ? [] : [LINE_NUMBERS_QUERY]);
  const parent = document.createElement("div");
  document.body.append(parent);
  parents.push(parent);
  const onTextChange = vi.fn<(text: string) => void>();
  const onConvertShortcut = vi.fn<() => void>();
  const controller = createMarkdownEditor({
    parent,
    initialText,
    dark: options.dark ?? false,
    onTextChange,
    onConvertShortcut,
  });
  const editorElement = parent.querySelector(".cm-editor");
  const view = editorElement instanceof HTMLElement ? EditorView.findFromDOM(editorElement) : null;
  if (view === null) {
    throw new Error("The editor view was not mounted.");
  }
  return {
    controller,
    view,
    parent,
    onTextChange,
    onConvertShortcut,
    lineNumbersMedia: mediaList(LINE_NUMBERS_QUERY),
  };
};

const lineNumbersShown = (parent: HTMLElement): boolean =>
  parent.querySelector(".cm-lineNumbers") !== null;

afterEach(() => {
  for (const parent of parents.splice(0)) {
    parent.remove();
  }
});

describe("createMarkdownEditor", () => {
  it("shows the initial text", () => {
    const { view, controller } = createEditor("# Title\n\nBody.");
    expect(view.state.doc.toString()).toBe("# Title\n\nBody.");
    controller.destroy();
  });

  it("labels the content and configures spelling", () => {
    const { parent, controller } = createEditor("text");
    const content = parent.querySelector(".cm-content");
    expect(content?.getAttribute("aria-label")).toBe("Markdown document");
    expect(content?.getAttribute("spellcheck")).toBe("true");
    expect(content?.getAttribute("autocapitalize")).toBe("off");
    expect(content?.getAttribute("autocorrect")).toBe("off");
    controller.destroy();
  });

  it("shows the placeholder in an empty editor", () => {
    const { parent, controller } = createEditor("");
    expect(parent.querySelector(".cm-placeholder")?.textContent).toBe(
      "Write or paste Markdown here.",
    );
    controller.destroy();
  });

  it("reports every change of the text", () => {
    const { view, onTextChange, controller } = createEditor("abc");
    view.dispatch({ changes: { from: 3, insert: "d" } });
    expect(onTextChange.mock.calls).toStrictEqual([["abcd"]]);
    controller.destroy();
  });

  it("reports nothing when only the selection moves", () => {
    const { view, onTextChange, controller } = createEditor("abc");
    view.dispatch({ selection: { anchor: 2 } });
    expect(onTextChange).not.toHaveBeenCalled();
    controller.destroy();
  });

  it("replaces the whole text in one undoable transaction", () => {
    const { view, controller, onTextChange } = createEditor("# Old");
    controller.replaceText("# New\n\nText.");
    expect(view.state.doc.toString()).toBe("# New\n\nText.");
    expect(view.state.selection.main.head).toBe(0);
    expect(onTextChange).toHaveBeenLastCalledWith("# New\n\nText.");
    expect(undo(view)).toBe(true);
    expect(view.state.doc.toString()).toBe("# Old");
    controller.destroy();
  });

  it("runs a toolbar command on the selection and focuses the editor", () => {
    const { view, controller } = createEditor("word");
    const focusSpy = vi.spyOn(view, "focus").mockReturnValue(undefined);
    view.dispatch({ selection: { anchor: 0, head: 4 } });
    controller.runCommand("bold");
    expect(view.state.doc.toString()).toBe("**word**");
    expect(focusSpy).toHaveBeenCalledTimes(1);
    expect(undo(view)).toBe(true);
    expect(view.state.doc.toString()).toBe("word");
    controller.destroy();
  });

  it("focuses the editor on demand", () => {
    const { view, controller } = createEditor("word");
    controller.focus();
    expect(view.hasFocus).toBe(true);
    controller.destroy();
  });

  it("switches between light and dark", () => {
    const { view, controller } = createEditor("word");
    expect(view.state.facet(EditorView.darkTheme)).toBe(false);
    controller.setDark(true);
    expect(view.state.facet(EditorView.darkTheme)).toBe(true);
    controller.setDark(false);
    expect(view.state.facet(EditorView.darkTheme)).toBe(false);
    controller.destroy();
  });

  it("gives its style element the nonce nginx put in the page", () => {
    const meta = appendCspNonceMeta("4f2a9c1be07d43e58a6b0c9d1e2f3a4b");
    const { view, controller } = createEditor("word");
    expect(view.state.facet(EditorView.cspNonce)).toBe("4f2a9c1be07d43e58a6b0c9d1e2f3a4b");
    controller.destroy();
    meta.remove();
  });

  it("sets no nonce when the page carries none", () => {
    const { view, controller } = createEditor("word");
    expect(view.state.facet(EditorView.cspNonce)).toBe("");
    controller.destroy();
  });

  it("starts dark when asked", () => {
    const { view, controller } = createEditor("word", { dark: true });
    expect(view.state.facet(EditorView.darkTheme)).toBe(true);
    controller.destroy();
  });

  it("shows line numbers on wide screens", () => {
    const { parent, controller } = createEditor("one\ntwo");
    expect(lineNumbersShown(parent)).toBe(true);
    controller.destroy();
  });

  it("hides line numbers on narrow screens", () => {
    const { parent, controller } = createEditor("one\ntwo", { wide: false });
    expect(lineNumbersShown(parent)).toBe(false);
    controller.destroy();
  });

  it("follows the line numbers media query live", () => {
    const { parent, controller, lineNumbersMedia } = createEditor("one\ntwo");
    lineNumbersMedia.change(false);
    expect(lineNumbersShown(parent)).toBe(false);
    lineNumbersMedia.change(true);
    expect(lineNumbersShown(parent)).toBe(true);
    controller.destroy();
  });

  it("binds the Markdown shortcuts and Mod-Enter", () => {
    const { view, controller, onConvertShortcut } = createEditor("word");
    view.dispatch({ selection: { anchor: 0, head: 4 } });
    runScopeHandlers(view, new KeyboardEvent("keydown", { key: "i", ctrlKey: true }), "editor");
    expect(view.state.doc.toString()).toBe("_word_");
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (X11; Linux x86_64)");
    view.contentDOM.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(onConvertShortcut).toHaveBeenCalledTimes(1);
    controller.destroy();
  });

  it("makes the content element focusable for the scrollable region", () => {
    const { view, controller } = createEditor("word");
    expect(view.contentDOM.getAttribute("tabindex")).toBe("0");
    controller.destroy();
  });

  it("leaves a file drop to the drop zone instead of inserting the files", async () => {
    const { view, controller, parent } = createEditor("kept");
    const transfer = fileDataTransfer([
      new File(["dropped"], "notes.md", { type: "text/markdown" }),
    ]);
    const reachedParent = vi.fn<(event: Event) => void>();
    parent.addEventListener("drop", reachedParent);
    const drop = dragEvent("drop", transfer);
    view.contentDOM.dispatchEvent(drop);
    await new Promise((resolve) => {
      window.setTimeout(resolve, FILE_READ_SETTLE_MS);
    });
    expect(drop.defaultPrevented).toBe(true);
    expect(reachedParent).toHaveBeenCalledTimes(1);
    expect(view.state.doc.toString()).toBe("kept");
    controller.destroy();
  });

  it("highlights Markdown headings", () => {
    const { parent, controller } = createEditor("# Title");
    const line = parent.querySelector(".cm-line");
    expect(line?.querySelector("span[class]")).not.toBeNull();
    controller.destroy();
  });

  it("removes the view and stops following the media query when destroyed", () => {
    const { parent, controller, lineNumbersMedia } = createEditor("word");
    const removeSpy = vi.spyOn(lineNumbersMedia, "removeEventListener");
    controller.destroy();
    expect(parent.querySelector(".cm-editor")).toBeNull();
    expect(removeSpy.mock.calls.map(([type]) => type)).toStrictEqual(["change"]);
  });
});

describe("markdownHighlighting", () => {
  it("combines the highlight style and the editor theme", () => {
    expect(markdownHighlighting()).toHaveLength(2);
  });
});
