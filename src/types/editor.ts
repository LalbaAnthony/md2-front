import type { Component } from "vue";

export type FormattingCommandId = "bold" | "italic" | "inlineCode" | "link";

export type BlockCommandId =
  | "heading"
  | "bulletList"
  | "numberedList"
  | "codeBlock"
  | "table"
  | "callout"
  | "pageBreak"
  | "tableOfContents";

export type EditorCommandId = FormattingCommandId | BlockCommandId;

export interface EditorController {
  readonly replaceText: (text: string) => void;
  readonly runCommand: (command: EditorCommandId) => void;
  readonly focus: () => void;
  readonly setDark: (dark: boolean) => void;
  readonly destroy: () => void;
}

export interface EditorSetupOptions {
  readonly parent: HTMLElement;
  readonly initialText: string;
  readonly dark: boolean;
  readonly onTextChange: (text: string) => void;
  readonly onConvertShortcut: () => void;
}

export type DocumentActionId = "openFile" | "openUrl" | "syntax" | "reset";

export type ToolbarActionId = EditorCommandId | DocumentActionId;

export type ToolbarItemId = ToolbarActionId | "more";

export type ShortcutKey = "B" | "I" | "K" | "Enter" | "Z" | "F";

export interface ShortcutLabels {
  readonly visible: string;
  readonly aria: string;
}

export interface ToolbarAction {
  readonly id: ToolbarActionId;
  readonly label: string;
  readonly icon: Component;
  readonly iconOnly: boolean;
  readonly shortcutKey: ShortcutKey | null;
}

export interface MarkdownEditorProps {
  readonly dark: boolean;
}

export interface MarkdownEditorEmits {
  (event: "convert-shortcut"): void;
}

export interface EditorToolbarEmits {
  (event: "action", action: ToolbarActionId): void;
}
