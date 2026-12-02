import { EditorSelection, EditorState } from "@codemirror/state";
import { EditorView, runScopeHandlers } from "@codemirror/view";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  EDITOR_SHORTCUTS,
  isApplePlatform,
  isPlatformModifierPressed,
  markdownShortcuts,
  modifierLabel,
  shortcutLabels,
} from "../../../src/editor/keymap";

const MAC_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15";
const IPHONE_USER_AGENT =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";
const WINDOWS_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";
const LINUX_USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64; rv:127.0) Gecko/20100101 Firefox/127.0";

const useUserAgent = (userAgent: string): void => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);
};

const modifierEvent = (modifiers: { readonly ctrlKey: boolean; readonly metaKey: boolean }) =>
  new KeyboardEvent("keydown", { key: "Enter", ...modifiers });

const views: EditorView[] = [];

const editorWith = (doc: string, from: number, to: number, onConvert: () => void): EditorView => {
  const view = new EditorView({
    state: EditorState.create({
      doc,
      selection: EditorSelection.single(from, to),
      extensions: markdownShortcuts(onConvert),
    }),
    parent: document.body,
  });
  views.push(view);
  return view;
};

const convertKeydown = (modifiers: KeyboardEventInit): KeyboardEvent =>
  new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, ...modifiers });

const press = (view: EditorView, key: string): boolean =>
  runScopeHandlers(
    view,
    new KeyboardEvent("keydown", { key, ctrlKey: true, cancelable: true }),
    "editor",
  );

afterEach(() => {
  for (const view of views.splice(0)) {
    view.destroy();
  }
});

describe("platform helpers", () => {
  it.each([MAC_USER_AGENT, IPHONE_USER_AGENT, "Mozilla/5.0 (iPad; CPU OS 17_5)"])(
    "detects an Apple platform in %s",
    (userAgent) => {
      useUserAgent(userAgent);
      expect(isApplePlatform()).toBe(true);
      expect(modifierLabel()).toBe("Cmd");
    },
  );

  it.each([WINDOWS_USER_AGENT, LINUX_USER_AGENT])("detects another platform in %s", (userAgent) => {
    useUserAgent(userAgent);
    expect(isApplePlatform()).toBe(false);
    expect(modifierLabel()).toBe("Ctrl");
  });

  it("labels a shortcut with Cmd and Meta on Apple platforms", () => {
    useUserAgent(MAC_USER_AGENT);
    expect(shortcutLabels("B")).toStrictEqual({ visible: "Cmd+B", aria: "Meta+B" });
  });

  it("labels a shortcut with Ctrl and Control elsewhere", () => {
    useUserAgent(WINDOWS_USER_AGENT);
    expect(shortcutLabels("Enter")).toStrictEqual({ visible: "Ctrl+Enter", aria: "Control+Enter" });
  });

  it("accepts only Meta as the modifier on Apple platforms", () => {
    useUserAgent(MAC_USER_AGENT);
    expect(isPlatformModifierPressed(modifierEvent({ ctrlKey: false, metaKey: true }))).toBe(true);
    expect(isPlatformModifierPressed(modifierEvent({ ctrlKey: true, metaKey: false }))).toBe(false);
    expect(isPlatformModifierPressed(modifierEvent({ ctrlKey: true, metaKey: true }))).toBe(false);
    expect(isPlatformModifierPressed(modifierEvent({ ctrlKey: false, metaKey: false }))).toBe(
      false,
    );
  });

  it("accepts only Ctrl as the modifier elsewhere", () => {
    useUserAgent(LINUX_USER_AGENT);
    expect(isPlatformModifierPressed(modifierEvent({ ctrlKey: true, metaKey: false }))).toBe(true);
    expect(isPlatformModifierPressed(modifierEvent({ ctrlKey: false, metaKey: true }))).toBe(false);
    expect(isPlatformModifierPressed(modifierEvent({ ctrlKey: true, metaKey: true }))).toBe(false);
    expect(isPlatformModifierPressed(modifierEvent({ ctrlKey: false, metaKey: false }))).toBe(
      false,
    );
  });
});

