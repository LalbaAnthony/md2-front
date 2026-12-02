import type { KeyboardGuideEntry, SyntaxGuideEntry } from "../types/ui";

const BACKTICK = "`";
const FENCE = BACKTICK.repeat(3);

export const SYNTAX_GUIDE_ENTRIES: readonly SyntaxGuideEntry[] = [
  {
    title: "Front matter",
    sentence: "Document metadata at the very top, overridden by the metadata settings.",
    snippet: ["---", "title: Report", "author: Ada Lovelace", "date: 2 December 2026", "---"].join(
      "\n",
    ),
  },
  {
    title: "Headings",
    sentence: "Six levels; the theme decides numbering and spacing.",
    snippet: ["# Title", "## Section"].join("\n"),
  },
  {
    title: "Emphasis",
    sentence: "Bold, italic, strikethrough, inline code.",
    snippet: `**bold** _italic_ ~~struck~~ ${BACKTICK}code${BACKTICK}`,
  },
  {
    title: "Lists",
    sentence: "Indent by two spaces to nest.",
    snippet: ["- item", "  - nested", "1. first"].join("\n"),
  },
  {
    title: "Task lists",
    sentence: "Checked and unchecked items.",
    snippet: ["- [x] done", "- [ ] to do"].join("\n"),
  },
  {
    title: "Links",
    sentence: "External links, and internal links to a heading.",
    snippet: ["[CommonMark](https://commonmark.org)", "[See Lists](#lists)"].join("\n"),
  },
  {
    title: "Footnotes",
    sentence: "Numbered in order of first reference.",
    snippet: ["A claim.[^1]", "", "[^1]: The source."].join("\n"),
  },
  {
    title: "Quotations",
    sentence: "Nest with a second >.",
    snippet: ["> Quoted", "> > Nested"].join("\n"),
  },
  {
    title: "Tables",
    sentence: "Colons set the column alignment.",
    snippet: [
      "| Construct | Syntax     |",
      "| :-------- | :--------- |",
      `| Bold      | ${BACKTICK}**text**${BACKTICK} |`,
    ].join("\n"),
  },
  {
    title: "Code blocks",
    sentence: "Name the language for syntax highlighting.",
    snippet: [`${FENCE}ts`, "const answer = 42;", FENCE].join("\n"),
  },
  {
    title: "Callouts",
    sentence: "Types: info, warning, danger, success, note. The title is optional.",
    snippet: [':::callout{type=warning title="Careful"}', "Text.", ":::"].join("\n"),
  },
  {
    title: "Page break",
    sentence: "Starts a new page.",
    snippet: "::pagebreak",
  },
  {
    title: "Table of contents",
    sentence: "Inserted here; Word fills it in when it opens the document.",
    snippet: "::toc",
  },
  {
    title: "Landscape section",
    sentence: "A section in landscape orientation.",
    snippet: [":::landscape", "Wide content.", ":::"].join("\n"),
  },
  {
    title: "Columns",
    sentence: "A section in several columns.",
    snippet: [":::columns{count=2}", "Text.", ":::"].join("\n"),
  },
  {
    title: "Mathematics",
    sentence: "Inline and block LaTeX. Word documents show the LaTeX source.",
    snippet: ["$E = mc^2$", "", "$$", "\\int_0^1 x\\,dx", "$$"].join("\n"),
  },
  {
    title: "Not supported here",
    sentence: "Raw HTML is rejected. Images are not fetched by this service.",
    snippet: null,
  },
];

export const keyboardGuideEntries = (modifierLabel: string): readonly KeyboardGuideEntry[] => [
  { keys: `${modifierLabel}+Enter`, description: "Convert and download." },
  { keys: `${modifierLabel}+B`, description: "Bold." },
  { keys: `${modifierLabel}+I`, description: "Italic." },
  { keys: `${modifierLabel}+K`, description: "Link." },
  { keys: `${modifierLabel}+Z`, description: "Undo." },
  { keys: `${modifierLabel}+F`, description: "Search in the document." },
  { keys: "Escape, then Tab", description: "Leave the editor." },
];
