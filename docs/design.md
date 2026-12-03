# Design system

Code tokens: `src/styles/main.css`, light values in `@theme`, dark values under `.dark`. Every token below exists there under the same name; a change to one is made in both, in the same change. Section 10 of the specification fixes the token names, the system font stacks and the rules; this document holds the direction and the values.

## Subject

A single-screen tool where someone writes or pastes Markdown, picks a theme and a format, and downloads a styled Word document, at a desk, often in a hurry between two documents.

## Source of identity

The proof sheet. The editor is the manuscript and leads the page: it takes the full height on desktop and the first screen on mobile. The settings column reads like a print job ticket, a plain list of fields with the Convert action pinned at its foot. The accent is the navy of the brand mark, the danger colour the proofreader's red pencil; neutrals are cool paper greys tinted toward the accent hue. Nothing is decorated: borders and surface levels separate the zones, colour marks only actions, links, focus and states.

## Palette

| Token                                            | Light                          | Dark                       | Role                                                |
| ------------------------------------------------ | ------------------------------ | -------------------------- | --------------------------------------------------- |
| `--color-surface`                                | `#f3f5f7`                      | `#11161c`                  | page background                                     |
| `--color-surface-raised`                         | `#ffffff`                      | `#182029`                  | editor, settings column, fields, dialogs, menus     |
| `--color-surface-sunken`                         | `#e7ebef`                      | `#0b0f14`                  | chips, hover fill, disabled controls, editor gutter |
| `--color-text`                                   | `#18212b`                      | `#e4e9ee`                  | body text, values                                   |
| `--color-text-muted`                             | `#4f5b67`                      | `#a3afbb`                  | hints, descriptions, size counter, disabled labels  |
| `--color-border`                                 | `#c9d1d9`                      | `#2f3a46`                  | dividers between zones, chip and toolbar outlines   |
| `--color-border-strong`                          | `#7a8794`                      | `#6b7a89`                  | field and secondary button boundaries (3:1)         |
| `--color-accent`                                 | `#1f3b57`                      | `#9fd3ff`                  | primary action fill, links, checked radios          |
| `--color-accent-hover`                           | `#152a3f`                      | `#c2e3ff`                  | hover of the accent fill and of links               |
| `--color-accent-subtle`                          | `#e3edf7`                      | `#1c3045`                  | drop overlay                                        |
| `--color-on-accent`                              | `#ffffff`                      | `#0e1f33`                  | text on the accent fill                             |
| `--color-focus`                                  | `#1f3b57`                      | `#9fd3ff`                  | focus outline                                       |
| `--color-danger`                                 | `#b3261e`                      | `#f2a49c`                  | destructive fill, failure border, invalid field     |
| `--color-danger-hover`                           | `#8f1e18`                      | `#f6bdb6`                  | hover of the destructive fill                       |
| `--color-on-danger`                              | `#ffffff`                      | `#3a0f0b`                  | text on the destructive fill                        |
| `--color-danger-surface`                         | `#fbeae8`                      | `#3a1c1a`                  | failure box                                         |
| `--color-warning`                                | `#8a5a00`                      | `#e8c27a`                  | size counter warning, conversion warnings           |
| `--color-warning-surface`                        | `#fbf0d9`                      | `#33280f`                  | editor search matches                               |
| `--color-success`                                | `#1e6b3a`                      | `#8fd1a6`                  | success icon                                        |
| `--color-success-surface`                        | `#e5f3e9`                      | `#13301e`                  | reserved for a success block                        |
| `--color-selection`                              | `#cfe0f1`                      | `#284868`                  | editor selection, matching bracket                  |
| `--color-brand-tile`                             | `#1f3b57`                      | `#1f3b57`                  | tile of the brand mark                              |
| `--color-brand-letter`                           | `#ffffff`                      | `#ffffff`                  | letter M of the brand mark                          |
| `--color-brand-digit`                            | `#9fd3ff`                      | `#9fd3ff`                  | digit 2 of the brand mark                           |
| `--color-brand-edge`                             | `#1f3b57`                      | `#4f7396`                  | edge of the brand mark, visible in dark mode only   |
| `--color-backdrop`                               | `rgb(17 22 28 / 0.5)`          | `rgb(0 0 0 / 0.65)`        | dialog backdrop                                     |
| `--color-shadow-tight`, `--color-shadow-diffuse` | `rgb(24 33 43 / 0.14)`, `0.16` | `rgb(0 0 0 / 0.5)`, `0.45` | the two layers of `--shadow-overlay`                |

