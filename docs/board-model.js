// Pure logic of the hall board, the verbatim record, the locale picker and the paste box.
// Shared by the browser (site.js) and the site build (site/build.mjs), which prerenders
// the first state of every widget into the static HTML. Every sentence comes from the
// strings of the page language, set with setStrings() (site/i18n/*.json, group "js").
import { detect, getLocaleInfo, parse, parseColumn, parseCurrency, tryParse } from "./numberparrot.js?v=fc0b2fba08";

/** 39 locales grouped by region: [locale, code, city, currency]. City names are translated by the page strings. */
export const REGIONS = [
  {
    id: "americas",
    name: "The Americas",
    places: [
      ["en-US", "JFK", "New York", "USD"],
      ["en-CA", "YYZ", "Toronto", "CAD"],
      ["fr-CA", "YUL", "Montreal", "CAD"],
      ["es-MX", "MEX", "Mexico City", "MXN"],
      ["pt-BR", "GRU", "Sao Paulo", "BRL"],
      ["es-AR", "EZE", "Buenos Aires", "ARS"],
      ["es-CO", "BOG", "Bogota", "COP"],
      ["es-CL", "SCL", "Santiago", "CLP"],
    ],
  },
  {
    id: "europe",
    name: "Europe",
    places: [
      ["en-GB", "LHR", "London", "GBP"],
      ["de-DE", "BER", "Berlin", "EUR"],
      ["fr-FR", "CDG", "Paris", "EUR"],
      ["es-ES", "MAD", "Madrid", "EUR"],
      ["it-IT", "FCO", "Rome", "EUR"],
      ["nl-NL", "AMS", "Amsterdam", "EUR"],
      ["pt-PT", "LIS", "Lisbon", "EUR"],
      ["de-CH", "ZRH", "Zurich", "CHF"],
      ["sv-SE", "ARN", "Stockholm", "SEK"],
      ["pl-PL", "WAW", "Warsaw", "PLN"],
      ["cs-CZ", "PRG", "Prague", "CZK"],
      ["uk-UA", "KBP", "Kyiv", "UAH"],
      ["ru-RU", "SVO", "Moscow", "RUB"],
      ["tr-TR", "IST", "Istanbul", "TRY"],
    ],
  },
  {
    id: "mea",
    name: "Middle East and Africa",
    places: [
      ["ar-EG", "CAI", "Cairo", "EGP"],
      ["ar-SA", "RUH", "Riyadh", "SAR"],
      ["fa-IR", "IKA", "Tehran", "IRR"],
      ["he-IL", "TLV", "Tel Aviv", "ILS"],
      ["sw-KE", "NBO", "Nairobi", "KES"],
      ["en-ZA", "JNB", "Johannesburg", "ZAR"],
    ],
  },
  {
    id: "south-asia",
    name: "South Asia",
    places: [
      ["en-IN", "BOM", "Mumbai", "INR"],
      ["hi-IN", "DEL", "Delhi", "INR"],
      ["bn-BD", "DAC", "Dhaka", "BDT"],
      ["ur-PK", "KHI", "Karachi", "PKR"],
    ],
  },
  {
    id: "asia-pacific",
    name: "East Asia and Pacific",
    places: [
      ["ja-JP", "HND", "Tokyo", "JPY"],
      ["zh-CN", "PVG", "Shanghai", "CNY"],
      ["ko-KR", "ICN", "Seoul", "KRW"],
      ["th-TH", "BKK", "Bangkok", "THB"],
      ["vi-VN", "HAN", "Hanoi", "VND"],
      ["id-ID", "CGK", "Jakarta", "IDR"],
      ["en-AU", "SYD", "Sydney", "AUD"],
    ],
  },
];

export const PLACES = REGIONS.flatMap((region) =>
  region.places.map(([locale, code, city, currency]) => ({ locale, code, city, currency, region: region.id })),
);

// Strings of the page language ------------------------------------------------------------
let S = {};
/** Sets the strings of the page language (the "js" group of site/i18n/<lang>.json). */
export function setStrings(strings) {
  S = strings;
}
const fill = (text, vars = {}) => String(text).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
/** The translated name of a city on the board. */
export const cityName = (place) => (S.cities && S.cities[place.locale]) || place.city;
/** The translated name of a region. */
export const regionName = (region) => (S.regions && S.regions[region.id]) || region.name;
/** Text with {placeholders} filled in. */
export const say = (key, vars) => fill(key.split(".").reduce((o, k) => (o ? o[k] : undefined), S) ?? key, vars);

