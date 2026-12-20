# Design

Operate surface: a conversion bench. The ASCII sheet is the work; controls stay quiet around it.

## Color

- Bench: `#1a1612`
- Panel: `#241f1a`
- Rule: `#3a322b`
- Paper text: `#f3ead8`
- Muted text: `#cbbba6`
- Stamp: `#c4a574`
- Danger: `#d27a62`
- Preview dark: `#100e0c`
- Preview light: `#f4efe6`
- Preview light ink: `#1c1915`

## Type

- IBM Plex Sans for interface text.
- IBM Plex Mono for the ASCII sheet only.

## Layout

One column on small screens. On wide screens, controls sit in a left rail and the sheet takes the remaining width. The sheet is the first thing the eye lands on after a conversion.

## Principles

- Dark preview is the default, matching the API.
- No decorative cards. Group controls by the task: choose file, set width and background, convert, then copy or download.
- Errors show the backend `detail` when the API returns Problem Details.
