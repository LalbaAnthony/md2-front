# Architecture

`md2-front` is a static single page application: Vue 3 single file components, Pinia setup stores, Vue Router in HTML5 history mode, CodeMirror 6 for the editor, Zod at every raw input. It talks to `md2-api` over HTTPS with CORS, and to any URL the user opens. It has no server of its own: nginx serves the built files (`docs/deployment.md`).

The binding rules are in `../md2-project/front/specifications.md`; this document describes how the code implements them. Deviations are recorded in `docs/adr/`.

## Layers

```
views/          compose components, own page-level wiring (dialogs, file input, shortcuts)
components/     render props, emit events; no domain logic
   |
stores/         state and orchestration (Pinia setup stores)
   |
api/  import/  persistence/  conversion/  editor/  composables/   domain modules
   |
validation/     the only reader of raw input (responses, env, storage)
types/          type declarations only
```

| Rule                                                                           | Enforced by                                                           |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| views and components never import `api/`, `import/` or `persistence/`          | ESLint `module-boundaries`, `tests/architecture/source-rules.test.ts` |
| `fetch` only in `src/api/http.ts` and `src/import/remote.ts`                   | `no-restricted-globals` scope, architecture test                      |
| `@codemirror/*` and `@lezer/*` only in `src/editor/`                           | `no-restricted-imports`, architecture test                            |
| `localStorage` only in `src/persistence/` and `src/validation/`                | `no-restricted-properties`, architecture test                         |
| raw input (`JSON.parse`, `import.meta.env`, storage) only in `src/validation/` | `no-restricted-*` rules                                               |
| types only in `src/types/` and `tests/types/`, no runtime value there          | ESLint `types-live-in-types-dir`, architecture test                   |
| no type assertion outside `src/validation/`                                    | `consistent-type-assertions`, architecture test                       |
| no comment anywhere under `src/` and `tests/`                                  | ESLint `no-comments`, architecture test                               |

The architecture tests double the lint rules on purpose: a rule disabled locally still fails the unit suite.

## Modules