export const MODES = ["number", "currency", "detect"];
const modeText = (mode) => (S.modes && S.modes[mode]) || { a: "", b: "", hint: "" };

export const EXAMPLES = {
  number: ["1234567.891", "-98765.4321", "0.5", "1.234,56"],
  currency: ["1234.56", "19.99", "-250", "1000000"],
  detect: ["1,234", "1.234,56", "1 234,5", "12,34,567.89", "١٬٢٣٤٫٥٦", "(1.234,56)", "1'234.5", "1,5 Mio."],
};

const cache = new Map();
function nf(locale, options) {
  const key = locale + JSON.stringify(options);
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, options);
    cache.set(key, f);
  }
  return f;
}

/** A number as JavaScript prints it, keeping -0 and NaN visible. */
export const show = (n) => (Object.is(n, -0) ? "-0" : String(n));
// Intl wraps some signs and currencies in invisible bidi marks; they do not belong on screen.
const clean = (s) => s.replace(/[؜‎‏]/g, "");

// Reasons and errors of the library are written in English; the site shows them in the page language.
const REASONS = [
  [/^No digits found$/, "noDigits"],
  [/^"(.*)" cannot appear inside a number$/, "cannotAppear", ["s"]],
  [/^Separators are not positioned like any number format$/, "badPositions"],
  [/^No separators: a whole number$/, "wholeNumber"],
  [/^Arabic decimal and group separators are unambiguous$/, "arabic"],
  [/^Both "\." and "," appear; the last one, "(.)", is the decimal separator$/, "both", ["d"]],
  [/^Mixed group separators$/, "mixedGroups"],
  [/^"(.)" groups digits, so "(.)" is the decimal separator$/, "groupsDigits", ["g", "d"]],
  [/^"(.)" repeats, so it separates groups of digits$/, "repeats", ["c"]],
  [/^"(.)" is followed by 1 digit, so it is the decimal separator$/, "followedOne", ["c"]],
  [/^"(.)" is followed by (\d+) digits, so it is the decimal separator$/, "followedMany", ["c", "n"]],
  [/^"(.)" follows more than 3 digits, so it cannot separate thousands$/, "tooLong", ["c"]],
  [/^"(.)" follows a zero, so it is the decimal separator$/, "afterZero", ["c"]],
  [/^"(.)" followed by exactly 3 digits can be a thousands or a decimal separator; (\S+) reads it as thousands$/, "threeThousands", ["c", "l"]],
  [/^"(.)" followed by exactly 3 digits can be a thousands or a decimal separator; (\S+) reads it as decimal$/, "threeDecimal", ["c", "l"]],
  [/^"(.*)" separates groups of digits in a whole number$/, "wholeGroups", ["g"]],
  [/^No cell is a number$/, "noCell"],
  [/^No cell settles the format; (\S+) reads "(.)" as the decimal separator$/, "noSettle", ["l", "d"]],
  [/^Whole numbers only: every format reads them the same$/, "wholeOnly"],
  [/^(\d+) of (\d+) cells use "(.)" as the decimal separator, for example (.*)$/, "cellVotes", ["n", "t", "d", "cell"]],
  [/^(.*) \(row (\d+)\) shows that "(.)" is the decimal separator$/, "rowShows", ["cell", "row", "d"]],
];
/** The reason text of detect() or parseColumn() in the page language. */
export function reasonText(reason) {
  for (const [re, key, names = []] of REASONS) {
    const m = re.exec(reason);
    if (!m) continue;
    const vars = {};
    names.forEach((n, i) => (vars[n] = m[i + 1]));
    const text = S.reasons && S.reasons[key];
    return text ? fill(text, vars) : reason;
  }
  return reason;
}
const ERRORS = [
  [/^Empty input$/, "empty"],
  [/^More than one percent sign$/, "twoPercent"],
  [/^Unexpected text "(.*)"$/, "unexpectedText"],
  [/^Unexpected character "(.*)"$/, "unexpectedChar"],
  [/^Group separator after the decimal separator$/, "groupAfterDecimal"],
  [/^Group separators are in the wrong places$/, "wrongPlaces"],
  [/^Decimal separator without digits on both sides$/, "decimalNoDigits"],
  [/^Two separators in a row$/, "twoSeparators"],
  [/^"(.*)" is not a separator of this locale$/, "notSeparator"],
  [/^More than one sign$/, "twoSigns"],
  [/^Parentheses combined with a sign$/, "parenSign"],
  [/^Unbalanced parentheses$/, "unbalanced"],
  [/^Different group separators mixed$/, "mixedGroups"],
  [/^More than one decimal separator$/, "multipleDecimals"],
  [/^No digits found$/, "noDigits"],
  [/^Number is not finite$/, "notFinite"],
  [/^Number is too large$/, "tooLarge"],
];
/** The message of a rejected value in the page language (the English message of tryParse() is matched). */
export function errorText(message) {
  for (const [re, key] of ERRORS) {
    const m = re.exec(message);
    if (!m) continue;
    const text = S.errors && S.errors[key];
    return text ? fill(text, { token: m[1] ?? "" }) : message;
  }
  return message;
}

