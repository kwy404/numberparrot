<p align="right"><a href="https://github.com/kwy404/numberparrot/blob/main/README.md">English</a> | <a href="https://github.com/kwy404/numberparrot/blob/main/i18n/README.pt-BR.md">Português (Brasil)</a> | <a href="https://github.com/kwy404/numberparrot/blob/main/i18n/README.es.md">Español</a> | <b>日本語</b></p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://cdn.jsdelivr.net/gh/kwy404/numberparrot@main/assets/banner-dark.svg">
    <img src="https://cdn.jsdelivr.net/gh/kwy404/numberparrot@main/assets/banner.svg" width="880" alt="オウムのピコが描かれた numberparrot のバナー">
  </picture>
</p>

<h1 align="center">numberparrot</h1>

<p align="center">
  <b><code>parseFloat("1.234,56")</code> は <code>1.234</code> を返します。numberparrot は <code>1234.56</code> を返します。</b><br>
  実行環境にすでにある <code>Intl</code> データを使って、あらゆるロケールで書かれた数値や価格を JavaScript の数値に読み戻します。
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/numberparrot"><img src="https://img.shields.io/npm/v/numberparrot?color=2FBF71&label=npm" width="80" alt="npm のバージョン"></a>
  <a href="https://www.npmjs.com/package/numberparrot"><img src="https://img.shields.io/npm/dm/numberparrot" alt="npm の月間ダウンロード数"></a>
  <a href="https://github.com/kwy404/numberparrot/actions/workflows/ci.yml"><img src="https://github.com/kwy404/numberparrot/actions/workflows/ci.yml/badge.svg" width="92" alt="CI の状態"></a>
  <a href="https://github.com/kwy404/numberparrot/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" width="78" alt="MIT ライセンス"></a>
</p>

<p align="center">
  <a href="https://kwy404.github.io/numberparrot/"><b>実際に試す: ホームページに数値や列を貼り付けてください</b></a>
</p>

## インストール

```sh
npm install numberparrot
```

依存関係ゼロ。ESM、CommonJS、TypeScript 型定義に対応。Node.js 18 以降、Deno、Bun、モダンブラウザで動作します。ライブラリ全体で gzip 後 約 7 kB、`parse` だけなら 4 kB です。

## クイックスタート

```ts
import { parse, parseCurrency, parseColumn } from "numberparrot";

parse("1.234,56", "pt-BR");       // 1234.56
parse("1 234,56", "fr-FR");       // 1234.56 (どの種類のスペースでも可)
parse("1'234.56", "de-CH");       // 1234.56
parse("12,34,567.89", "en-IN");   // 1234567.89
parse("١٬٢٣٤٫٥٦", "ar-EG");       // 1234.56
parse("(1.234,56)", "de-DE");     // -1234.56
parse("1.234,56", "en-US");       // NaN: en-US の数値ではない
parse("1,5 Mio.", "de-DE");       // 1500000 (短縮表記も読み取る)
parse("2.5K", "en-US");           // 2500

parseCurrency("R$ 1.234,56", "pt-BR");
// { amount: 1234.56, currency: "BRL", symbol: "R$", fractionDigits: 2 }

parseColumn(["1,234", "12,5", "1.000,00"]).values;
// [1.234, 12.5, 1000]: "12,5" からカンマが小数点だと分かる
```

`parse` は推測しません。ロケールに合わない入力は `NaN` を返し、`strict` モードでは理由つきの `NumberParseError` を投げます。

## 対応していること

- **あらゆるロケール**: 実行環境の `Intl` が知るロケールなら何でも。区切り文字、数字、記号は `Intl.NumberFormat` から取得します。
- **価格**: 前後どちらの記号や ISO コードにも対応し、`toMinorUnits` で正確な整数セントも得られます(`"0,29"` は `29` になり、`28.999999999999996` にはなりません)。
- **短縮表記の数値**: `1.5K`、`2,5 Mio.`、`1,2 mil`、`3億` など。単語は `notation: "compact"` を指定した `Intl.NumberFormat` から取得するのでロケールに従い、黙って捨てられることはありません。
- **あらゆる数字**: アラビア・インド数字、ペルシア数字、デーヴァナーガリー、ベンガル、タイ、全角、その他すべての Unicode の数字。
- **会計の負数**: 括弧、末尾のマイナス、Unicode のマイナス記号。
- **未知の形式**: `detect()` は 1 つの値を読み取り、`"1,234"` のような本当のあいまいさを知らせます。`parseColumn()` は列全体を読み取ります。
- **フォームフィールド**: `normalizeInput()` はキー入力のたびにフィールドを整え、`"1.234,"` のような途中の値も有効に保ちます。

