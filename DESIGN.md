# Design

Operate surface: a conversion bench. The ASCII sheet is the work; controls stay quiet around it.

## Color

Black, white, and gray. No warm tint.

- Canvas: `#0a0a0a`
- Panel: `#171717`
- Rule: `#404040`
- Ink: `#f5f5f5`
- Muted text: `#a6a6a6`
- Action: `#e5e5e5`
- Action ink: `#0a0a0a`
- Danger: `#f5f5f5`
- Preview dark: `#000000`
- Preview light: `#f5f5f5`
- Preview light ink: `#0a0a0a`

## Type

- IBM Plex Sans for interface text.
- IBM Plex Mono for the ASCII sheet, except Braille.
- Cascadia Mono for the Braille sheet so columns stay even.

## Layout

One column on small screens. On wide screens, controls sit in a left rail and the sheet takes the remaining width. The sheet is the first thing the eye lands on after a conversion.

## Principles

- Dark preview is the default, matching the API.
- No decorative cards. Group controls by the task: choose file, set width, height, and background, convert, then copy or download.
- Errors show the backend `detail` when the API returns Problem Details.
