import { EditorSelection } from "@codemirror/state";
import type {
  ChangeSpec,
  EditorState,
  Line,
  SelectionRange,
  TransactionSpec,
} from "@codemirror/state";
import type { EditorCommandId } from "../types/editor";

const BOLD_MARKER = "**";
const ITALIC_MARKER = "_";
const CODE_MARKER = "`";
const HEADING_PREFIX = "## ";
const BULLET_PREFIX = "- ";
const NUMBERED_PREFIX_PATTERN = /^\d+\. /;
const LINK_PLACEHOLDER_URL = "https://";
const CODE_FENCE = "```";
const CALLOUT_OPENING = ':::callout{type=info title="Title"}';
const CALLOUT_CLOSING = ":::";
const PAGE_BREAK_DIRECTIVE = "::pagebreak";
const TABLE_OF_CONTENTS_DIRECTIVE = "::toc";
const TABLE_FIRST_HEADER = "Column 1";
const TABLE_LINES: readonly string[] = [
  `| ${TABLE_FIRST_HEADER} | Column 2 | Column 3 |`,
  "| -------- | -------- | -------- |",
  "| Cell     | Cell     | Cell     |",
  "| Cell     | Cell     | Cell     |",
];

const toggleInlineMarker =
  (marker: string) =>
  (state: EditorState): TransactionSpec =>
    state.changeByRange((range) => {
      const width = marker.length;
      if (range.empty) {
        return {
          changes: { from: range.from, insert: marker + marker },
          range: EditorSelection.cursor(range.from + width),
        };
      }
      const selected = state.sliceDoc(range.from, range.to);
      if (
        selected.length >= width * 2 &&
        selected.startsWith(marker) &&
        selected.endsWith(marker)
      ) {
        return {
          changes: { from: range.from, to: range.to, insert: selected.slice(width, -width) },
          range: EditorSelection.range(range.from, range.to - width * 2),
        };
      }
      const outsideBefore = state.sliceDoc(range.from - width, range.from);
      const outsideAfter = state.sliceDoc(range.to, range.to + width);
      if (range.from >= width && outsideBefore === marker && outsideAfter === marker) {
        return {
          changes: [
            { from: range.from - width, to: range.from },
            { from: range.to, to: range.to + width },
          ],
          range: EditorSelection.range(range.from - width, range.to - width),
        };
      }
      return {
        changes: [
          { from: range.from, insert: marker },
          { from: range.to, insert: marker },
        ],
        range: EditorSelection.range(range.from + width, range.to + width),
      };
    });

const insertLink = (state: EditorState): TransactionSpec =>
  state.changeByRange((range) => {
    const selected = state.sliceDoc(range.from, range.to);
    const opening = `[${selected}](`;
    const urlStart = range.from + opening.length;
    return {
      changes: { from: range.from, to: range.to, insert: `${opening}${LINK_PLACEHOLDER_URL})` },
      range: EditorSelection.range(urlStart, urlStart + LINK_PLACEHOLDER_URL.length),
    };
  });

const touchedLines = (state: EditorState): Line[] => {
  const lines = new Map<number, Line>();
  for (const range of state.selection.ranges) {
    const first = state.doc.lineAt(range.from);
    const lastPosition =
      !range.empty && state.doc.lineAt(range.to).from === range.to ? range.to - 1 : range.to;
    const last = state.doc.lineAt(Math.max(range.from, lastPosition));
    for (let number = first.number; number <= last.number; number += 1) {
      lines.set(number, state.doc.line(number));
    }
  }
  const all = Array.from(lines.values()).sort((left, right) => left.number - right.number);
  const nonBlank = all.filter((line) => line.text.trim().length > 0);
  return nonBlank.length > 0 ? nonBlank : all;
};

const withMappedSelection = (state: EditorState, changes: ChangeSpec[]): TransactionSpec => {
  const changeSet = state.changes(changes);
  return {
    changes: changeSet,
    selection: EditorSelection.create(
      state.selection.ranges.map((range: SelectionRange) =>
        EditorSelection.range(changeSet.mapPos(range.anchor, 1), changeSet.mapPos(range.head, 1)),
      ),
      state.selection.mainIndex,
    ),
  };
};

