import { Prec } from "@codemirror/state";
import type { Extension } from "@codemirror/state";
import { keymap, ViewPlugin } from "@codemirror/view";
import type { EditorView } from "@codemirror/view";
import type { EditorCommandId, ShortcutKey, ShortcutLabels } from "../types/editor";
import { commandTransaction } from "./commands";

const APPLE_PLATFORM_PATTERN = /Mac|iPhone|iPad|iPod/;

export const isApplePlatform = (): boolean => APPLE_PLATFORM_PATTERN.test(navigator.userAgent);

export const modifierLabel = (): string => (isApplePlatform() ? "Cmd" : "Ctrl");

export const shortcutLabels = (key: ShortcutKey): ShortcutLabels => ({
  visible: `${modifierLabel()}+${key}`,
  aria: `${isApplePlatform() ? "Meta" : "Control"}+${key}`,
});

export const isPlatformModifierPressed = (event: KeyboardEvent): boolean =>
  isApplePlatform() ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;

const runEditorCommand =
  (command: EditorCommandId) =>
  (view: EditorView): boolean => {
    view.dispatch(
      view.state.update(commandTransaction(view.state, command), { scrollIntoView: true }),
    );
    return true;
  };

export const EDITOR_SHORTCUTS = {
  bold: "Mod-b",
  italic: "Mod-i",
  link: "Mod-k",
} as const;

const CONVERT_KEY = "Enter";

export const isConvertShortcut = (event: KeyboardEvent): boolean =>
  event.key === CONVERT_KEY &&
  isPlatformModifierPressed(event) &&
  !event.altKey &&
  !event.shiftKey &&
  !event.isComposing;

const convertShortcut = (onConvertShortcut: () => void): Extension =>
  ViewPlugin.define((view) => {
    const onKeydown = (event: KeyboardEvent): void => {
      if (!isConvertShortcut(event)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      onConvertShortcut();
    };
    view.dom.addEventListener("keydown", onKeydown, { capture: true });
    return {
      destroy: () => {
        view.dom.removeEventListener("keydown", onKeydown, { capture: true });
      },
    };
  });

export const markdownShortcuts = (onConvertShortcut: () => void): Extension => [
  Prec.highest(
    keymap.of([
      { key: EDITOR_SHORTCUTS.bold, run: runEditorCommand("bold"), preventDefault: true },
      { key: EDITOR_SHORTCUTS.italic, run: runEditorCommand("italic"), preventDefault: true },
      { key: EDITOR_SHORTCUTS.link, run: runEditorCommand("link"), preventDefault: true },
    ]),
  ),
  convertShortcut(onConvertShortcut),
];