Editor highlighting, on `surface-raised`:

| Token                    | Light     | Dark      | Markdown construct                        |
| ------------------------ | --------- | --------- | ----------------------------------------- |
| `--color-syntax-heading` | `#174a7a` | `#a8cbf0` | headings, bold                            |
| `--color-syntax-link`    | `#1f5c94` | `#8bb8e8` | links and URLs, underlined                |
| `--color-syntax-code`    | `#8a3b12` | `#f0b48a` | inline code and code blocks               |
| `--color-syntax-quote`   | `#4f5b67` | `#a3afbb` | block quotes, italic                      |
| `--color-syntax-marker`  | `#5d6975` | `#93a1af` | Markdown punctuation, list markers, rules |
| `--color-syntax-meta`    | `#6b5a12` | `#d4c27e` | front matter, comments                    |
| `--color-syntax-keyword` | `#1e6b3a` | `#8fd1a6` | keywords inside fenced code               |
| `--color-syntax-string`  | `#8a5a00` | `#e8c27a` | strings inside fenced code                |
| `--color-syntax-number`  | `#a12a20` | `#f2a49c` | numbers and constants inside fenced code  |

Accent budget: the Convert button, the confirm button of a dialog, links, checked radios and checkboxes, the focus outline. Everything else is neutral, except the brand mark, which carries its own `brand-*` tokens. In light mode the accent is nearly as dark as the text (1.41:1): links stay underlined wherever they sit in running text, and colour alone never marks a link. The measured contrast of every pair is in `docs/accessibility.md`.

## Typography

| Family                                                     | Token         | Use                          |
| ---------------------------------------------------------- | ------------- | ---------------------------- |
| `ui-sans-serif, system-ui, sans-serif`                     | `--font-sans` | interface                    |
| `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` | `--font-mono` | editor, snippets, references |

| Token         | Size     | Line height | Use                                                   |
| ------------- | -------- | ----------- | ----------------------------------------------------- |
| `--text-sm`   | 0.875rem | 1.25rem     | labels, hints, buttons, status, footer                |
| `--text-base` | 1rem     | 1.5rem      | body text, editor, fields                             |
| `--text-lg`   | 1.125rem | 1.5rem      | dialog titles, section headings, drop overlay         |
| `--text-xl`   | 1.25rem  | 1.5rem      | the misconfigured build screen                        |
| `--text-2xl`  | 1.5rem   | 1.875rem    | page titles of the legal, privacy and not found views |

Nothing is smaller than 14 px (`--text-sm`): the default `xs` size is removed from the theme. Labels and headings are semibold; body text stays regular. The application name is never set in text in the header: the brand mark stands for it.

## Brand mark

Record: ADR 0004.

The favicon is the brand: a navy tile holding a white M and a light blue 2. `public/favicon.svg` is the source; every other rendering derives from it.

| Rendering                                | Where                                                                                                     |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| inline SVG, 40 px (`size-10`), `brand-*` | `src/components/BrandMark.vue`, in the header: the `h1` of the converter, the link to `/` on other routes |
| browser tab                              | `public/favicon.svg`, with a `#4f7396` edge under `prefers-color-scheme: dark`                            |
| home screen and installed shortcut       | `apple-touch-icon.png` (180 px, full bleed), `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`      |
| link previews                            | `og-image.png`, 1200 by 630: the tile, the tagline and the host on `surface`                              |

