import type {
  EditorCommandId,
  EditorController,
  EditorSetupOptions,
  ToolbarActionId,
} from "../../src/types/editor";

export interface FakeEditor {
  readonly controller: EditorController;
  readonly options: EditorSetupOptions;
  readonly commands: readonly EditorCommandId[];
  readonly text: () => string;
  readonly dark: () => boolean;
  readonly focusCount: () => number;
  readonly destroyed: () => boolean;
  readonly type: (text: string) => void;
  readonly pressConvertShortcut: () => void;
}

export interface FakeEditorRegistry {
  readonly editors: readonly FakeEditor[];
  readonly current: () => FakeEditor;
}

export interface PopoverEmulation {
  readonly isOpen: () => boolean;
}

export interface ToolbarButtonCase {
  readonly name: string;
  readonly action: ToolbarActionId;
}
