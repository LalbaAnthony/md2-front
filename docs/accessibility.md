# Accessibility

WCAG 2.2 level AA is binding (specification, constraint C15 and section 8). Two layers check it: the automated axe run of the end to end suite on every pull request, and the manual audit below, run before each release.

## Automated checks

`tests/e2e/` runs `@axe-core/playwright` on the Chromium projects, desktop and mobile, with the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa`, in light and dark, on every route at rest and on the converter in each state listed in section 13.3 of the specification. Zero violation is tolerated. axe covers a part of WCAG only: it cannot judge focus order, announcements, reflow or the meaning of a label, hence the manual audit.

## Manual audit checklist

Run on the production build (`npm run build`, then `npm run preview`), in Firefox with NVDA on Windows and in Safari with VoiceOver on macOS, unless the line says otherwise.

| #   | Check                                                                                                                                                                                          | How                                                                                                                                                                                       |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Keyboard only, every flow: write, toolbar and its overflow menu, open a file, open a URL, syntax guide, settings, metadata chips, convert, copy the reference, reset, appearance, footer pages | no mouse; every control reachable with `Tab`, operable with `Enter` or `Space`, toolbar with arrows, `Home`, `End`; focus always visible                                                  |
| 2   | Leaving the editor                                                                                                                                                                             | `Tab` indents; `Escape` then `Tab` moves the focus to the next control                                                                                                                    |
| 3   | Dialogs                                                                                                                                                                                        | focus moves into the dialog, stays in it, `Escape` closes it, the focus returns to the opener                                                                                             |
| 4   | First visit flow, NVDA with Firefox and VoiceOver with Safari                                                                                                                                  | landmarks, one `h1`, heading order, editor name "Markdown document", every field announced with its label, sample converted and downloaded                                                |
| 5   | Error flow, NVDA with Firefox and VoiceOver with Safari                                                                                                                                        | convert with the API stopped, then with a rate limit: the failure is announced once by the alert region, the reference is read, the countdown reason is reachable from the Convert button |
| 6   | Status and alert announcements                                                                                                                                                                 | success with and without warnings, file opened, theme fallback, storage unavailable, size counter state changes (announced on state change only)                                          |
| 7   | Reflow at 320 px                                                                                                                                                                               | browser window 320 CSS px wide (or 1280 px at 400 % zoom): no horizontal scroll, no content lost                                                                                          |
| 8   | Text resize to 200 %                                                                                                                                                                           | browser text-only zoom 200 %: no clipped or overlapping text                                                                                                                              |
| 9   | Text spacing override                                                                                                                                                                          | line height 1.5, paragraph spacing 2, letter spacing 0.12, word spacing 0.16 (bookmarklet): no clipped text                                                                               |
| 10  | Focus never obscured by the sticky bar                                                                                                                                                         | below 1024 px wide, `Tab` through the settings: no focused control hidden behind the Convert bar                                                                                          |
| 11  | Contrast of every token pair and of the editor highlighting, both appearances                                                                                                                  | re-measure the pairs below after any token change                                                                                                                                         |
| 12  | Target size                                                                                                                                                                                    | below 1024 px wide every target is at least 44 by 44 CSS px, at least 24 by 24 above, links inside sentences excepted                                                                     |
| 13  | Reduced motion                                                                                                                                                                                 | with `prefers-reduced-motion: reduce`, no transition and no spinner animation                                                                                                             |

## Measured contrast

Ratios measured from the tokens of `src/styles/main.css` with the WCAG 2 formula, truncated to two decimals. Threshold 4.5:1 for text, 3:1 for field boundaries, the focus indicator and the edge of the brand mark. The brand mark is a logotype, exempt from 1.4.3 and 1.4.11; its pairs are listed so that a token change keeps it legible. In light mode `accent` reads 1.41:1 against `text`: links are told apart by their underline, never by colour alone (1.4.1).

| Pair                                         | Light | Dark  |
| -------------------------------------------- | ----- | ----- |
| `text` on `surface`                          | 14.88 | 14.87 |
| `text` on `surface-raised`                   | 16.26 | 13.45 |
| `text` on `surface-sunken`                   | 13.57 | 15.73 |
| `text-muted` on `surface`                    | 6.35  | 8.14  |
| `text-muted` on `surface-raised`             | 6.94  | 7.36  |
| `text-muted` on `surface-sunken` (disabled)  | 5.79  | 8.60  |
| `accent` on `surface` (links)                | 10.54 | 11.45 |
| `accent` on `surface-raised`                 | 11.52 | 10.36 |
| `accent-hover` on `surface` (hovered link)   | 13.39 | 13.61 |
| `accent-hover` on `surface-raised`           | 14.63 | 12.30 |
| `on-accent` on `accent` (primary button)     | 11.52 | 10.48 |
| `on-accent` on `accent-hover`                | 14.63 | 12.45 |
| `danger` on `surface-raised`                 | 6.53  | 8.27  |
| `danger` on `danger-surface`                 | 5.61  | 7.76  |
| `text` on `danger-surface` (failure message) | 13.96 | 12.63 |
| `text-muted` on `danger-surface` (reference) | 5.96  | 6.91  |
| `on-danger` on `danger` (destructive button) | 6.53  | 8.43  |
| `on-danger` on `danger-hover`                | 8.87  | 10.27 |
| `warning` on `surface`                       | 5.42  | 10.75 |
| `warning` on `surface-raised`                | 5.92  | 9.72  |
| `warning` on `warning-surface`               | 5.24  | 8.56  |
| `success` on `surface-raised`                | 6.52  | 9.26  |
| `success` on `success-surface`               | 5.69  | 8.05  |
| `border-strong` on `surface-raised` (fields) | 3.67  | 3.73  |
| `border-strong` on `surface`                 | 3.35  | 4.12  |
| `focus` on `surface`                         | 10.54 | 11.45 |
| `focus` on `surface-raised`                  | 11.52 | 10.36 |
| `focus` on `surface-sunken`                  | 9.62  | 12.11 |
| `text` on `accent-subtle` (drop overlay)     | 13.72 | 11.03 |
| `accent` on `accent-subtle`                  | 9.73  | 8.49  |
| `text-muted` on `accent-subtle`              | 5.85  | 6.03  |
| `surface-raised` on `text` (tooltip)         | 16.26 | 13.45 |
| `text` on `selection`                        | 12.06 | 7.75  |
| `text` on `warning-surface` (search match)   | 14.37 | 11.84 |
| `syntax-heading` on `surface-raised`         | 9.14  | 9.75  |
| `syntax-link` on `surface-raised`            | 6.96  | 7.92  |
| `syntax-code` on `surface-raised`            | 7.73  | 9.08  |
| `syntax-quote` on `surface-raised`           | 6.94  | 7.36  |
| `syntax-marker` on `surface-raised`          | 5.61  | 6.22  |
| `syntax-meta` on `surface-raised`            | 6.78  | 9.25  |
| `syntax-keyword` on `surface-raised`         | 6.52  | 9.26  |
| `syntax-string` on `surface-raised`          | 5.92  | 9.72  |
| `syntax-number` on `surface-raised`          | 7.32  | 8.27  |
| `brand-letter` on `brand-tile` (mark)        | 11.52 | 11.52 |
| `brand-digit` on `brand-tile` (mark)         | 7.26  | 7.26  |
| `brand-edge` on `surface-raised` (mark edge) | 11.52 | 3.30  |

## Runs

| Date | Version | Result |
| ---- | ------- | ------ |

No manual run is recorded yet. The first run is due before the first release (Lot 8).
