import { EditorState } from "@codemirror/state";
import { vi } from "vitest";
import { commandTransaction } from "../../src/editor/commands";
import { createMarkdownEditor } from "../../src/editor/setup";
import type { EditorCommandId, EditorController, EditorSetupOptions } from "../../src/types/editor";
import type { FakeEditor, FakeEditorRegistry } from "../types/component";

const createFakeEditor = (options: EditorSetupOptions): FakeEditor => {
  let state = EditorState.create({ doc: options.initialText });
  let dark = options.dark;
  let focusCount = 0;
  let destroyed = false;
  const commands: EditorCommandId[] = [];

  const setText = (text: string): void => {
    state = state.update({ changes: { from: 0, to: state.doc.length, insert: text } }).state;
    options.onTextChange(text);
  };

  const controller: EditorController = {
    replaceText: setText,
    runCommand: (command) => {
      commands.push(command);
      state = state.update(commandTransaction(state, command)).state;
      options.onTextChange(state.doc.toString());
      focusCount += 1;
    },
    focus: () => {
      focusCount += 1;
    },
    setDark: (next) => {
      dark = next;
    },
    destroy: () => {
      destroyed = true;
    },
  };

  return {
    controller,
    options,
    commands,
    text: () => state.doc.toString(),
    dark: () => dark,
    focusCount: () => focusCount,
    destroyed: () => destroyed,
    type: setText,
    pressConvertShortcut: () => {
      options.onConvertShortcut();
    },
  };
};

export const installFakeEditor = (): FakeEditorRegistry => {
  const editors: FakeEditor[] = [];
  vi.mocked(createMarkdownEditor).mockImplementation((options) => {
    const editor = createFakeEditor(options);
    editors.push(editor);
    return editor.controller;
  });
  return {
    editors,
    current: () => {
      const editor = editors.at(-1);
      if (editor === undefined) {
        throw new Error("No editor has been created.");
      }
      return editor;
    },
  };
};