/** The number the visitor means, whatever format they typed it in. */
export function readNumber(text) {
  const t = String(text ?? "").trim();
  if (t === "") return { value: NaN, note: say("board.noteEmpty") };
  const n = Number(t);
  if (Number.isFinite(n)) return { value: n, note: "" };
  const d = detect(t);
  if (Number.isFinite(d.value)) return { value: d.value, note: say("board.noteReadFirst", { t, v: show(d.value) }) };
  return { value: NaN, note: say("board.noteNotNumber", { t }) };
}

function numberTile(place, value) {
  const s = clean(nf(place.locale, { maximumFractionDigits: 20 }).format(value));
  const pf = parseFloat(s);
  const np = parse(s, place.locale);
  return { s, a: show(pf), as: pf === value ? "ok" : "bad", b: show(np), bs: np === value ? "ok" : "bad" };
}

function currencyTile(place, value) {
  const f = nf(place.locale, { style: "currency", currency: place.currency });
  const digits = f.resolvedOptions().maximumFractionDigits;
  const expected = Number(value.toFixed(digits));
  const s = clean(f.format(value));
  const pf = parseFloat(s);
  const money = parseCurrency(s, place.locale);
  const right = money.amount === expected && money.currency === place.currency;
  return {
    s,
    a: show(pf),
    as: pf === expected ? "ok" : "bad",
    b: Number.isNaN(money.amount) ? "NaN" : `${show(money.amount)} ${money.currency ?? ""}`.trim(),
    bs: right ? "ok" : "bad",
  };
}

function detectTile(place, text, best) {
  const value = parse(text, place.locale);
  if (Number.isNaN(value)) return { s: "NaN", a: say("board.notHere"), as: "muted", b: say("board.rejected"), bs: "bad" };
  const back = clean(nf(place.locale, { maximumFractionDigits: 20 }).format(value));
  const same = value === best;
  return { s: show(value), a: back, as: "muted", b: same ? say("board.best") : say("board.other"), bs: same ? "ok" : "alt" };
}

/** Everything the hall board shows for one input and mode. Pure. */
export function computeBoard(text, mode = "number") {
  const m = MODES.includes(mode) ? mode : "number";
  const out = { mode: m, labels: modeText(m), note: "", tiles: [], wrong: 0, right: 0, total: PLACES.length, summary: "", bubble: "", detect: null };
  if (m === "detect") {
    const t = String(text ?? "");
    const d = detect(t);
    out.tiles = PLACES.map((place) => detectTile(place, t, d.value));
    const readings = new Map();
    out.tiles.forEach((tile) => {
      if (tile.s !== "NaN") readings.set(tile.s, (readings.get(tile.s) || 0) + 1);
    });
    out.right = out.tiles.filter((x) => x.bs === "ok").length;
    out.wrong = out.tiles.filter((x) => x.bs === "alt").length;
    const confidence = Number.isNaN(d.value) ? 0 : Math.round(d.confidence * 100);
    out.detect = {
      value: show(d.value),
      ambiguous: d.ambiguous,
      confidence,
      reason: reasonText(d.reason),
      verdict: Number.isNaN(d.value) ? say("board.verdictNone") : d.ambiguous ? say("board.verdictAmbiguous") : say("board.verdictClear"),
      readings: [...readings].map(([value, count]) => ({
        value,
        count: say(count === 1 ? "board.localeOne" : "board.localeMany", { n: count }),
        best: value === show(d.value),
      })),
      decimal: d.decimal ?? "none",
      group: d.group ?? "none",
    };
    out.bubble = Number.isNaN(d.value) ? "NaN?" : d.ambiguous ? `${show(d.value)}?` : `${show(d.value)}!`;
    out.summary = Number.isNaN(d.value)
      ? say("board.sumNone")
      : d.ambiguous
        ? say("board.sumAmbiguous", { right: out.right, wrong: out.wrong, v: show(d.value) })
        : say("board.sumClear", { right: out.right, total: out.total, v: show(d.value) });
    return out;
  }
  const { value, note } = readNumber(text);
  out.note = note;
  if (Number.isNaN(value)) {
    out.tiles = PLACES.map(() => ({ s: "...", a: "", as: "muted", b: "", bs: "muted" }));
    out.summary = note;
    out.bubble = "NaN?";
    return out;
  }
  out.tiles = PLACES.map((place) => (m === "currency" ? currencyTile(place, value) : numberTile(place, value)));
  out.bubble = `${show(value)}!`;
  out.wrong = out.tiles.filter((x) => x.as === "bad").length;
  out.right = out.tiles.filter((x) => x.bs === "ok").length;
  out.summary = say("board.sumWrong", {
    wrong: out.wrong,
    total: out.total,
    fn: m === "currency" ? "parseCurrency" : "numberparrot",
    rest: out.right === out.total ? say("board.everyOne") : out.right,
  });
  return out;
}