const toggleLinePrefix =
  (prefix: string) =>
  (state: EditorState): TransactionSpec => {
    const lines = touchedLines(state);
    const allPrefixed = lines.every((line) => line.text.startsWith(prefix));
    const changes: ChangeSpec[] = lines
      .filter((line) => allPrefixed || !line.text.startsWith(prefix))
      .map((line) =>
        allPrefixed
          ? { from: line.from, to: line.from + prefix.length }
          : { from: line.from, insert: prefix },
      );
    return withMappedSelection(state, changes);
  };

const toggleNumberedList = (state: EditorState): TransactionSpec => {
  const lines = touchedLines(state);
  const allNumbered = lines.every((line) => NUMBERED_PREFIX_PATTERN.test(line.text));
  const changes: ChangeSpec[] = lines.map((line, index) => {
    const existing = NUMBERED_PREFIX_PATTERN.exec(line.text)?.[0] ?? "";
    return {
      from: line.from,
      to: line.from + existing.length,
      insert: allNumbered ? "" : `${String(index + 1)}. `,
    };
  });
  return withMappedSelection(state, changes);
};

const blockSeparators = (
  state: EditorState,
  from: number,
  to: number,
): { readonly before: string; readonly after: string } => {
  const startLine = state.doc.lineAt(from);
  const endLine = state.doc.lineAt(to);
  const textBefore = state.sliceDoc(startLine.from, from);
  const textAfter = state.sliceDoc(to, endLine.to);
  const previousLineBlank =
    startLine.number === 1 || state.doc.line(startLine.number - 1).text.trim().length === 0;
  const nextLineBlank =
    endLine.number === state.doc.lines ||
    state.doc.line(endLine.number + 1).text.trim().length === 0;
  const before = textBefore.length > 0 ? "\n\n" : previousLineBlank ? "" : "\n";
  const after = textAfter.length > 0 ? "\n\n" : nextLineBlank ? "" : "\n";
  return { before, after };
};

const insertBlock = (
  state: EditorState,
  range: SelectionRange,
  block: string,
  cursorOffset: number,
  selectionLength: number,
): TransactionSpec => {
  const { before, after } = blockSeparators(state, range.from, range.to);
  const anchor = range.from + before.length + cursorOffset;
  return {
    changes: { from: range.from, to: range.to, insert: `${before}${block}${after}` },
    selection: EditorSelection.range(anchor, anchor + selectionLength),
  };
};

const wrapInBlock =
  (opening: string, closing: string) =>
  (state: EditorState): TransactionSpec => {
    const range = state.selection.main;
    const content = state.sliceDoc(range.from, range.to);
    const block = [opening, content, closing].join("\n");
    return insertBlock(state, range, block, opening.length + 1 + content.length, 0);
  };

const insertAtSelectionEnd =
  (block: string, cursorOffset: number, selectionLength: number) =>
  (state: EditorState): TransactionSpec =>
    insertBlock(
      state,
      EditorSelection.cursor(state.selection.main.to),
      block,
      cursorOffset,
      selectionLength,
    );

const TABLE_FIRST_HEADER_OFFSET = TABLE_LINES[0]?.indexOf(TABLE_FIRST_HEADER) ?? 0;

export const EDITOR_COMMANDS: Readonly<
  Record<EditorCommandId, (state: EditorState) => TransactionSpec>
> = {
  bold: toggleInlineMarker(BOLD_MARKER),
  italic: toggleInlineMarker(ITALIC_MARKER),
  inlineCode: toggleInlineMarker(CODE_MARKER),
  link: insertLink,
  heading: toggleLinePrefix(HEADING_PREFIX),
  bulletList: toggleLinePrefix(BULLET_PREFIX),
  numberedList: toggleNumberedList,
  codeBlock: wrapInBlock(CODE_FENCE, CODE_FENCE),
  callout: wrapInBlock(CALLOUT_OPENING, CALLOUT_CLOSING),
  table: insertAtSelectionEnd(
    TABLE_LINES.join("\n"),
    TABLE_FIRST_HEADER_OFFSET,
    TABLE_FIRST_HEADER.length,
  ),
  pageBreak: insertAtSelectionEnd(PAGE_BREAK_DIRECTIVE, PAGE_BREAK_DIRECTIVE.length, 0),
  tableOfContents: insertAtSelectionEnd(
    TABLE_OF_CONTENTS_DIRECTIVE,
    TABLE_OF_CONTENTS_DIRECTIVE.length,
    0,
  ),
};

export const commandTransaction = (state: EditorState, command: EditorCommandId): TransactionSpec =>
  EDITOR_COMMANDS[command](state);