| Directory          | Responsibility                                                                                                                                                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/api/`         | `http.ts` sends every API request (`credentials: "omit"`, `AbortSignal.timeout`); `client.ts` exposes one function per route returning `ApiResult<T>`; `failures.ts` classifies failures and `Retry-After`; `headers.ts` and `content-disposition.ts` read the conversion response headers |
| `src/validation/`  | Zod schemas and readers for API bodies, error bodies, the build configuration, the stored state, the appearance preference and the CSP nonce of the page                                                                                                                                   |
| `src/conversion/`  | request body (`request.ts`), UTF-8 size of the serialised body (`size.ts`), download through an object URL (`download.ts`), every user-facing message (`messages.ts`)                                                                                                                      |
| `src/import/`      | local file reading and decoding, URL parsing and rewriting of forge page URLs to raw URLs, streamed remote fetch with size cap and timeout                                                                                                                                                 |
| `src/persistence/` | `localStorage` read and write of the document, the settings and the appearance                                                                                                                                                                                                             |
| `src/editor/`      | CodeMirror setup, toolbar commands as transactions, shortcuts, highlight style                                                                                                                                                                                                             |
| `src/composables/` | countdown, drop zone, toolbar overflow measurement                                                                                                                                                                                                                                         |
| `src/content/`     | the sample document and the syntax guide entries                                                                                                                                                                                                                                           |

## Stores

| Store        | Owns                                                                                                                        |
| ------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `status`     | the single status message (info, success or failure), the countdown, announcements, the storage failure notice (shown once) |
| `appearance` | the appearance preference (system, light, dark), the effective appearance, the `dark` class on `<html>`                     |
| `settings`   | theme and format selection, table of contents and title page choices, metadata, file name and its validity, strict mode     |
| `catalogue`  | themes and formats, their load state and failure, theme details cached by `id@hash`, the caveats of the selected pair       |
| `document`   | the editor text, the editor controller, pending replacements, file and URL import, restore, autosave, reset                 |
| `conversion` | the request size and its state, Convert availability and its reason, the convert action                                     |

Dependencies point one way: `appearance` and `catalogue`, `document` and `conversion` use `status`; `catalogue` and `document` use `settings`; `conversion` uses all of them. No store imports a store that imports it back.

### Status region

`status` holds one message at a time. `ConversionStatus.vue` renders it in two regions present from the first render: `role="status"` for information and success, `role="alert"` for failures. A failure that carries a `Retry-After` starts the countdown (`use-countdown.ts`, one tick per `COUNTDOWN_TICK_MS`). The countdown drives the Convert reason ("Available again in 23 s") and the catalogue "Try again" button, which both update every second. The failure message in the alert region keeps the value of `{n}` it was created with: rewriting the alert every second would make screen readers announce it every second.

### Convert availability

`conversion.availability` returns the first unmet condition, in the order of the specification: catalogue loading, catalogue failed, conversion in progress (busy, no reason), countdown running, empty document, request above the size limit, invalid file name. `Mod-Enter` and the button call the same `convert` action; when Convert is unavailable, the action announces the reason in the status region instead.

The size counter measures the exact body Convert would send (`buildConvertRequestBody` then `JSON.stringify`, UTF-8 length) at most every `SIZE_COUNTER_DEBOUNCE_MS`. `convert` measures again synchronously before sending, so a burst of typing never sends a body above the limit.

## Sequences

### Start

1. `index.html` runs the inline appearance script before the first paint: it reads the stored preference and toggles the `dark` class on `<html>`. It is the only inline script; its hash is in the CSP of `nginx.conf` (`tests/architecture/inline-script-hash.test.ts` keeps both in sync).
2. `src/main.ts` reads the build configuration through `src/config.ts`. An invalid configuration mounts a static "This build is misconfigured." screen and nothing else.
3. Pinia and the router are installed, the appearance store applies the preference, the document store restores the stored state (or reports that storage is unavailable) and starts the autosave, the catalogue loads themes and formats, then the application mounts.
4. When the catalogue arrives, the selection rules of the specification run: a saved theme or format no longer listed falls back to the default and the status says so. Selecting a theme loads its detail once per `id@hash`; a failed detail load leaves the format caveats and the "Theme default" labels in place.

### Conversion

1. `conversion.convert` checks availability, serialises the body, re-checks its size, clears the status and sets `busy`.
2. `api/client.convertDocument` posts the body with `cache: "no-store"` and `CONVERT_TIMEOUT_MS`.
3. On success, the body is read as a `Blob`, `headers.ts` reads the file name, output format, duration and warning count, `download.ts` clicks a temporary anchor and revokes the object URL after `OBJECT_URL_LIFETIME_MS`, and the status shows the summary and the warning sentence.
4. On failure, `failures.ts` classifies it, `messages.ts` gives the message of appendix B, `429` and `503` start the countdown, and `THEME_NOT_FOUND` or `FORMAT_NOT_FOUND` reload the catalogue silently.

### Document

CodeMirror owns the text. `MarkdownEditor.vue` creates the view and registers its controller with the document store; an update listener mirrors the text into the store. Every programmatic change (open, reset, toolbar command) is one CodeMirror transaction, so `Mod-z` undoes it. The initial restore is applied without a history entry.

Four editor behaviours are adjusted in `src/editor/`:

- `Mod-Enter` is caught in the capture phase on the editor's root element (`keymap.ts`), stopped there and turned into a conversion request. CodeMirror's own key handling never sees it: on Android Chrome, CodeMirror defers every `Enter` keydown and replays it without its modifiers, which would insert a line break after converting. Outside the editor, `ConverterView.vue` listens on `window` with the same `isConvertShortcut` predicate.
- A drop carrying files is claimed by an editor event handler that does nothing, so CodeMirror does not insert the files' text; the drop bubbles to the drop zone of the editor column, which opens the file through the document store.
- The content element carries `tabindex="0"`. It is focusable anyway as a `contenteditable`, but the attribute is what makes the scrollable region recognisable as keyboard reachable (axe rule `scrollable-region-focusable`).
- CodeMirror injects its themes as a `<style>` element, which the production policy admits only with the per-response nonce (`docs/deployment.md`). `setup.ts` reads it from the `nonce` property of the `<meta property="csp-nonce">` element of `index.html` (`src/validation/csp-nonce.ts`) and sets `EditorView.cspNonce`. In development and under `vite preview`, the element keeps its `__CSP_NONCE__` placeholder, no policy is sent and no nonce is set.

Opening a file (button, drop) or a URL replaces the document directly when it is blank, and otherwise waits for the "Replace the current document?" confirmation. The document and the settings are saved `AUTOSAVE_DEBOUNCE_MS` after the last change and on `pagehide`. Reset restores the sample document and the default settings, then saves at once.

## Interface conventions

- `BaseButton.vue` is the only button. Its disabled and busy states use `aria-disabled` and `aria-busy` on a native `<button>` that stays focusable, so the reason linked by `aria-describedby` stays reachable with the keyboard; a click on an inactive button does nothing.
- `BaseDialog.vue` wraps the native `<dialog>` with `showModal()`. It records the element that had the focus when it opened and gives the focus back on close, unless something else took it in the meantime (the editor after a confirmed replacement). `Escape`, the close control and a click on the backdrop emit `close` and leave the closing to the parent; a click counts as on the backdrop only when the press and the release both land outside the dialog's box, so a selection dragged out of a field closes nothing.
- The toolbar is one ARIA toolbar with a roving `tabindex`. `use-toolbar-overflow.ts` hides formatting buttons from the end, one at a time, until the row fits, and the "More actions" button lists them in a menu built on the `popover` attribute.
- Tooltips (`BaseTooltip.vue`) appear on hover and focus, close on `Escape`, and are referenced by `aria-describedby` only when they carry a keyboard shortcut; the button's accessible name is its `aria-label`.
- After every client-side navigation, the router resets the scroll position, sets `document.title` from the route meta and moves the focus to the view's `h1`.
- Below 1024 px wide, the Convert bar is sticky at the bottom of the viewport; `ConverterView.vue` sets `scroll-padding-bottom` to its height so a focused field is never hidden behind it.

## Styling

Tailwind 4 is configured in `src/styles/main.css`: every token in `@theme`, dark values under `.dark`, two utilities (`field-box`, `field-select`) for the shared field look. Components use token utilities only; the local ESLint rule `no-arbitrary-tailwind-values` rejects arbitrary values. The design direction and the token values are described in `docs/design.md`.
