---
title: Welcome to md2
subtitle: A sample document to convert
author: md2
---

# Welcome to md2

md2 turns Markdown into a styled Word document. Edit this text, choose a theme in the settings, then press **Convert and download**.

## Text

Paragraphs support **bold**, _italic_, ~~strikethrough~~, `inline code` and [links](https://commonmark.org).

> Quotations keep their bar and indentation.

## Lists

- Bulleted lists
  - nest as deep as you need
- and keep their bullets per level

1. Numbered lists
2. count on their own

- [x] Task lists show what is done
- [ ] and what is left

## Tables

| Construct | Syntax     |
| :-------- | :--------- |
| Bold      | `**text**` |
| Footnote  | `[^1]`     |

## Code

```ts
export const greet = (name: string): string => `Hello, ${name}`;
```

## Callouts

:::callout{type=info title="Tip"}
Open the Syntax guide for callouts, page breaks, landscape sections and columns.
:::

Footnotes are numbered for you.[^1]

[^1]: Like this one.
