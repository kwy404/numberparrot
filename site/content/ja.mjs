// ガイドページとAPIリファレンスの日本語コンテンツ。各 body はプレーンな HTML です。
// site/build.mjs がこれをリファレンス用レイアウトで包み、見出しのアンカーと目次を追加し、
// すべての <pre data-lang> ブロックをハイライト付きのコードフレームに変換します。
// pt.mjs、es.mjs、ja.mjs の翻訳は、同じ構造と同じコードを保っています。
export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** コード例。site/build.mjs がハイライトします。 */
export const code = (text, lang = "ts", title = lang === "sh" ? "ターミナル" : `example.${lang}`) =>
  `<pre data-lang="${lang}" data-title="${esc(title)}"><code>${esc(text.trim())}</code></pre>`;

export const GUIDES = [
  {
    file: "parsefloat-comma-decimal-separator.html",
    nav: "parseFloat とカンマ",
    title: "parseFloat がカンマ小数を誤読する理由",
    description:
      'parseFloat と Number が "1,5" や "1.234,56" をどう扱うか、文字を置き換えても直らない理由、ロケールを使って数値を読み取る方法を解説します。',
    summary: "parseFloat が 1.234,56 に 1.234 を返す理由と、その対処法。",
    body: () => `
<p class="lead"><code>parseFloat</code> は、小数点にカンマを使う数値でも失敗しません。もっとたちの悪いことに、誤った数値を返します。</p>

<h2>parseFloat が実際にしていること</h2>
<p><code>parseFloat</code> は文字列の先頭から、英語式の数値に見える間だけ文字を読み、そこで止まって、それまでに得た値を返します。残りの文字列についてエラーを報告することはありません。</p>
${code(`parseFloat("1,5");           // 1      (「,」で止まる)
parseFloat("1.234,56");      // 1.234  (2 つ目の「.」で止まる)
parseFloat("1'234.56");      // 1      (「'」で止まる)
parseFloat("12,34,567.89");  // 12     (「,」で止まる)
parseFloat("R$ 10,00");      // NaN    (「R」で始まる)`)}
<p class="callout warn">誤った数値は <code>NaN</code> より危険です。<code>1.234</code> はあらゆる <code>isNaN</code> チェックを通り抜け、気づかないうちにデータベース、請求書、グラフに紛れ込みます。</p>

<h2>Number() は厳格ですが、賢くはありません</h2>
${code(`Number("1,5");       // NaN
Number("1.234,56");  // NaN
Number("1 234");     // NaN`)}
<p><code>Number</code> は文字列全体を拒否するので、より安全ですが、それでも理解するのは 1 つの形式だけです。小数点がドットで、桁区切りが一切ない形式です。</p>

<h2>replace(",", ".") では足りない理由</h2>
<p>ネットで最もよく見かける答えは、カンマをドットに置き換えることです。<code>"1,5"</code> には効きますが、それ以外ではすべて壊れます。</p>
<div class="table-wrap"><table>
<thead><tr><th>入力</th><th>意味</th><th><code>Number(s.replace(",", "."))</code></th></tr></thead>
<tbody>
<tr><td><code>1,5</code></td><td>1.5 (de-DE)</td><td class="good">1.5</td></tr>
<tr><td><code>1.234,56</code></td><td>1234.56 (pt-BR)</td><td class="bad">NaN</td></tr>
<tr><td><code>1,234</code></td><td>1234 (en-US)</td><td class="bad">1.234</td></tr>
<tr><td><code>1 234,56</code></td><td>1234.56 (fr-FR)</td><td class="bad">NaN</td></tr>
<tr><td><code>R$ 10,00</code></td><td>10 (pt-BR)</td><td class="bad">NaN</td></tr>
</tbody></table></div>
<p>先にすべてのドットを取り除く方法(<code>s.replace(/\\./g, "").replace(",", ".")</code>)は、ブラジルの入力は直りますが、ドットが小数点である英語の入力を黙って壊します。すべてのロケールで正しくなる文字の置き換えは存在しません。<code>.</code> と <code>,</code> の意味は、数値を書いた人によって変わるからです。</p>


<h2>解決策</h2>
<p>数値が書かれたロケールでパースします。numberparrot は区切り文字を <code>Intl.NumberFormat</code> から取得し、文字列全体を検証します。</p>
${code(`import { parse } from "numberparrot";

parse("1,5", "pt-BR");           // 1.5
parse("1.234,56", "pt-BR");      // 1234.56
parse("1'234.56", "de-CH");      // 1234.56
parse("12,34,567.89", "en-IN");  // 1234567.89

// strict モードは NaN を返す代わりに、理由つきで例外を投げる
parse("1,23", "en-US", { strict: true }); // NumberParseError: INVALID_GROUPING`)}

<h2>比較</h2>
<div class="table-wrap"><table>
<thead><tr><th>入力</th><th>ロケール</th><th>parseFloat</th><th>Number</th><th>numberparrot</th></tr></thead>
<tbody>
<tr><td><code>1,5</code></td><td>pt-BR</td><td class="bad">1</td><td class="bad">NaN</td><td class="good">1.5</td></tr>
<tr><td><code>1.234,56</code></td><td>de-DE</td><td class="bad">1.234</td><td class="bad">NaN</td><td class="good">1234.56</td></tr>
<tr><td><code>1 234,56</code></td><td>fr-FR</td><td class="bad">1</td><td class="bad">NaN</td><td class="good">1234.56</td></tr>
<tr><td><code>-1.234,56</code></td><td>it-IT</td><td class="bad">-1.234</td><td class="bad">NaN</td><td class="good">-1234.56</td></tr>
</tbody></table></div>

<h2>ロケールが分からないとき</h2>
<p>貼り付けられた値には、<code>detect()</code> が文字列そのものから小数点を判定し、確信が持てないときはそう伝えます。CSV の列全体には、<code>parseColumn()</code> が、明確なセルにあいまいなセルの読み方を決めさせます。</p>
${code(`import { detect, parseColumn } from "numberparrot";

detect("1.234,56").value;  // 1234.56, 確信度 0.95
detect("1,234");           // ambiguous: true, alternatives [1234, 1.234]

parseColumn(["1,234", "12,5", "1.000,00"]).values;
// [1.234, 12.5, 1000]: "12,5" からカンマが小数点だと分かる`)}

<h2>フォームフィールドで</h2>
<p><code>tryParse</code> は例外を投げず、値が拒否された理由も返すので、検証メッセージに便利です。</p>
${code(`import { createParser } from "numberparrot";

const local = createParser(navigator.language); // 例: "pt-BR"
input.addEventListener("change", () => {
  const result = local.tryParse(input.value);
  input.setCustomValidity(result.ok ? "" : \`ここでは数値ではありません: \${result.message}\`);
});`)}
`,
  },
  {
    file: "parse-localized-number-javascript.html",
    nav: "Intl の出力を読む",
    title: "Intl.NumberFormat の出力を数値に戻す",
    description:
      "Intl.NumberFormat は任意のロケールで数値を書き出せますが、読み戻すことはできません。何が難しいのか、numberparrot が同じ Intl データでどう実現しているのかを解説します。",
    summary: "toLocaleString と Intl.NumberFormat が書き出したものを読み戻す。",
    body: () => `
<p class="lead"><code>toLocaleString()</code> と <code>Intl.NumberFormat</code> は、任意のロケールで数値を書き出せます。しかし、それを読み戻せる組み込み機能はありません。</p>

<h2>壊れたラウンドトリップ</h2>
${code(`const text = (1234567.891).toLocaleString("fr-FR"); // "1 234 567,891"
parseFloat(text); // 1
Number(text);     // NaN`)}

<h2>手軽な正規表現が実際のロケールに耐えられない理由</h2>
<p>よくある回避策は、<code>formatToParts</code> で <code>Intl.NumberFormat</code> から桁区切りと小数点の文字を取得し、それを置き換えるものです。考え方は正しいのですが、細部でつまずきます。</p>
<ul>
<li><strong>見えない文字。</strong> fr-FR は狭いノーブレークスペース(U+202F)で、ru-RU と sv-SE はノーブレークスペース(U+00A0)で桁を区切ります。ユーザーが入力するのは普通のスペースです。Intl の文字から作った正規表現は、人が入力するものと一致しません。</li>
<li><strong>アポストロフィ。</strong> de-CH はアポストロフィで桁を区切り、ICU のバージョンによって <code>'</code> または右シングルクォーテーションマークで出力されます。</li>
<li><strong>インド式の桁区切り。</strong> en-IN と hi-IN は <code>12,34,567.89</code> と書きます。最初の 3 桁のあとは 2 桁ごとのグループです。</li>
<li><strong>ほかの数字。</strong> ar-EG は <code>٫</code> と <code>٬</code> の区切りでアラビア・インド数字を出力し、fa-IR はペルシア数字を出力します。さらに Intl はマイナス記号の前後に見えない双方向制御文字を挿入します。</li>
<li><strong>符号。</strong> sv-SE はハイフンではなくマイナス記号 U+2212 を出力します。会計形式では括弧を使います。</li>
</ul>

<h2>解決策</h2>
<p>numberparrot はロケールごとに一度だけ <code>formatToParts</code> の処理を行い、結果をキャッシュして、上記のすべてのケースを扱います。</p>
${code(`import { parse } from "numberparrot";

const locales = ["fr-FR", "de-CH", "en-IN", "ar-EG", "sv-SE", "ja-JP"];
for (const locale of locales) {
  const text = new Intl.NumberFormat(locale).format(-1234567.891);
  console.log(locale, text, parse(text, locale)); // 常に -1234567.891
}`)}
<p>テストスイートは、10 進数、指数、パーセント、通貨、会計の各スタイルで、17 ロケールと 80 以上の値についてこのラウンドトリップを実行します。</p>

<h2>ラウンドトリップの保証</h2>
<p>十分な有効桁数(17)で出力された値は、パースすると、まったく同じ JavaScript の数値に戻ります。テストスイートは、10 進数、指数、パーセント、通貨、会計の各スタイルで、17 ロケールについてこれを確認します。</p>
${code(`const nf = new Intl.NumberFormat("fr-FR", { maximumSignificantDigits: 17 });
const value = 0.1 + 0.2;
parse(nf.format(value), "fr-FR") === value; // true`)}

<h2>数字体系と拡張</h2>
${code(`parse(new Intl.NumberFormat("th-TH-u-nu-thai").format(1234.5), "th-TH-u-nu-thai"); // 1234.5
parse(new Intl.NumberFormat("hi-IN-u-nu-deva").format(1234.5), "hi-IN-u-nu-deva"); // 1234.5`)}

<h2>ロケールデータを確認する</h2>
${code(`import { getLocaleInfo } from "numberparrot";

getLocaleInfo("de-CH");
// { locale: "de-CH", decimal: ".", group: "'", minusSign: "-",
//   percentSign: "%", exponent: "E", digits: "0123456789", numberingSystem: "latn" }`)}

<h2>多数の値を高速にパースする</h2>
${code(`import { createParser } from "numberparrot";

const sv = createParser("sv-SE");
rows.map((row) => sv.parse(row.amount));`)}
`,
  },
  {
    file: "parse-currency-string-javascript.html",
    nav: "通貨文字列",
    title: "通貨文字列と正確なセント",
    description:
      '"R$ 1.234,56" や "($1,234.56)" のような価格から金額と ISO コードを取り出し、お金には整数の最小通貨単位を使う方法を解説します。',
    summary: "R$ 1.234,56、€、₹ の文字列から金額と ISO コードを取り出す。",
    body: () => `
<p class="lead">価格には、記号、コード、スペース、括弧が付いてきます。金額と通貨を安全に取り出す方法を紹介します。</p>

<h2>うまくいかない方法: 数字以外をすべて取り除く</h2>
${code(`const toNumber = (s) => parseFloat(s.replace(/[^0-9.-]/g, ""));

toNumber("$1,234.56");     // 1234.56   問題なし
toNumber("R$ 1.234,56");   // 1.23456   誤り
toNumber("1 234,56 €");    // 123456    誤り
toNumber("($1,234.56)");   // 1234.56   符号が誤り`)}
<p>この正規表現には、<code>.</code> と <code>,</code> が小数点なのか桁区切りなのかが分からず、会計用の括弧を捨ててしまい、通貨も失われます。</p>

<h2>解決策: parseCurrency</h2>
${code(`import { parseCurrency } from "numberparrot";

parseCurrency("R$ 1.234,56", "pt-BR");
// { amount: 1234.56, currency: "BRL", symbol: "R$", fractionDigits: 2 }

parseCurrency("1 234,56 €", "fr-FR");    // { amount: 1234.56, currency: "EUR", ... }
parseCurrency("₹12,34,567.89", "en-IN"); // { amount: 1234567.89, currency: "INR", ... }
parseCurrency("CHF 1'234.50", "de-CH");  // { amount: 1234.5, currency: "CHF", ... }
parseCurrency("($1,234.56)", "en-US");   // { amount: -1234.56, currency: "USD", ... }
parseCurrency("1.234,56 EUR", "de-DE");  // ISO コードも使える`)}
<p>記号はそのロケールの <code>Intl</code> で解決されるので、同じ <code>$</code> が en-US では USD、en-CA では CAD、es-MX では MXN になります。未知の通貨テキストは <code>currency: null</code> になり、strict モードではエラーになります。</p>

<h2>お金には正確なセントを</h2>
<p>セントを得るために浮動小数点数に 100 を掛けてはいけません。<code>0.29 * 100</code> は <code>28.999999999999996</code> になります。代わりに最小通貨単位を求めてください。numberparrot は小数の桁を文字列として移動します。</p>
${code(`parseCurrency("0,29", "pt-BR", { toMinorUnits: true }).amount;    // 29
parseCurrency("R$ 19,99", "pt-BR", { toMinorUnits: true }).amount; // 1999
parseCurrency("¥1,235", "ja-JP", { toMinorUnits: true }).amount;   // 1235 (JPY に最小単位はない)
parseCurrency("$1.005", "en-US", { toMinorUnits: true, strict: true });
// PRECISION_LOSS を投げる: USD の小数は 2 桁`)}

<h2>既定の通貨</h2>
${code(`parseCurrency("12,50", "pt-BR", { currency: "BRL" });
// { amount: 12.5, currency: "BRL", symbol: null, fractionDigits: 2 }`)}
`,
  },
  {
    file: "arabic-digits-to-number-javascript.html",
    nav: "ほかの数字体系",
    title: "アラビア数字、ペルシア数字、その他の数字体系",
    description:
      "numberparrot が、アラビア・インド数字、ペルシア数字、デーヴァナーガリー、タイ、全角の数字と、アラビア語の小数点・桁区切りをどう読み取るかを解説します。",
    summary: "١٬٢٣٤٫٥٦ や ۱۲۳٫۴۵ を実際の数値に変換する。",
    body: () => `
<p class="lead">アラビア・インド数字とペルシア数字は、れっきとした数字であり、<code>Intl.NumberFormat</code> は ar-EG や fa-IR のようなロケールで、これらを標準で出力します。JavaScript はそれを読み戻せません。</p>

<h2>問題</h2>
${code(`const text = new Intl.NumberFormat("ar-EG").format(1234.56); // "١٬٢٣٤٫٥٦"
Number(text);     // NaN
parseFloat(text); // NaN
Number("١٢٣");    // NaN`)}

<h2>よくある小技とその穴</h2>
<p>よくあるスニペットは、文字コードを使って各数字を変換します。</p>
${code(`const toLatin = (s) =>
  s.replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x0660)
   .replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x06f0);

Number(toLatin("١٢٣"));        // 123, 問題なし
Number(toLatin("١٬٢٣٤٫٥٦"));   // NaN: ٬ と ٫ が残っている`)}
<p>さらに、アラビア語の小数点 <code>٫</code>(U+066B)、アラビア語の千の区切り <code>٬</code>(U+066C)、Intl がマイナス記号の前後に置く見えない双方向制御文字、アラビア語のパーセント記号 <code>٪</code>、そしてデーヴァナーガリー、ベンガル、タイ、全角などその他すべての文字体系も扱えません。</p>

<h2>解決策</h2>
${code(`import { parse } from "numberparrot";

parse("١٬٢٣٤٫٥٦", "ar-EG");      // 1234.56
parse("۱۲۳٫۴۵", "fa-IR");         // 123.45
parse("١٥٪", "ar-EG");            // 0.15
parse("१२,३४,५६७.८९", "hi-IN");   // 1234567.89 (デーヴァナーガリー)
parse("๑,๒๓๔.๕", "th-TH");       // 1234.5 (タイ)
parse("১,২৩৪.৫", "bn-BD");        // 1234.5 (ベンガル)
parse("１２３４．５", "ja-JP");    // 1234.5 (全角)`)}
<p>渡すロケールにかかわらず、Unicode のすべての 10 進数字に対応します。複数の文字体系が混在したテキストも扱えます。<code>parse("١٢٣", "en-US")</code> は <code>123</code> です。</p>

<h2>ユーザーの入力中に正規化する</h2>
${code(`import { normalizeInput } from "numberparrot";

normalizeInput("١٢٫٥", "ar-EG");
// { text: "12٫5", value: 12.5, valid: true, complete: true }`)}
`,
  },
  {
    file: "compact-number-abbreviations-javascript.html",
    nav: "1.5K と 2,5 Mio.",
    title: "JavaScript で 1.5K、2.5M、1,5 Mio. をパースする",
    description:
      "1.5K、2.5M、2,5 Mio.、3億 のような短縮表記の数値を、各ロケールの単語を使って実際の数値に変換します。k や m の正規表現が破綻する理由も解説します。",
    summary: "1.5K、2,5 Mio.、3億 を、あらゆるロケールで実際の数値に変換する。",
    body: () => `
<p class="lead"><code>Intl.NumberFormat</code> は、コンパクト表記で 1500 を <code>1.5K</code> と出力します。そのテキストを 1500 に戻すのは自分でやるしかなく、多くのコードは 1.5 だけを残して K を黙って捨てています。</p>

<h2>接尾辞があるときの parseFloat</h2>
${code(`parseFloat("1.5K");    // 1.5   (K は無視される)
parseFloat("2,5 Mio."); // 2     (カンマで止まる)
Number("1.5K");        // NaN`)}
<p class="callout warn">誤った数値は <code>NaN</code> より悪質です。データでは 1,500 のところに 1.5 と表示されるグラフは、誰かが読むまでは問題なく見えます。</p>

<h2>k、m、b の対応表では足りない理由</h2>
<p>よくある解決策は、<code>k</code>、<code>m</code>、<code>b</code> から 10 の累乗への小さな対応表です。英語ではうまくいきますが、それ以外ではどこでも破綻します。言語ごとに独自の短縮表記があり、同じ文字が別の意味を持つことがあるからです。</p>
<div class="table-wrap"><table>
<thead><tr><th>テキスト</th><th>ロケール</th><th>意味</th></tr></thead>
<tbody>
<tr><td><code>1.5K</code></td><td>en-US</td><td>1500</td></tr>
<tr><td><code>2,5 Mio.</code></td><td>de-DE</td><td>2500000</td></tr>
<tr><td><code>1,5 mil</code></td><td>es-ES, pt-BR</td><td>1500</td></tr>
<tr><td><code>1,5 M</code></td><td>es-ES</td><td>1500000</td></tr>
<tr><td><code>1,5 mi</code></td><td>pt-BR</td><td>1500000</td></tr>
<tr><td><code>1.5万</code></td><td>ja-JP</td><td>15000</td></tr>
</tbody></table></div>
<p>文字をキーにした対応表では <code>mi</code> は何にも一致せず、スペイン語の <code>M</code> が百万と読めるのはたまたまです。日本語は 3 桁ではなく 1 万(<code>万</code>)ごとに桁をまとめるので、10 の累乗そのものが違います。</p>

<h2>解決策</h2>
<p>数値が書かれたロケールを渡してください。numberparrot はそのロケールの短縮表記を <code>Intl.NumberFormat</code> 自体から読み取るので、最新に保つべき一覧はありません。また、数字を文字列として掛け算するので、浮動小数点の誤差も出ません。</p>
${code(`import { parse } from "numberparrot";

parse("1.5K", "en-US");        // 1500
parse("1.15B", "en-US");       // 1150000000
parse("2,5 Mio.", "de-DE");    // 2500000
parse("1,5 mil", "pt-BR");     // 1500
parse("1.5万", "ja-JP");        // 15000
parse("1.5k", "en-US");        // 1500 (大文字小文字不問、読み方が 1 つに絞れる場合)`)}

<h2>通貨、列、未知のロケール</h2>
<p>短縮表記は、通貨の隣、<code>detect</code>、そして <code>parseColumn</code> でも使えます。<code>parseColumn</code> では、どの候補ロケールの単語も対象になります。</p>
${code(`import { parseCurrency, detect, parseColumn } from "numberparrot";

parseCurrency("$1.5K", "en-US");
// { amount: 1500, currency: "USD", symbol: "$", fractionDigits: 2 }

detect("1,5 Mio.").value;                       // 1500000
parseColumn(["1,5 Mio.", "2 Mrd."]).values;     // [1500000, 2000000000]`)}

<h2>strict モード</h2>
<p>strict モードでは、そのロケールの正確な短縮表記だけが、Intl が出力するとおりの大文字小文字で受け付けられます。それ以外は例外になるので、小文字の <code>k</code> や別の言語の単語が推測されることはありません。</p>
${code(`parse("1.5K", "en-US", { strict: true });  // 1500
parse("1.5k", "en-US", { strict: true });  // UNKNOWN_CURRENCY を投げる`)}

<h2>保証すること</h2>
<p>テストスイートは、17 ロケールで <code>notation: "compact"</code> の short と long の両方で値を書き出し、パースし直します。結果は正確な値か <code>NaN</code> のどちらかで、別の数値になることはありません。</p>
`,
  },
];

export { API } from "./ja-api.mjs";