/** Initial state of the hall board. */
export function boardState(text = EXAMPLES.number[0], mode = "number") {
  return { text, mode, b: computeBoard(text, mode) };
}

// Verbatim record -----------------------------------------------------------------------------
// Sessions: a delegate speaks a number written the local way. The verdict is what parseFloat
// made of it: VERBATIM (right), MISHEARD (a wrong number) or LOST (NaN).
const SESSIONS = [
  ["pt-BR", 1234.56, "decimal"],
  ["de-CH", 1234567.89, "decimal"],
  ["en-IN", 1234567.89, "decimal"],
  ["fr-FR", 1234.5, "currency"],
  ["ar-EG", 1234.56, "decimal"],
  ["en-US", 1234.56, "currency"],
  ["sv-SE", -42.5, "decimal"],
  ["ja-JP", 1235, "currency"],
  ["en-AU", 42.5, "decimal"],
  ["de-DE", -1234.56, "decimal"],
  ["en-GB", 0.25, "percent"],
  ["fa-IR", 123.45, "decimal"],
  ["es-AR", 98765.43, "decimal"],
  ["tr-TR", 0.15, "percent"],
  ["ru-RU", 1500000, "decimal"],
  ["th-TH", 1234.5, "decimal"],
  ["it-IT", 19.99, "currency"],
  ["en-CA", 1234.56, "decimal"],
  ["pl-PL", 2500.75, "decimal"],
  ["en-US", 1500, "compact"],
  ["de-DE", 2500000, "compact"],
];

/** The record of all sessions, with the status keys verbatim, misheard and lost. */
export function record() {
  return SESSIONS.map(([locale, value, style], i) => {
    const place = PLACES.find((p) => p.locale === locale);
    const options =
      style === "currency"
        ? { style: "currency", currency: place.currency }
        : style === "percent"
          ? { style: "percent" }
          : style === "compact"
            ? { notation: "compact", compactDisplay: "short" }
            : { maximumFractionDigits: 20 };
    const s = clean(nf(locale, options).format(value));
    const pf = parseFloat(s);
    const np = style === "currency" ? parseCurrency(s, locale).amount : parse(s, locale);
    return {
      no: String(i + 1).padStart(2, "0"),
      from: cityName(place),
      locale,
      written: s,
      pf: show(pf),
      np: show(np),
      status: pf === value ? "verbatim" : Number.isNaN(pf) ? "lost" : "misheard",
      right: np === value,
    };
  });
}

// Locale picker ---------------------------------------------------------------------------
const NAMES = { " ": "space", " ": "nbsp", " ": "nnbsp", "'": "apostrophe", "’": "apostrophe", "−": "minus" };
const nice = (ch) => (NAMES[ch] ? say(`card.name.${NAMES[ch]}`) : ch);

/** What the locale picker card shows for one locale and one test string. */
export function localeCard(locale, text = "") {
  const place = PLACES.find((p) => p.locale === locale) || PLACES[0];
  const info = getLocaleInfo(place.locale);
  const t = String(text ?? "");
  const value = t.trim() === "" ? NaN : parse(t, place.locale);
  return {
    locale: place.locale,
    title: cityName(place),
    decimal: nice(info.decimal),
    group: nice(info.group),
    minus: info.minusSign === "-" ? say("card.name.hyphen") : nice(info.minusSign),
    digits: info.digits.slice(0, 10),
    system: info.numberingSystem,
    sample: clean(nf(place.locale, { maximumFractionDigits: 2 }).format(1234567.89)),
    money: clean(nf(place.locale, { style: "currency", currency: place.currency }).format(-1234.5)),
    example: clean(nf(place.locale, { maximumFractionDigits: 2 }).format(1234.56)),
    result: t.trim() === "" ? say("card.typeNumber") : show(value),
    ok: t.trim() !== "" && !Number.isNaN(value),
  };
}

