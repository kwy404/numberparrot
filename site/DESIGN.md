# numberparrot site: design note

## Direction: the interpreting booth

A conference interpreter sits in a glass booth and says what the speaker said,
in the listener's language. numberparrot does the same for numbers. Pico the
parrot wears the headset: the speaker on the floor writes `1.234,56`, `parseFloat`
mishears it as `1.234`, and the interpreter in the booth gets it right.

- Hero: the booth itself, a hand drawn SVG scene (acoustic slats, a glass
  window, a desk with faders, an ON AIR lamp). Pico's pupils follow the pointer
  and the lamp lights while you work.
- Floor microphone: the paste box. Rows print onto the interpreter's tape, with
  what `parseFloat` heard next to what numberparrot read.
- The hall: a hemicycle of 39 delegate seats, one per locale. Type one number
  and every seat lights green, red or blue, and every desk below shows both
  readings.
- The record: the minutes of the session, printed on paper with stamps
  (verbatim, misheard, lost) that type in row by row.
- Briefs, channels, documents, Q and A: folders, a rack of channels with an LCD,
  conference papers and the delegates asking questions.
- Footer: a rack unit with a lime edge.

## Visual language

- Equipment grey panels with screws, lime LEDs, a red lamp, green phosphor
  screens (`--screen-ink`). Hard offset shadows, no blur glows except LEDs.
- Type: Anybody (wide, heavy display), Be Vietnam Pro (text), B612 Mono (readouts),
  Murecho for Japanese. All self hosted by `scripts/fonts.mjs`.
- Light is a pale equipment room, dark is the booth at night. Both come from the
  `--c-*` tokens in `docs/site.css`, so the SVG art follows the theme.
- Own classes start with `np-` so they never collide with Monsoon.

## Rules

- Forced dark browsers: `color-scheme` is only `only light` or `only dark`, with
  `!important`, set by CSS, by an inline boot script and again by a MutationObserver.
- No native looking controls: the language menu and the locale picker are Voodoo.js
  components, tabs and radios have arrow key handling, the dialog is the only native
  element and it is styled.
- Strings live in `site/i18n/<lang>.json`, guides in `site/content/<lang>.mjs`,
  and `scripts/check-i18n.mjs` fails on any gap.
- Hyphenated words use U+2011 so they never break, long words wrap inside their card
  with `min-width: 0`, and every page is checked from 320 to 1920 px.
