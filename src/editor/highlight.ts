import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import type { Extension } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";

const markdownHighlightStyle = HighlightStyle.define([
  { tag: tags.heading, color: "var(--color-syntax-heading)", fontWeight: "700" },
  { tag: tags.strong, fontWeight: "700" },
  { tag: tags.emphasis, fontStyle: "italic" },
  { tag: tags.strikethrough, textDecoration: "line-through" },
  { tag: [tags.link, tags.url], color: "var(--color-syntax-link)", textDecoration: "underline" },
  { tag: tags.monospace, color: "var(--color-syntax-code)" },
  { tag: tags.quote, color: "var(--color-syntax-quote)", fontStyle: "italic" },
  { tag: [tags.processingInstruction, tags.contentSeparator], color: "var(--color-syntax-marker)" },
  { tag: tags.list, color: "var(--color-syntax-marker)" },
  { tag: tags.meta, color: "var(--color-syntax-meta)" },
  { tag: [tags.comment, tags.blockComment], color: "var(--color-syntax-meta)" },
  { tag: [tags.keyword, tags.operator], color: "var(--color-syntax-keyword)" },
  { tag: [tags.string, tags.special(tags.string)], color: "var(--color-syntax-string)" },
  { tag: [tags.number, tags.bool, tags.atom], color: "var(--color-syntax-number)" },
  { tag: tags.invalid, color: "var(--color-danger)" },
]);

const editorChrome = EditorView.theme({
  "&": {
    flex: "1 1 auto",
    minHeight: "0",
    color: "var(--color-text)",
    backgroundColor: "var(--color-surface-raised)",
    fontSize: "var(--text-base)",
  },
  "&.cm-focused": {
    outline: "none",
  },
  ".cm-scroller": {
    fontFamily: "var(--font-mono)",
    lineHeight: "1.6",
  },
  ".cm-content": {
    caretColor: "var(--color-text)",
    outline: "none",
    padding: "calc(var(--spacing) * 3) 0",
  },
  ".cm-line": {
    padding: "0 calc(var(--spacing) * 3)",
  },
  ".cm-cursor, .cm-dropCursor": {
    borderLeftColor: "var(--color-text)",
  },
  "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, ::selection":
    {
      backgroundColor: "var(--color-selection)",
    },
  ".cm-gutters": {
    backgroundColor: "var(--color-surface-sunken)",
    color: "var(--color-text-muted)",
    borderRight: "1px solid var(--color-border)",
  },
  ".cm-activeLineGutter": {
    backgroundColor: "var(--color-surface-sunken)",
    color: "var(--color-text)",
  },
  ".cm-placeholder": {
    color: "var(--color-text-muted)",
  },
  ".cm-matchingBracket, &.cm-focused .cm-matchingBracket": {
    backgroundColor: "var(--color-selection)",
    outline: "1px solid var(--color-border-strong)",
  },
  ".cm-searchMatch": {
    backgroundColor: "var(--color-warning-surface)",
    outline: "1px solid var(--color-warning)",
  },
  ".cm-panels": {
    backgroundColor: "var(--color-surface-sunken)",
    color: "var(--color-text)",
  },
  ".cm-panels.cm-panels-top": {
    borderBottom: "1px solid var(--color-border)",
  },
  ".cm-panel input, .cm-panel button": {
    fontSize: "var(--text-sm)",
  },
  ".cm-textfield": {
    border: "1px solid var(--color-border-strong)",
    backgroundColor: "var(--color-surface-raised)",
    color: "var(--color-text)",
  },
  ".cm-button": {
    backgroundImage: "none",
    backgroundColor: "var(--color-surface-raised)",
    border: "1px solid var(--color-border-strong)",
    color: "var(--color-text)",
  },
});

export const markdownHighlighting = (): Extension => [
  syntaxHighlighting(markdownHighlightStyle),
  editorChrome,
];