// Paste and see ---------------------------------------------------------------------------
// The floor microphone at the top of the home page. Whatever the visitor pastes (one value, a
// column, a spreadsheet row) is split into cells and read as one column with parseColumn, so
// the clear cells decide the format of the unclear ones. Every row also shows what parseFloat
// makes of the same text.

/** Samples for the chips under the paste box: [string key, text]. */
export const PASTES = [
  { key: "bank", text: "1.234,56\n-87,90\n12,5\n1.000.000,00\n0,29" },
  { key: "prices", text: "$1,299.00\n$89.90\n($12.45)\n$0.29" },
  { key: "unclear", text: "1,234\n5,678\n9,5" },
  { key: "row", text: "1 234,56\t12 000\t-0,5\t3,75" },
  { key: "arabic", text: "١٬٢٣٤٫٥٦\n٧٫٥\n٣٠٠" },
  { key: "compact", text: "1,5 Mio.\n2,5 Mio.\n800 Tsd." },
  { key: "one", text: "1,234" },
];

const MAX_ROWS = 40;
const round = (n) => Math.round(n * 1e9) / 1e9;

/** Splits pasted text into cells: one per line, tab or semicolon. Commas stay, they can be decimals. */
export function splitCells(text) {
  return String(text ?? "")
    .split(/\r?\n|\t|;/)
    .map((c) => c.trim())
    .filter((c) => c !== "");
}

/** Everything the paste box shows for `text`. Pure, so the build prerenders it. */
export function computePaste(text) {
  const all = splitCells(text);
  const cells = all.slice(0, MAX_ROWS);
  if (cells.length === 0) {
    return {
      empty: true,
      cells: [],
      headline: say("paste.emptyHeadline"),
      reason: say("paste.emptyReason"),
      confidence: 0,
      ambiguous: false,
      read: 0,
      count: 0,
      wrong: 0,
      total: "",
      more: 0,
      json: "[]",
      bubble: say("paste.bubbleEmpty"),
      counter: "",
      moreText: "",
    };
  }
  const col = parseColumn(cells);
  const locale = col.locale ?? "en-US";
  let wrong = 0;
  let sum = 0;
  const rows = cells.map((raw, i) => {
    const value = col.values[i];
    const ok = !Number.isNaN(value);
    const pf = parseFloat(raw);
    const pfWrong = ok ? !Object.is(pf, value) : false;
    if (pfWrong) wrong++;
    if (ok) sum += value;
    let note = "";
    let currency = "";
    if (ok) {
      const money = parseCurrency(raw, locale);
      if (money.symbol !== null && money.currency) currency = money.currency;
    } else {
      const why = tryParse(raw, locale);
      note = why.ok ? "" : errorText(why.message);
    }
    return {
      key: `${i}:${raw}`,
      i: String(i),
      raw,
      pf: show(pf),
      np: ok ? show(value) : "NaN",
      ok,
      pfWrong,
      currency,
      note,
    };
  });
  const read = rows.filter((r) => r.ok).length;
  let headline;
  if (col.locale === null) headline = say("paste.noneHeadline");
  else if (col.ambiguous) headline = say("paste.ambiguousHeadline", { locale, decimal: col.decimal });
  else headline = say("paste.clearHeadline", { locale, decimal: col.decimal });
  let reason = reasonText(col.reason);
  if (cells.length === 1 && col.ambiguous) {
    const d = detect(cells[0]);
    const other = d.alternatives.find((v) => !Object.is(v, col.values[0]));
    if (other !== undefined) reason = say("paste.alsoMeans", { cell: cells[0], other: show(other) });
  }
  return {
    empty: false,
    cells: rows,
    headline,
    reason,
    confidence: Math.round(col.confidence * 100),
    ambiguous: col.ambiguous,
    read,
    count: cells.length,
    wrong,
    total: read > 1 ? show(round(sum)) : "",
    more: all.length - cells.length,
    json: JSON.stringify(rows.map((r) => (r.ok ? Number(r.np) : null))),
    bubble: wrong ? say("paste.bubbleWrong", { n: wrong }) : say("paste.bubbleAll"),
    counter: say("paste.readOf", { read, count: cells.length }),
    moreText: say("paste.more", { n: all.length - cells.length }),
  };
}
