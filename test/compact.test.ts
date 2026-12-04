import { describe, expect, it } from "vitest";
import { NumberParseError, detect, parse, parseColumn, parseCurrency } from "../src";
import { LOCALES } from "./helpers";

const VALUES = [1500, 2500000, 3000000000, 1200, 45000, 7000000];

describe("compact number words", () => {
  it("reads K, M and B in English, in any case", () => {
    expect(parse("1.5K", "en-US")).toBe(1500);
    expect(parse("1.5k", "en-US")).toBe(1500);
    expect(parse("2.5M", "en-US")).toBe(2500000);
    expect(parse("1.2B", "en-US")).toBe(1200000000);
    expect(parse("-1.5K", "en-US")).toBe(-1500);
    expect(parse("1.5 K", "en-US")).toBe(1500);
    expect(parse("3 million", "en-US")).toBe(3000000);
  });

  it("reads the words of other locales", () => {
    expect(parse("1,5 Mio.", "de-DE")).toBe(1500000);
    expect(parse("2 Mrd.", "de-DE")).toBe(2000000000);
    expect(parse("1,5 mil", "es-ES")).toBe(1500);
    expect(parse("1,5 mi", "pt-BR")).toBe(1500000);
    expect(parse("1.5\u4E07", "ja-JP")).toBe(15000);
    expect(parse("3\u5104", "ja-JP")).toBe(300000000);
  });

  it("is exact, with no floating point drift", () => {
    expect(parse("1.1K", "en-US")).toBe(1100);
    expect(parse("0.29M", "en-US")).toBe(290000);
    expect(parse("1.15B", "en-US")).toBe(1150000000);
  });

  it("works with currency, exponents and strict mode", () => {
    expect(parseCurrency("$1.5K", "en-US")).toMatchObject({ amount: 1500, currency: "USD" });
    expect(parseCurrency("1,5 Mio. \u20AC", "de-DE")).toMatchObject({ amount: 1500000, currency: "EUR" });
    expect(parse("1.5K", "en-US", { strict: true })).toBe(1500);
    expect(() => parse("1.5k", "en-US", { strict: true })).toThrow(NumberParseError);
  });

  it("keeps words of other locales out of strict mode", () => {
    expect(() => parse("1,5 Mio.", "en-US", { strict: true })).toThrow(NumberParseError);
    expect(() => parse("1.5 Mio", "ja-JP", { strict: true })).toThrow(NumberParseError);
  });

  it("feeds detect and parseColumn", () => {
    expect(detect("1,5K").value).toBe(1500);
    expect(parseColumn(["1.5K", "2K", "300"]).values).toEqual([1500, 2000, 300]);
    // The words of any candidate locale count, not only the one the column ends up read in.
    expect(detect("1,5 Mio.").value).toBe(1500000);
    expect(parseColumn(["1,5 Mio.", "2 Mrd.", "0,5 Mio."]).values).toEqual([1500000, 2000000000, 500000]);
  });

  for (const locale of LOCALES) {
    for (const compactDisplay of ["short", "long"] as const) {
      it(`${locale} ${compactDisplay}: round trips Intl compact output or refuses, never a wrong number`, () => {
        const nf = new Intl.NumberFormat(locale, { notation: "compact", compactDisplay });
        for (const value of VALUES) {
          const text = nf.format(value);
          const back = parse(text, locale);
          if (!Number.isNaN(back)) expect(back, `${text} in ${locale}`).toBe(value);
        }
      });
    }

    it(`${locale}: short compact output reads back`, () => {
      const nf = new Intl.NumberFormat(locale, { notation: "compact", compactDisplay: "short" });
      for (const value of [1500, 2500000]) {
        const text = nf.format(value);
        expect(parse(text, locale), `${text} in ${locale}`).toBe(value);
      }
    });
  }
});