## API

| 関数 | 内容 |
| --- | --- |
| `parse(input, locale?, options?)` | 数値を読み取ります。そのロケールで有効な数値でなければ `NaN` です。 |
| `tryParse(input, locale?, options?)` | `parse` と同様ですが、`{ ok, value, code, message }` を返し、例外は投げません。 |
| `parseCurrency(input, locale?, options?)` | 価格の金額、ISO コード、記号。`toMinorUnits` で整数セントが得られます。 |
| `detect(input, candidates?)` | 未知の 1 つの値の小数点を判定し、確信度とほかの読み方も返します。 |
| `parseColumn(values, candidates?)` | 未知の形式の列を読み取ります。明確なセルがあいまいなセルを決め、外れたセルは `invalid` に並びます。 |
| `isValid(input, locale?, options?)` | `parse` が数値を返す場合に `true` です。 |
| `createParser(locale?, options?)` | 上記の関数を 1 つのロケールに束縛したもの。ロケールは一度だけ解決されます。 |
| `normalizeInput(value, locale?, options?)` | ユーザーが入力中の内容を整え、完了しているかどうかを報告します。 |
| `getLocaleInfo(locale?)` | ロケールの小数点、桁区切り、マイナス、パーセントの記号と数字。 |

オプション: `strict`(理由つきで例外を投げ、正確な区切り文字のみ)、`keepPercent`(`"15%"` は `15`)、`looseGrouping`(桁区切りを任意の位置で許可)。すべてのオプションとエラーコードは [APIリファレンス](https://kwy404.github.io/numberparrot/api.html)にあります。

## ガイド

- [parseFloat がカンマ小数を誤読する理由](https://kwy404.github.io/numberparrot/parsefloat-comma-decimal-separator.html)
- [Intl.NumberFormat の出力を数値に戻す](https://kwy404.github.io/numberparrot/parse-localized-number-javascript.html)
- [通貨文字列と正確なセント](https://kwy404.github.io/numberparrot/parse-currency-string-javascript.html)
- [アラビア数字、ペルシア数字、その他の数字体系](https://kwy404.github.io/numberparrot/arabic-digits-to-number-javascript.html)
- [JavaScript で 1.5K、2.5M、1,5 Mio. をパースする](https://kwy404.github.io/numberparrot/compact-number-abbreviations-javascript.html)

## コントリビュート

Issue とプルリクエストを歓迎します。[CONTRIBUTING.md](https://github.com/kwy404/numberparrot/blob/main/CONTRIBUTING.md) と [CHANGELOG](https://github.com/kwy404/numberparrot/blob/main/CHANGELOG.md) をご覧ください。

## kwy404 のその他のプロジェクト

- [Monsoon](https://kwy404.github.io/monsoon/): ビルド不要のユーティリティファースト CSS
- [Voodoo.js](https://kwy404.github.io/Voodoo.js/): ビルド不要のリアクティブ HTML
- [breakhound](https://kwy404.github.io/breakhound/): JavaScript ライブラリのバグを自動で見つける
- [vueleap](https://kwy404.github.io/vueleap/): Vue 2 のコードを Vue 3 に移行する
- [graphemely](https://kwy404.github.io/graphemely/): 絵文字を含む文字列を安全に切り詰め、分割し、数える
- [edgegoat](https://kwy404.github.io/edgegoat/): 日付、Unicode、数値のエッジケース用テスト入力
- [cookieowl](https://kwy404.github.io/cookieowl/): 同意するまでトラッカーをブロックする Cookie 同意バナー
- [installkite](https://kwy404.github.io/installkite/): Web サイトをインストール可能にし、オフライン対応にする
- [a11ymedic](https://kwy404.github.io/a11ymedic/): 修正方法を説明するアクセシビリティチェッカー
- [fontsketch](https://kwy404.github.io/fontsketch/): 手書き文字をブラウザ上でフォントにする
- [kastor](https://kwy404.github.io/kastor/): 多数のデータベースに対応する TypeScript ORM

## 作者

Alexandre Kohler が作りました([GitHub](https://github.com/kwy404)、[LinkedIn](https://www.linkedin.com/in/alexandre-silva-173687256/))。サイトは [Monsoon](https://kwy404.github.io/monsoon/)、[Voodoo.js](https://kwy404.github.io/Voodoo.js/)、[glyphfox](https://kwy404.github.io/glyphfox/) で構築されており、英語、ポルトガル語、スペイン語、日本語で提供されています。

## ライセンス

[MIT](https://github.com/kwy404/numberparrot/blob/main/LICENSE) © 2026 Alexandre Kohler。オウムのピコと `assets/` 内のアートワークも同じライセンスです。
