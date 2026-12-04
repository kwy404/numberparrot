# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.2.0] - 2026-12-04

### Added

- Compact number words are read in every locale: `parse("1.5K", "en-US")` is `1500`, `parse("1,5 Mio.", "de-DE")` is `1500000`, `parse("3億", "ja-JP")` is `300000000`. The words come from `Intl.NumberFormat` with `notation: "compact"` in short and long form, so they follow the locale. `parseCurrency`, `detect` and `parseColumn` read them too, and `parseColumn` tries the compact words of every candidate locale.

### Fixed

- A compact suffix used to be dropped without a warning, so `"1,5 Mio."` could come back as `1.5`. It is now multiplied out, or rejected in `strict` mode when the locale does not use that word.

### Changed

- Documentation site redesigned as an interpreting booth, in light and dark, and translated into English, Portuguese, Spanish and Japanese. READMEs in the same four languages.
- Site fonts are self hosted.

## [1.1.0] - 2026-10-16

### Added

- `parseColumn(values, candidates?)` reads a whole column written in one unknown format, such as a CSV column or a pasted spreadsheet range. Unambiguous cells decide the decimal separator for the ambiguous ones, every cell is read with one locale, and cells that do not fit are listed in `invalid`.
- `tryParse(input, locale?, options?)` never throws and returns `{ ok, value, code, message }`, so a form can say why a value was rejected without strict mode or `try`. Bound parsers from `createParser` get `tryParse` too.

## [1.0.0] - 2026-10-13

### Changed

- First stable release. The public API is now covered by semantic versioning: breaking changes only in a new major version.

## [0.1.2] - 2026-10-12

### Changed

- Documentation site: the header nav stays on one line on wide screens and collapses into a Voodoo.js menu button under 900px.
- Documentation site and README: added a More from kwy404 section with related projects.
- README: added npm downloads badges.

## [0.1.1] - 2026-10-12

### Fixed

- The npm page now shows the English README. The Portuguese translation moved to `i18n/README.pt-BR.md`.

## [0.1.0] - 2026-10-12

### Added

- `parse(input, locale?, options?)`: parse numbers written in any locale, with
  separators, digits and symbols read from `Intl.NumberFormat#formatToParts()`
  and cached per locale. Handles no-break and narrow no-break space groups,
  apostrophe groups, Indian lakh and crore grouping, every Unicode digit script,
  currency symbols and codes on either side, percent and per mille, accounting
  parentheses, minus sign variants, a leading plus, exponents and whitespace.
- `strict`, `keepPercent` and `looseGrouping` options, and `NumberParseError`
  with machine readable codes.
- `parseCurrency(input, locale?, options?)` returning the amount and the ISO 4217
  code, with `toMinorUnits` for exact integer minor units and a `currency`
  fallback.
- `detect(input, candidates?)` to guess the decimal separator and candidate
  locales, with ambiguity, confidence and a reason.
- `isValid`, `createParser`, `normalizeInput` (form fields while typing) and
  `getLocaleInfo`.
- ESM and CommonJS builds with type definitions, zero runtime dependencies.
- Documentation site with a live playground and seven guides. Interactive parts are
  built with Voodoo.js and code examples are highlighted at build time with Shiki.
- Mascot Pico and project artwork.

[Unreleased]: https://github.com/kwy404/numberparrot/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/kwy404/numberparrot/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/kwy404/numberparrot/compare/v0.1.2...v1.0.0
[0.1.2]: https://github.com/kwy404/numberparrot/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/kwy404/numberparrot/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/kwy404/numberparrot/releases/tag/v0.1.0