The glyph paths live in `src/constants.ts` (`BRAND_MARK_LETTER_PATH`, `BRAND_MARK_DIGIT_PATH`); `tests/architecture/brand-assets.test.ts` fails when they or the light `brand-*` colours drift from the favicon. The PNGs are generated from the favicon and the tokens by `npm run brand:assets` (`tools/generate-brand-assets.mjs`, Playwright Chromium) and committed; run it again after any change to the favicon, the glyphs or the `surface`, `text`, `text-muted` tokens. The mark keeps the same tile in both appearances, as an app icon does; in dark mode the tile reads 1.42:1 against the header, so `brand-edge` draws a 1 px boundary at 3.30:1. The mark has no hover state: as a link it keeps the pointer cursor and the focus outline. The `<meta name="theme-color">` values follow `surface-raised` through `prefers-color-scheme` only, not the Appearance field.

## Spacing and density

Tailwind's base unit, `--spacing: 0.25rem`. The density is regular on desktop and roomy on touch: controls are 44 px high below 1024 px wide and 36 px above (32 px for icon buttons inside chips and dialogs). `--min-height-editor` (60 dvh) keeps the editor dominant on the first screen of a phone.

## Radius

| Token              | Value   | Applies to                                                      |
| ------------------ | ------- | --------------------------------------------------------------- |
| `--radius-control` | 0.25rem | buttons, fields, chips, the editor frame, failure box, tooltips |
| `--radius-overlay` | 0.5rem  | dialogs, the toolbar menu, the drop overlay                     |

## Elevation

| Token              | Value                                                                              | Applies to                          |
| ------------------ | ---------------------------------------------------------------------------------- | ----------------------------------- |
| `--shadow-overlay` | `0 1px 2px var(--color-shadow-tight), 0 8px 24px -4px var(--color-shadow-diffuse)` | dialogs, the toolbar menu, tooltips |

Everything in the page flow is flat: zones are separated by borders and surface levels, never by shadows.

## Motion

No orchestrated moment. Colour transitions on controls last `--transition-duration-control` (120 ms); the disclosure chevrons turn in the same duration; the busy spinner turns while a conversion or a URL import runs. Under `prefers-reduced-motion: reduce`, every transition and animation is removed (`src/styles/main.css`, base layer).

## Icons

Lucide, through `@lucide/vue`, imposed by section 3.6 of the specification as the only icon source. Icons are 16 px (`size-4`), 32 px for the drop overlay only, with the default 2 px stroke, always `aria-hidden`, next to a visible label except for the icon-only buttons listed in section 9.

## Dark mode

Three surface levels from darkest to lightest: sunken, page, raised. Depth comes from these levels and from borders, never from glow. The state colours are lighter and less saturated than in light mode; the accent is lighter but more saturated (exception P11 below). Text on their fills becomes a dark ink of the same hue (`on-accent`, `on-danger`).

## Shared field utilities

`field-box` (boundary, radius, raised fill, padding, height, placeholder colour, disabled and invalid states) and `field-select` (no native arrow, room for the chevron) are declared with `@utility` in `src/styles/main.css`, so every text field and select has one look. Width stays at the call site (`w-full`).

## Intentional exceptions

Comments are forbidden in the source (constraint C5), so exceptions are recorded here only.

| Rule | What                                                       | Why                                                                       |
| ---- | ---------------------------------------------------------- | ------------------------------------------------------------------------- |
| T1   | `system-ui` stack for the whole interface, no display face | constraint C12 of the specification: system font stacks only, no web font |
| I2   | Lucide as the icon set                                     | section 3.6 of the specification                                          |
| P11  | dark `accent` `#9fd3ff`, more saturated than the light one | it is the digit of the brand mark; project owner's decision, ADR 0004     |