describe("markdownShortcuts", () => {
  it("binds the shortcuts of section 7.5", () => {
    expect(EDITOR_SHORTCUTS).toStrictEqual({
      bold: "Mod-b",
      italic: "Mod-i",
      link: "Mod-k",
    });
  });

  it("makes the selection bold with Mod-b", () => {
    const view = editorWith("make this bold", 5, 9, vi.fn());
    expect(press(view, "b")).toBe(true);
    expect(view.state.doc.toString()).toBe("make **this** bold");
  });

  it("makes the selection italic with Mod-i", () => {
    const view = editorWith("make this italic", 5, 9, vi.fn());
    expect(press(view, "i")).toBe(true);
    expect(view.state.doc.toString()).toBe("make _this_ italic");
  });

  it("turns the selection into a link with Mod-k", () => {
    const view = editorWith("see docs", 4, 8, vi.fn());
    expect(press(view, "k")).toBe(true);
    expect(view.state.doc.toString()).toBe("see [docs](https://)");
    expect(view.state.sliceDoc(view.state.selection.main.from, view.state.selection.main.to)).toBe(
      "https://",
    );
  });

  it("asks for a conversion with Mod-Enter without changing the text", () => {
    useUserAgent(LINUX_USER_AGENT);
    const onConvert = vi.fn<() => void>();
    const view = editorWith("# Title", 0, 0, onConvert);
    const event = convertKeydown({ ctrlKey: true });
    view.contentDOM.dispatchEvent(event);
    expect(onConvert).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
    expect(view.state.doc.toString()).toBe("# Title");
  });

  it("stops Mod-Enter before the editor's own key handling, which Android Chrome delays", () => {
    useUserAgent(LINUX_USER_AGENT);
    const view = editorWith("# Title", 0, 0, vi.fn());
    const reachedContent = vi.fn<() => void>();
    view.contentDOM.addEventListener("keydown", reachedContent);
    view.contentDOM.dispatchEvent(convertKeydown({ ctrlKey: true }));
    expect(reachedContent).not.toHaveBeenCalled();
  });

  it.each([
    { label: "Shift", modifiers: { ctrlKey: true, shiftKey: true } },
    { label: "Alt", modifiers: { ctrlKey: true, altKey: true } },
    { label: "no modifier", modifiers: {} },
  ])("ignores Enter with $label", ({ modifiers }) => {
    useUserAgent(LINUX_USER_AGENT);
    const onConvert = vi.fn<() => void>();
    const view = editorWith("# Title", 0, 0, onConvert);
    view.contentDOM.dispatchEvent(convertKeydown(modifiers));
    expect(onConvert).not.toHaveBeenCalled();
  });

  it("ignores Mod-Enter while an input method composes text", () => {
    useUserAgent(LINUX_USER_AGENT);
    const onConvert = vi.fn<() => void>();
    const view = editorWith("# Title", 0, 0, onConvert);
    view.contentDOM.dispatchEvent(convertKeydown({ ctrlKey: true, isComposing: true }));
    expect(onConvert).not.toHaveBeenCalled();
  });

  it("stops listening once the editor is destroyed", () => {
    useUserAgent(LINUX_USER_AGENT);
    const onConvert = vi.fn<() => void>();
    const view = new EditorView({
      state: EditorState.create({ doc: "# Title", extensions: markdownShortcuts(onConvert) }),
      parent: document.body,
    });
    const editorElement = view.dom;
    view.destroy();
    editorElement.dispatchEvent(convertKeydown({ ctrlKey: true }));
    expect(onConvert).not.toHaveBeenCalled();
  });

  it("leaves other keys to the rest of the editor", () => {
    const onConvert = vi.fn<() => void>();
    const view = editorWith("# Title", 0, 0, onConvert);
    expect(press(view, "q")).toBe(false);
    expect(onConvert).not.toHaveBeenCalled();
  });
});
