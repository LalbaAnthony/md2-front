import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { bracketMatching } from "@codemirror/language";
import { searchKeymap } from "@codemirror/search";
import { Compartment, EditorState } from "@codemirror/state";
import type { Extension } from "@codemirror/state";
import { drawSelection, EditorView, keymap, lineNumbers, placeholder } from "@codemirror/view";
import { LINE_NUMBERS_QUERY } from "../constants";
import type { EditorCommandId, EditorController, EditorSetupOptions } from "../types/editor";
import { readCspNonce } from "../validation/csp-nonce";
import { commandTransaction } from "./commands";
import { markdownHighlighting } from "./highlight";
import { markdownShortcuts } from "./keymap";

const PLACEHOLDER_TEXT = "Write or paste Markdown here.";
const FILES_DRAG_TYPE = "Files";
const CONTENT_ATTRIBUTES = {
  "aria-label": "Markdown document",
  spellcheck: "true",
  autocapitalize: "off",
  autocorrect: "off",
  tabindex: "0",
} as const;

const lineNumbersFor = (visible: boolean): Extension => (visible ? lineNumbers() : []);

const cspNonceFor = (nonce: string | null): Extension =>
  nonce === null ? [] : EditorView.cspNonce.of(nonce);

const leaveFileDropsToTheDropZone = EditorView.domEventHandlers({
  drop: (event) => event.dataTransfer?.types.includes(FILES_DRAG_TYPE) ?? false,
});

export const createMarkdownEditor = (options: EditorSetupOptions): EditorController => {
  const lineNumbersCompartment = new Compartment();
  const appearanceCompartment = new Compartment();
  const lineNumbersMedia = window.matchMedia(LINE_NUMBERS_QUERY);

  const state = EditorState.create({
    doc: options.initialText,
    extensions: [
      cspNonceFor(readCspNonce(options.parent.ownerDocument)),
      markdownShortcuts(options.onConvertShortcut),
      leaveFileDropsToTheDropZone,
      history(),
      drawSelection(),
      bracketMatching(),
      EditorView.lineWrapping,
      markdown({ base: markdownLanguage }),
      markdownHighlighting(),
      placeholder(PLACEHOLDER_TEXT),
      EditorView.contentAttributes.of(CONTENT_ATTRIBUTES),
      lineNumbersCompartment.of(lineNumbersFor(lineNumbersMedia.matches)),
      appearanceCompartment.of(EditorView.darkTheme.of(options.dark)),
      keymap.of([...searchKeymap, ...historyKeymap, ...defaultKeymap, indentWithTab]),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          options.onTextChange(update.state.doc.toString());
        }
      }),
    ],
  });

  const view = new EditorView({ state, parent: options.parent });

  const onLineNumbersMediaChange = (event: MediaQueryListEvent): void => {
    view.dispatch({ effects: lineNumbersCompartment.reconfigure(lineNumbersFor(event.matches)) });
  };
  lineNumbersMedia.addEventListener("change", onLineNumbersMediaChange);

  return {
    replaceText: (text: string) => {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: text },
        selection: { anchor: 0 },
        scrollIntoView: true,
      });
    },
    runCommand: (command: EditorCommandId) => {
      view.dispatch(
        view.state.update(commandTransaction(view.state, command), { scrollIntoView: true }),
      );
      view.focus();
    },
    focus: () => {
      view.focus();
    },
    setDark: (dark: boolean) => {
      view.dispatch({ effects: appearanceCompartment.reconfigure(EditorView.darkTheme.of(dark)) });
    },
    destroy: () => {
      lineNumbersMedia.removeEventListener("change", onLineNumbersMediaChange);
      view.destroy();
    },
  };
};
