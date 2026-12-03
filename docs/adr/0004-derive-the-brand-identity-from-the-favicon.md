# ADR 0004: The brand identity derives from the favicon

Status: accepted
Date: 2026-12-03

## Context

The favicon, `public/favicon.svg`, is a navy tile (`#1f3b57`) holding a white M and a light blue 2 (`#9fd3ff`). It was the only brand asset. The rest of the interface did not echo it:

- The header showed the text wordmark `md2` in the monospace stack (section 7.2 of the specification, `docs/design.md`).
- Neither favicon colour existed among the tokens of section 10.1: the accent was `#1f5c94` in light mode and `#8bb8e8` in dark mode, a second, unrelated blue.
- Nothing covered home screen icons, a web app manifest, `theme-color` or link previews. The CSP of section 11.1 already allowed `manifest-src 'self'`.
- On the dark header (`surface-raised`, `#182029`), the navy tile reads 1.42:1: it nearly disappears.

The project owner asked to extend the favicon to the whole brand identity and chose among the options offered: which colours lead, how the header shows the brand, and which surfaces carry it. The decisions below are the project owner's. The md2-api side is recorded in md2-api ADR 0011.

## Decision

Palette:

- The accent is rebased onto the favicon: `--color-accent` `#1f3b57` light, `#9fd3ff` dark; `--color-accent-hover` `#152a3f` light, `#c2e3ff` dark; `--color-focus` follows `--color-accent`. `--color-on-accent`, `--color-accent-subtle`, `--color-selection` and the editor highlighting tokens are unchanged.
- Four tokens draw the mark: `--color-brand-tile` `#1f3b57`, `--color-brand-letter` `#ffffff`, `--color-brand-digit` `#9fd3ff` in both appearances, and `--color-brand-edge`, `#1f3b57` light and `#4f7396` dark, a 1 px boundary at 3.30:1 on the dark header.

Header (section 7.2):

- The brand mark replaces the text wordmark: `src/components/BrandMark.vue`, an inline SVG of 40 px (`size-10`) with `role="img"` and `aria-label="md2"`. On `/` it is the content of the `h1`; on the other routes it is the content of the link to `/`. Its accessible name stays `md2`. It has no hover colour.
- The glyph paths are `BRAND_MARK_LETTER_PATH` and `BRAND_MARK_DIGIT_PATH` in `src/constants.ts`, copied from the favicon.

Browser and operating system:

- `public/favicon.svg` keeps its geometry and colours and adds the `#4f7396` edge under `prefers-color-scheme: dark`, through an internal `<style>`.
- `public/apple-touch-icon.png` (180 px, full bleed), `public/icon-192.png` and `public/icon-512.png` (rounded tile, transparent corners), `public/icon-maskable-512.png` (full bleed, glyphs scaled to 0.8).
- `public/manifest.json`: name and short name `md2`, the tagline as description, `start_url` and `scope` `/`, `display` `browser`, `background_color` `#f3f5f7`, `theme_color` `#ffffff`, the three icons.
- `index.html` links the apple touch icon and the manifest, and sets `<meta name="theme-color">` to `#ffffff` under `prefers-color-scheme: light` and `#182029` under `dark`.

Link previews:

- `public/og-image.png`, 1200 by 630: the tile, the tagline and `md2.dev-it.app` on `surface`.
- `index.html` sets `og:type`, `og:site_name`, `og:title`, `og:description`, `og:url` `https://md2.dev-it.app/`, `og:image` `https://md2.dev-it.app/og-image.png` with its type, size and alt text, and `twitter:card` `summary_large_image`.

Generation and guard:

- `npm run brand:assets` (`tools/generate-brand-assets.mjs`) renders every PNG with Playwright Chromium from the favicon and the light `surface`, `text`, `text-muted` tokens. The PNGs are committed.
- `tests/architecture/brand-assets.test.ts` fails when the glyphs or the light brand colours drift from the favicon, when `index.html` links a missing file, or when a PNG does not have the size its manifest entry or `og:image` meta declares.

## Consequences

- One blue across the product: the accent, the focus outline and the brand share the navy. In light mode the accent reads 1.41:1 against `text`, so colour no longer tells a link from body text: links in running text keep their underline, and the hover of the footer links, from `text` to `accent`, shows through its underline only. Dark mode keeps a clear difference (`#9fd3ff` against `#e4e9ee`).
- The dark accent `#9fd3ff` is more saturated than the light one, against the rule that dark accents are toned down; `docs/design.md` records it as an intentional exception.
- The editor highlighting keeps `#1f5c94` and `#174a7a` for links and headings: a navy link in the editor would be indistinguishable from the text.
- The favicon reads M2 while the name is md2; the mark keeps the favicon's glyphs.
- The `og:*` URLs name the production origin in every build, development included. A second environment would need its own value, through a build variable.
- `theme-color` follows the operating system preference, not the Appearance field: a user who forces Dark on a light system gets a light browser bar. Making it follow the field would change the inline appearance script, hence its CSP hash in `nginx.conf` and in section 11.1.
- The favicon's dark edge depends on its internal `<style>`. A browser that applies the `style-src 'self'` header of nginx to an SVG image drops it and shows the light rendering.
- The PNGs depend on the machine that generates them (system font of the link preview, Chromium rasterisation): regenerating them on another machine changes their bytes. Nothing in CI checks that they are up to date with the favicon beyond their size.
- Every measured contrast pair of the accent and the focus changes; `docs/accessibility.md` holds the new values and the pairs of the mark.
- The specification in md2-project is amended in the same change: the tree of section 4 (the public files, `BrandMark.vue`, `tools/generate-brand-assets.mjs`, the `brand:assets` script), the header of section 7.2, the token list of section 10.1, and a new section 10.4 that points here.

## Alternatives considered

- Keep the existing tokens and recolour the favicon with the accent (`#1f5c94` tile, `#8bb8e8` digit): no new token, but the favicon changes; declined.
- Keep the favicon colours as separate `brand-*` tokens next to an unchanged accent: two blues in the interface; declined.
- The tile followed by the text wordmark `md2`: keeps the name in text; declined for the tile alone.
- A two-tone text wordmark, `md` in `text` and `2` in the brand colour, without tile: no graphic in the header; declined.
- `display` `standalone` in the manifest: makes the page installable as an app window, a change of behaviour nobody asked for.
- A `brand` colour for `theme-color`: a navy browser bar above a white header.
- An `<img src="/favicon.svg">` in the header instead of an inline SVG: its internal media query follows the system preference, not the Appearance field.
