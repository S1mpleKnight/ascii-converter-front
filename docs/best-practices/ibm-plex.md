# IBM Plex fonts

Sources checked: 22 December 2026.

This repository self-hosts IBM Plex Sans and IBM Plex Mono through Fontsource: `@fontsource/ibm-plex-sans` and `@fontsource/ibm-plex-mono`.

## Typeface roles

IBM Design Language: IBM Plex is the IBM typeface family. The monospaced face puts every glyph in a 600-unit space. IBM documents Mono for code and for showing code snippets.

`DESIGN.md` in this repo uses IBM Plex Sans for interface text and IBM Plex Mono for the ASCII sheet, except Braille. Keep that split. Braille uses Cascadia Mono so those columns stay even.

IBM publishes Plex under the SIL Open Font License 1.1.

## Loading with Fontsource and Vite

Fontsource packages fonts as npm dependencies and serves them from the app origin.

For a static package, import only the weights and styles the UI uses. This app imports:

- `@fontsource/ibm-plex-sans/400.css`
- `@fontsource/ibm-plex-sans/600.css`
- `@fontsource/ibm-plex-mono/400.css`

Import those styles once from `src/main.tsx`. Then set `font-family` in CSS to `"IBM Plex Sans"` or `"IBM Plex Mono"` with a generic fallback.

Vite resolves Fontsource CSS `url()` references and emits the font files as assets. Copying the files into `public/` is unnecessary.

Fontsource recommends a variable package when the family has one and the UI needs a range of weights. This app currently uses the static packages and two Sans weights. Change that only with a deliberate font task.

## Sources

- IBM Design Language, Typeface: https://www.ibm.com/design/language/typography/typeface/
- IBM Plex specs: https://www.ibm.com/plex/specs/
- IBM/plex: https://github.com/ibm/plex
- Fontsource install: https://fontsource.org/docs/getting-started/install
- Fontsource with Vite: https://fontsource.org/docs/guides/vite
