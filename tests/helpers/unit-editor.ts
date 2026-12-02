import { EditorSelection, EditorState } from "@codemirror/state";
import type { SelectionRange } from "@codemirror/state";
import { commandTransaction } from "../../src/editor/commands";
import type { EditorCommandId } from "../../src/types/editor";

const SELECTION_START = "«";
const SELECTION_END = "»";

export const stateFromMarkup = (markup: string): EditorState => {
  let doc = "";
  let start: number | null = null;
  const ranges: SelectionRange[] = [];
  for (const character of markup) {
    if (character === SELECTION_START) {
      start = doc.length;
    } else if (character === SELECTION_END) {
      if (start === null) {
        throw new Error(`Selection end without a start in: ${markup}`);
      }
      ranges.push(EditorSelection.range(start, doc.length));
      start = null;
    } else {
      doc += character;
    }
  }
  if (ranges.length === 0) {
    throw new Error(`No selection marker in: ${markup}`);
  }
  return EditorState.create({
    doc,
    selection: EditorSelection.create(ranges),
    extensions: EditorState.allowMultipleSelections.of(true),
  });
};

export const markupFromState = (state: EditorState): string => {
  const doc = state.doc.toString();
  let markup = "";
  let position = 0;
  for (const range of state.selection.ranges) {
    markup += `${doc.slice(position, range.from)}${SELECTION_START}${doc.slice(range.from, range.to)}${SELECTION_END}`;
    position = range.to;
  }
  return markup + doc.slice(position);
};

export const runEditorCommand = (markup: string, command: EditorCommandId): string => {
  const state = stateFromMarkup(markup);
  return markupFromState(state.update(commandTransaction(state, command)).state);
};
