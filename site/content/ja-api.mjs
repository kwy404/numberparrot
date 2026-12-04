// APIリファレンス(エクスポートごとに1項目)。api.html とホームページで使われます。
// 翻訳は、このファイルの隣にある pt.mjs、es.mjs、ja.mjs にあります。

const opt = (rows) => `<div class="table-wrap"><table>
<thead><tr><th>オプション</th><th>型</th><th>既定値</th><th>説明</th></tr></thead>
<tbody>
${rows.map(([name, type, def, text]) => `<tr><td><code>${name}</code></td><td><code>${type}</code></td><td>${def}</td><td>${text}</td></tr>`).join("\n")}
</tbody></table></div>`;

export const API = [
  {
    id: "parse",
    name: "parse",
    signature: "parse(input, locale?, options?): number",
    summary: "ロケールで書かれた数値を読み取ります。そのロケールで有効な数値でなければ NaN です。",
    example: `import { parse } from "numberparrot";

parse("1.234,56", "pt-BR");      // 1234.56
parse("1'234.56", "de-CH");      // 1234.56
parse("12,34,567.89", "en-IN");  // 1234567.89
parse("(1.234,56)", "de-DE");    // -1234.56
parse("15%", "en-US");           // 0.15
parse("1.234,56", "en-US");      // NaN, en-US の数値ではない`,
    body: () => `
<p><code>number</code> を返します。<code>input</code> がそのロケールで有効な数値でなければ <code>NaN</code> です。数値が渡された場合はそのまま返します。ロケールは BCP 47 タグ(<code>"pt-BR"</code>)、タグのリスト、または省略して実行環境の既定値を使います。</p>
${opt([
  ["strict", "boolean", "<code>false</code>", "<code>NaN</code> を返す代わりに <code>NumberParseError</code> を投げます。ロケール固有の区切り文字と認識された通貨だけを受け付け、小数点の両側に数字が必要です。"],
  ["keepPercent", "boolean", "<code>false</code>", "<code>\"15%\"</code> に対して <code>0.15</code> ではなく <code>15</code> を返します。"],
  ["looseGrouping", "boolean", "<code>false</code>", "桁区切りを任意の位置で受け付けます(<code>\"1,23,4\"</code>)。既定では、千の区切り、またはインドのラクとクロールの区切りの位置にある必要があります。"],
])}
<p>ロケール固有の形式に加えて、既定の寛容モードでは次のものも受け付けます。桁区切りとしての任意の空白(U+00A0 と U+202F を含む)またはアポストロフィ、桁区切りとしての <code>.</code> と <code>,</code> のもう一方、先頭(<code>.5</code>)または末尾(<code>5.</code>)の小数点、前後どちらにある符号と通貨、指数(<code>E</code>、<code>e</code>、<code>×10^</code>)、<code>∞</code>、<code>1.5K</code> や <code>2,5 Mio.</code> のような短縮表記(そのロケールの <code>Intl</code> から取得)、そして任意の文字体系の数字です。</p>`,
  },
  {
    id: "try-parse",
    name: "tryParse",
    signature: "tryParse(input, locale?, options?): ParseResult",
    summary: "parse と同様ですが、値が拒否された理由も返します。例外は投げません。",
    example: `import { tryParse } from "numberparrot";

tryParse("1.234,56", "pt-BR");
// { ok: true, value: 1234.56, code: null, message: null }

tryParse("1,23", "en-US");
// { ok: false, value: NaN, code: "INVALID_GROUPING",
//   message: "Group separators are in the wrong places" }`,
    body: () => `
<p><code>parse</code> と同じ引数とオプションを受け取り、<code>{ ok, value, code, message }</code> を返します。<code>ok</code> が false のとき、<code>value</code> は <code>NaN</code> で、<code>code</code> と <code>message</code> は <code>NumberParseError</code> が持つものと同じです。そのため、フォームでは strict モードや <code>try</code> を使わずに、正確なメッセージを表示できます。</p>`,
  },
  {
    id: "parse-currency",
    name: "parseCurrency",
    signature: "parseCurrency(input, locale?, options?): CurrencyResult",
    summary: "価格から金額、ISO コード、記号を取り出します。指定すれば正確な整数セントも得られます。",
    example: `import { parseCurrency } from "numberparrot";

parseCurrency("R$ 1.234,56", "pt-BR");
// { amount: 1234.56, currency: "BRL", symbol: "R$", fractionDigits: 2 }

parseCurrency("1 234,56 €", "fr-FR").currency;  // "EUR"
parseCurrency("($1,234.56)", "en-US").amount;   // -1234.56
parseCurrency("R$ 19,99", "pt-BR", { toMinorUnits: true }).amount; // 1999`,
    body: () => `
<p><code>{ amount, currency, symbol, fractionDigits }</code> を返します。</p>
<ul>
<li><code>amount</code>: 数値、または <code>toMinorUnits</code> 指定時は整数の最小通貨単位。無効なら <code>NaN</code>。</li>
<li><code>currency</code>: ISO 4217 コード。見つからない、または認識できない場合は <code>null</code>。</li>
<li><code>symbol</code>: 書かれていた通貨の表記(正規化済み)。ない場合は <code>null</code>。</li>
<li><code>fractionDigits</code>: 通貨の最小単位の桁数(USD は 2、JPY は 0、BHD は 3)。不明な場合は <code>null</code>。</li>
</ul>
${opt([
  ["toMinorUnits", "boolean", "<code>false</code>", "最小通貨単位の整数を返します。小数の桁を文字列として計算します。"],
  ["currency", "string", "なし", "通貨が書かれていないときに仮定する ISO コード。<code>strict</code> モードで異なる通貨が書かれていると <code>CURRENCY_MISMATCH</code> を投げます。"],
  ["strict", "boolean", "<code>false</code>", "<code>parse</code> と同じです。未知の通貨は <code>UNKNOWN_CURRENCY</code>、丸めが必要な場合は <code>PRECISION_LOSS</code> を投げます。"],
  ["looseGrouping", "boolean", "<code>false</code>", "<code>parse</code> と同じです。"],
])}
<p>記号はそのロケールの <code>Intl</code> で解決されるので、同じ <code>$</code> が en-US では USD、en-CA では CAD、es-MX では MXN になります。</p>`,
  },
  {
    id: "detect",
    name: "detect",
    signature: "detect(input, candidates?): DetectResult",
    summary: "未知の文字列の小数点を判定し、確信が持てないときはそう伝えます。",
    example: `import { detect } from "numberparrot";

detect("1.234,56");
// { value: 1234.56, decimal: ",", group: ".", ambiguous: false, confidence: 0.95, ... }

detect("1,234");
// { value: 1234, ambiguous: true, confidence: 0.5, alternatives: [1234, 1.234], ... }`,
    body: () => `
<p>数値文字列がどのように書かれたかを推測します。<code>candidates</code> の既定値は <code>DEFAULT_CANDIDATES</code>(一般的な 23 ロケール、先頭は <code>en-US</code>)で、同点の場合はこの順序が優先されます。</p>
<div class="table-wrap"><table>
<thead><tr><th>フィールド</th><th>型</th><th>説明</th></tr></thead>
<tbody>
<tr><td><code>value</code></td><td><code>number</code></td><td>最有力の読み取り結果。どの慣習でも数値でない場合は <code>NaN</code>。</td></tr>
<tr><td><code>decimal</code></td><td><code>string | null</code></td><td>見つかった、または仮定した小数点。</td></tr>
<tr><td><code>group</code></td><td><code>string | null</code></td><td>見つかった、または仮定した桁区切り。</td></tr>
<tr><td><code>ambiguous</code></td><td><code>boolean</code></td><td>ロケールによって文字列が 2 つの異なる数値を意味する場合に true。</td></tr>
<tr><td><code>confidence</code></td><td><code>number</code></td><td>0 から 1。<code>1</code> は読み方が 1 つしかないこと、<code>0.5</code> は五分五分であることを示します。</td></tr>
<tr><td><code>reason</code></td><td><code>string</code></td><td>短い英語の説明。</td></tr>
<tr><td><code>locales</code></td><td><code>string[]</code></td><td>文字列を <code>value</code> と読んだ候補。一致度の高い順。</td></tr>
<tr><td><code>alternatives</code></td><td><code>number[]</code></td><td>すべての異なる読み方。先頭は <code>value</code>。</td></tr>
</tbody></table></div>
<p><a href="./#board">ホームページ</a>のワールドボードを判定モードに切り替えると、39 ロケールでの文字列のすべての読み方を確認できます。</p>`,
  },
  {
    id: "parse-column",
    name: "parseColumn",
    signature: "parseColumn(values, candidates?): ColumnResult",
    summary: "未知の形式の列全体を読み取ります。明確なセルがあいまいなセルを決定します。",
    example: `import { parseColumn } from "numberparrot";

parseColumn(["1,234", "12,5", "1.000,00"]);
// { values: [1.234, 12.5, 1000], locale: "pt-BR", decimal: ",",
//   ambiguous: false, confidence: 0.93, invalid: [], reason: ... }

parseColumn(["1,5", "2,25", "3.75"]).invalid; // [2]: 1 つだけ形式が違う`,
    body: () => `
<p>単独の <code>"1,234"</code> はあいまいですが、列がそうなることはまれです。<code>parseColumn</code> は各セルに <code>detect</code> を実行し、あいまいでないセルに小数点を投票させ、それを書く最初の候補ロケールを選び、すべてのセルをそのロケールで読み取ります。<code>candidates</code> は <code>detect</code> と同じ働きです。</p>
<div class="table-wrap"><table>
<thead><tr><th>フィールド</th><th>型</th><th>説明</th></tr></thead>
<tbody>
<tr><td><code>values</code></td><td><code>number[]</code></td><td>セルごとに 1 つの数値。空白のセルと形式に合わないセルは <code>NaN</code>。</td></tr>
<tr><td><code>locale</code></td><td><code>string | null</code></td><td>すべてのセルに使われた候補。数値のセルがなければ <code>null</code>。</td></tr>
<tr><td><code>decimal</code></td><td><code>string | null</code></td><td>列に選ばれた小数点。</td></tr>
<tr><td><code>ambiguous</code></td><td><code>boolean</code></td><td>形式を決められるセルがなく、候補の順序で決まった場合に true。</td></tr>
<tr><td><code>confidence</code></td><td><code>number</code></td><td>0 から 1。セルの意見が割れる、または形式に合わない場合は低くなります。</td></tr>
<tr><td><code>reason</code></td><td><code>string</code></td><td>決め手になったセルを示す短い英語の説明。</td></tr>
<tr><td><code>invalid</code></td><td><code>number[]</code></td><td>選ばれた形式で数値にならない、空白でないセルのインデックス。</td></tr>
</tbody></table></div>
<p><a href="./">ホームページ</a>上部のボックスに列を貼り付けて試せます。</p>`,
  },
  {
    id: "is-valid",
    name: "isValid",
    signature: "isValid(input, locale?, options?): boolean",
    summary: "parse が数値を返す場合に true。例外は投げません。",
    example: `import { isValid } from "numberparrot";

isValid("1.234,56", "pt-BR");                 // true
isValid("1,23", "en-US");                     // false, 桁区切りの位置が不正
isValid("1,23", "en-US", { strict: true });   // false, 例外なし`,
    body: () => `
<p><code>parse</code> が数値を返す場合に <code>true</code> です。<code>strict: true</code> でも例外は投げません。</p>`,
  },
  {
    id: "create-parser",
    name: "createParser",
    signature: "createParser(locale?, options?): Parser",
    summary: "ロケールを一度だけ解決し、それに束縛されたすべての関数を取得します。",
    example: `import { createParser } from "numberparrot";

const brl = createParser("pt-BR");
["1.234,56", "R$ 10,00", "(5,25)"].map(brl.parse); // [1234.56, 10, -5.25]
brl.info.decimal; // ","`,
    body: () => `
<p>ロケールを一度だけ解決し、それに束縛された <code>{ info, parse, tryParse, isValid, parseCurrency, normalizeInput }</code> を返します。CSV ファイルの全行など、多数の値をパースするときに最速の方法です。</p>`,
  },
  {
    id: "normalize-input",
    name: "normalizeInput",
    signature: "normalizeInput(value, locale?, options?): InputState",
    summary: "キー入力のたびにフォームフィールドを整え、途中の値も有効に保ちます。",
    example: `import { normalizeInput } from "numberparrot";

normalizeInput("1.234,", "pt-BR");
// { text: "1.234,", value: 1234, valid: true, complete: false }

normalizeInput("١٢٫٥", "ar-EG");
// { text: "12٫5", value: 12.5, valid: true, complete: true }`,
    body: () => `
<p>フォームフィールド向けに <code>{ text, value, valid, complete }</code> を返します。<code>text</code> は整えられたフィールドのテキストで、<code>complete</code> は、小数点の直後など、ユーザーがまだ入力中の間は <code>false</code> です。オプション: <code>maxFractionDigits</code>(余分な小数桁を削除)と <code>allowNegative</code>(既定値は <code>true</code>)。</p>`,
  },
  {
    id: "get-locale-info",
    name: "getLocaleInfo",
    signature: "getLocaleInfo(locale?): LocaleInfo",
    summary: "numberparrot がロケールに使う記号を、Intl から直接取得します。",
    example: `import { getLocaleInfo } from "numberparrot";

getLocaleInfo("de-CH");
// { locale: "de-CH", decimal: ".", group: "'", minusSign: "-",
//   percentSign: "%", exponent: "E", digits: "0123456789", numberingSystem: "latn" }`,
    body: () => `
<p><code>{ locale, numberingSystem, decimal, group, minusSign, plusSign, percentSign, exponent, digits }</code> を返します。<code>Intl.NumberFormat#formatToParts()</code> から一度だけ読み取られ、キャッシュされます。すべてのドキュメントページにあるロケール選択は、これを基に作られています。</p>`,
  },
  {
    id: "number-parse-error",
    name: "NumberParseError",
    signature: "class NumberParseError extends Error",
    summary: "strict モードで投げられ、機械可読なコードを持ちます。",
    example: `import { parse, NumberParseError } from "numberparrot";

try {
  parse("1,23", "en-US", { strict: true });
} catch (error) {
  if (error instanceof NumberParseError) console.log(error.code); // "INVALID_GROUPING"
}`,
    body: () => `
<p><code>strict</code> モードで投げられます。<code>code</code>、<code>input</code>、<code>locale</code> を持ちます。</p>
<div class="table-wrap"><table>
<thead><tr><th>コード</th><th>意味</th></tr></thead>
<tbody>
<tr><td><code>EMPTY</code></td><td>入力が空、または空白のみです。</td></tr>
<tr><td><code>NOT_A_STRING</code></td><td>入力が文字列でも数値でもありません。</td></tr>
<tr><td><code>NO_DIGITS</code></td><td>入力に数字が含まれていません。</td></tr>
<tr><td><code>INVALID_CHARACTER</code></td><td>数値の中に予期しない文字があります。</td></tr>
<tr><td><code>INVALID_SEPARATOR</code></td><td>区切り文字がそのロケールで無効(strict モード)、または連続しています。</td></tr>
<tr><td><code>MULTIPLE_DECIMALS</code></td><td>小数点が複数あります。</td></tr>
<tr><td><code>MIXED_GROUPS</code></td><td>1 つの数値に 2 種類の桁区切りがあります。</td></tr>
<tr><td><code>INVALID_GROUPING</code></td><td>en-US の <code>1,23</code> のように、桁区切りの位置が正しくありません。</td></tr>
<tr><td><code>INVALID_SIGN</code></td><td>符号や括弧が重複、または競合しています。</td></tr>
<tr><td><code>INVALID_AFFIX</code></td><td>数値の前後に、符号、パーセント、通貨以外のテキストがあります。</td></tr>
<tr><td><code>UNKNOWN_CURRENCY</code></td><td>strict モードで、識別できない通貨が見つかりました。</td></tr>
<tr><td><code>CURRENCY_MISMATCH</code></td><td>書かれていた通貨が <code>currency</code> オプションと異なります。</td></tr>
<tr><td><code>PRECISION_LOSS</code></td><td>最小通貨単位への変換に丸めが必要です(strict モード)。</td></tr>
<tr><td><code>OUT_OF_RANGE</code></td><td>値が有限でない、または整数が必要な箇所で安全な整数ではありません。</td></tr>
</tbody></table></div>`,
  },
];
