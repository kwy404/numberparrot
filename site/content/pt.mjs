// Conteúdo em português (Brasil) dos guias e da referência da API. Cada body é HTML puro;
// site/build.mjs o envolve no layout de referência, adiciona âncoras nos títulos e um
// índice, e transforma cada bloco <pre data-lang> em um quadro de código com destaque.
// Esta tradução mantém a mesma estrutura e o mesmo código de en.mjs.
export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Um exemplo de código, destacado por site/build.mjs. */
export const code = (text, lang = "ts", title = lang === "sh" ? "Terminal" : `example.${lang}`) =>
  `<pre data-lang="${lang}" data-title="${esc(title)}"><code>${esc(text.trim())}</code></pre>`;

export const GUIDES = [
  {
    file: "parsefloat-comma-decimal-separator.html",
    nav: "parseFloat e vírgulas",
    title: "Por que o parseFloat lê errado decimais com vírgula",
    description:
      'O que o parseFloat e o Number fazem com "1,5" e "1.234,56", por que trocar caracteres não resolve e como ler um número com o seu locale.',
    summary: "Por que o parseFloat retorna 1.234 para 1.234,56, e a solução.",
    body: () => `
<p class="lead">O <code>parseFloat</code> não falha com números escritos com vírgula decimal. Ele faz algo pior: retorna um número errado.</p>

<h2>O que o parseFloat realmente faz</h2>
<p>O <code>parseFloat</code> lê caracteres desde o início do texto enquanto eles parecem um número em inglês, então para e retorna o que tiver. Ele nunca avisa de erro sobre o resto do texto.</p>
${code(`parseFloat("1,5");           // 1      (para na ",")
parseFloat("1.234,56");      // 1.234  (para no segundo ".")
parseFloat("1'234.56");      // 1      (para no "'")
parseFloat("12,34,567.89");  // 12     (para na ",")
parseFloat("R$ 10,00");      // NaN    (começa com "R")`)}
<p class="callout warn">Um número errado é mais perigoso que <code>NaN</code>: o <code>1.234</code> passa por qualquer verificação com <code>isNaN</code> e vai parar em silêncio no seu banco de dados, fatura ou gráfico.</p>

<h2>O Number() é mais rígido, mas não mais esperto</h2>
${code(`Number("1,5");       // NaN
Number("1.234,56");  // NaN
Number("1 234");     // NaN`)}
<p>O <code>Number</code> rejeita o texto inteiro, o que é mais seguro, mas ainda entende só um formato: ponto como separador decimal e nenhum agrupamento.</p>

<h2>Por que replace(",", ".") não basta</h2>
<p>A resposta mais comum na internet é trocar a vírgula por ponto. Funciona para <code>"1,5"</code> e quebra em todo o resto:</p>
<div class="table-wrap"><table>
<thead><tr><th>Entrada</th><th>Significado</th><th><code>Number(s.replace(",", "."))</code></th></tr></thead>
<tbody>
<tr><td><code>1,5</code></td><td>1.5 (de-DE)</td><td class="good">1.5</td></tr>
<tr><td><code>1.234,56</code></td><td>1234.56 (pt-BR)</td><td class="bad">NaN</td></tr>
<tr><td><code>1,234</code></td><td>1234 (en-US)</td><td class="bad">1.234</td></tr>
<tr><td><code>1 234,56</code></td><td>1234.56 (fr-FR)</td><td class="bad">NaN</td></tr>
<tr><td><code>R$ 10,00</code></td><td>10 (pt-BR)</td><td class="bad">NaN</td></tr>
</tbody></table></div>
<p>Remover todos os pontos antes (<code>s.replace(/\\./g, "").replace(",", ".")</code>) conserta a entrada brasileira e corrompe em silêncio a entrada em inglês, onde o ponto é o separador decimal. Não existe troca de caracteres que sirva para todos os locales, porque o significado de <code>.</code> e <code>,</code> depende de quem escreveu o número.</p>


<h2>A solução</h2>
<p>Interprete com o locale em que o número foi escrito. O numberparrot obtém os separadores do <code>Intl.NumberFormat</code> e valida o texto inteiro:</p>
${code(`import { parse } from "numberparrot";

parse("1,5", "pt-BR");           // 1.5
parse("1.234,56", "pt-BR");      // 1234.56
parse("1'234.56", "de-CH");      // 1234.56
parse("12,34,567.89", "en-IN");  // 1234567.89

// O modo strict lança um erro com o motivo em vez de retornar NaN
parse("1,23", "en-US", { strict: true }); // NumberParseError: INVALID_GROUPING`)}

<h2>Comparação</h2>
<div class="table-wrap"><table>
<thead><tr><th>Entrada</th><th>Locale</th><th>parseFloat</th><th>Number</th><th>numberparrot</th></tr></thead>
<tbody>
<tr><td><code>1,5</code></td><td>pt-BR</td><td class="bad">1</td><td class="bad">NaN</td><td class="good">1.5</td></tr>
<tr><td><code>1.234,56</code></td><td>de-DE</td><td class="bad">1.234</td><td class="bad">NaN</td><td class="good">1234.56</td></tr>
<tr><td><code>1 234,56</code></td><td>fr-FR</td><td class="bad">1</td><td class="bad">NaN</td><td class="good">1234.56</td></tr>
<tr><td><code>-1.234,56</code></td><td>it-IT</td><td class="bad">-1.234</td><td class="bad">NaN</td><td class="good">-1234.56</td></tr>
</tbody></table></div>

<h2>Quando você não sabe o locale</h2>
<p>Para um valor colado, o <code>detect()</code> descobre o separador decimal a partir do próprio texto e avisa quando não tem certeza. Para uma coluna inteira de CSV, o <code>parseColumn()</code> deixa as células claras decidirem pelas que não são:</p>
${code(`import { detect, parseColumn } from "numberparrot";

detect("1.234,56").value;  // 1234.56, confiança 0.95
detect("1,234");           // ambiguous: true, alternatives [1234, 1.234]

parseColumn(["1,234", "12,5", "1.000,00"]).values;
// [1.234, 12.5, 1000]: "12,5" mostra que a vírgula é o separador decimal`)}

<h2>Em um campo de formulário</h2>
<p>O <code>tryParse</code> nunca lança erro e diz por que um valor foi rejeitado, o que ajuda nas mensagens de validação:</p>
${code(`import { createParser } from "numberparrot";

const local = createParser(navigator.language); // por exemplo "pt-BR"
input.addEventListener("change", () => {
  const result = local.tryParse(input.value);
  input.setCustomValidity(result.ok ? "" : \`Não é um número aqui: \${result.message}\`);
});`)}
`,
  },
  {
    file: "parse-localized-number-javascript.html",
    nav: "Lendo a saída do Intl",
    title: "Lendo números de volta do Intl.NumberFormat",
    description:
      "O Intl.NumberFormat escreve números em qualquer locale, mas não consegue lê-los de volta. O que torna isso difícil e como o numberparrot resolve com os mesmos dados do Intl.",
    summary: "Leia de volta o que o toLocaleString e o Intl.NumberFormat escrevem.",
    body: () => `
<p class="lead">O <code>toLocaleString()</code> e o <code>Intl.NumberFormat</code> escrevem um número em qualquer locale. Nada nativo consegue lê-lo de volta.</p>

<h2>A ida e volta quebrada</h2>
${code(`const text = (1234567.891).toLocaleString("fr-FR"); // "1 234 567,891"
parseFloat(text); // 1
Number(text);     // NaN`)}

<h2>Por que uma regex rápida não sobrevive a locales reais</h2>
<p>Um atalho popular pede ao <code>Intl.NumberFormat</code> os caracteres de grupo e decimal com <code>formatToParts</code> e os substitui. É a ideia certa, mas os detalhes pegam:</p>
<ul>
<li><strong>Caracteres invisíveis.</strong> O fr-FR agrupa com um espaço fino sem quebra (U+202F), o ru-RU e o sv-SE com um espaço sem quebra (U+00A0). As pessoas digitam um espaço normal. Uma regex montada com o caractere do Intl não casa com o que as pessoas digitam.</li>
<li><strong>Apóstrofos.</strong> O de-CH agrupa com um apóstrofo, impresso como <code>'</code> ou como aspa simples direita, conforme a versão do ICU.</li>
<li><strong>Agrupamento indiano.</strong> O en-IN e o hi-IN escrevem <code>12,34,567.89</code>: grupos de dois depois dos três primeiros dígitos.</li>
<li><strong>Outros dígitos.</strong> O ar-EG imprime dígitos árabe-índicos com separadores <code>٫</code> e <code>٬</code>, o fa-IR dígitos persas, e o Intl insere marcas bidi invisíveis em volta do sinal de menos.</li>
<li><strong>Sinais.</strong> O sv-SE imprime o sinal de menos U+2212, não um hífen. Formatos contábeis usam parênteses.</li>
</ul>

<h2>A solução</h2>
<p>O numberparrot faz o trabalho do <code>formatToParts</code> uma vez por locale, guarda em cache e cobre todos os casos acima:</p>
${code(`import { parse } from "numberparrot";

const locales = ["fr-FR", "de-CH", "en-IN", "ar-EG", "sv-SE", "ja-JP"];
for (const locale of locales) {
  const text = new Intl.NumberFormat(locale).format(-1234567.891);
  console.log(locale, text, parse(text, locale)); // sempre -1234567.891
}`)}
<p>A suíte de testes faz essa ida e volta para 17 locales e mais de 80 valores nos estilos decimal, científico, porcentagem, moeda e contábil.</p>

<h2>Garantia de ida e volta</h2>
<p>Para valores impressos com dígitos significativos suficientes (17), a leitura devolve exatamente o mesmo número JavaScript. A suíte de testes confere isso para 17 locales nos estilos decimal, científico, porcentagem, moeda e contábil:</p>
${code(`const nf = new Intl.NumberFormat("fr-FR", { maximumSignificantDigits: 17 });
const value = 0.1 + 0.2;
parse(nf.format(value), "fr-FR") === value; // true`)}

<h2>Sistemas de numeração e extensões</h2>
${code(`parse(new Intl.NumberFormat("th-TH-u-nu-thai").format(1234.5), "th-TH-u-nu-thai"); // 1234.5
parse(new Intl.NumberFormat("hi-IN-u-nu-deva").format(1234.5), "hi-IN-u-nu-deva"); // 1234.5`)}

<h2>Veja os dados do locale</h2>
${code(`import { getLocaleInfo } from "numberparrot";

getLocaleInfo("de-CH");
// { locale: "de-CH", decimal: ".", group: "'", minusSign: "-",
//   percentSign: "%", exponent: "E", digits: "0123456789", numberingSystem: "latn" }`)}

<h2>Leia muitos valores rápido</h2>
${code(`import { createParser } from "numberparrot";

const sv = createParser("sv-SE");
rows.map((row) => sv.parse(row.amount));`)}
`,
  },
  {
    file: "parse-currency-string-javascript.html",
    nav: "Textos de moeda",
    title: "Textos de moeda e centavos exatos",
    description:
      'Como extrair o valor e o código ISO de preços como "R$ 1.234,56" ou "($1,234.56)", com unidades menores inteiras para dinheiro.',
    summary: "Valor e código ISO de textos como R$ 1.234,56, € e ₹.",
    body: () => `
<p class="lead">Os preços vêm com símbolos, códigos, espaços e parênteses. Veja como extrair o valor e a moeda com segurança.</p>

<h2>A abordagem quebrada: remover tudo o que não é dígito</h2>
${code(`const toNumber = (s) => parseFloat(s.replace(/[^0-9.-]/g, ""));

toNumber("$1,234.56");     // 1234.56   certo
toNumber("R$ 1.234,56");   // 1.23456   errado
toNumber("1 234,56 €");    // 123456    errado
toNumber("($1,234.56)");   // 1234.56   sinal errado`)}
<p>A regex não tem como saber se <code>.</code> e <code>,</code> são separadores decimais ou de grupo, descarta os parênteses contábeis e joga fora a moeda.</p>

<h2>A solução: parseCurrency</h2>
${code(`import { parseCurrency } from "numberparrot";

parseCurrency("R$ 1.234,56", "pt-BR");
// { amount: 1234.56, currency: "BRL", symbol: "R$", fractionDigits: 2 }

parseCurrency("1 234,56 €", "fr-FR");    // { amount: 1234.56, currency: "EUR", ... }
parseCurrency("₹12,34,567.89", "en-IN"); // { amount: 1234567.89, currency: "INR", ... }
parseCurrency("CHF 1'234.50", "de-CH");  // { amount: 1234.5, currency: "CHF", ... }
parseCurrency("($1,234.56)", "en-US");   // { amount: -1234.56, currency: "USD", ... }
parseCurrency("1.234,56 EUR", "de-DE");  // códigos ISO também funcionam`)}
<p>Os símbolos são resolvidos pelo <code>Intl</code> para o locale, então o mesmo <code>$</code> significa USD no en-US, CAD no en-CA e MXN no es-MX. Um texto de moeda desconhecido dá <code>currency: null</code>, ou um erro no modo strict.</p>

<h2>Centavos exatos para dinheiro</h2>
<p>Nunca multiplique um float por 100 para obter centavos: <code>0.29 * 100</code> é <code>28.999999999999996</code>. Peça as unidades menores; o numberparrot desloca os dígitos decimais como texto:</p>
${code(`parseCurrency("0,29", "pt-BR", { toMinorUnits: true }).amount;    // 29
parseCurrency("R$ 19,99", "pt-BR", { toMinorUnits: true }).amount; // 1999
parseCurrency("¥1,235", "ja-JP", { toMinorUnits: true }).amount;   // 1235 (JPY não tem unidade menor)
parseCurrency("$1.005", "en-US", { toMinorUnits: true, strict: true });
// lança PRECISION_LOSS: USD tem 2 casas decimais`)}

<h2>Moeda padrão</h2>
${code(`parseCurrency("12,50", "pt-BR", { currency: "BRL" });
// { amount: 12.5, currency: "BRL", symbol: null, fractionDigits: 2 }`)}
`,
  },
  {
    file: "arabic-digits-to-number-javascript.html",
    nav: "Outros alfabetos de dígitos",
    title: "Dígitos árabes, persas e de outros alfabetos",
    description:
      "Como o numberparrot lê dígitos árabe-índicos, persas, devanágari, tailandeses e de largura total, com os separadores decimal e de grupo árabes.",
    summary: "١٬٢٣٤٫٥٦ e ۱۲۳٫۴۵ para números de verdade.",
    body: () => `
<p class="lead">Dígitos árabe-índicos e persas são dígitos de verdade, e o <code>Intl.NumberFormat</code> os imprime por padrão em locales como ar-EG e fa-IR. O JavaScript não consegue lê-los de volta.</p>

<h2>O problema</h2>
${code(`const text = new Intl.NumberFormat("ar-EG").format(1234.56); // "١٬٢٣٤٫٥٦"
Number(text);     // NaN
parseFloat(text); // NaN
Number("١٢٣");    // NaN`)}

<h2>O truque comum e suas falhas</h2>
<p>Um trecho comum converte cada dígito pelo código do caractere:</p>
${code(`const toLatin = (s) =>
  s.replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x0660)
   .replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x06f0);

Number(toLatin("١٢٣"));        // 123, certo
Number(toLatin("١٬٢٣٤٫٥٦"));   // NaN: ٬ e ٫ continuam lá`)}
<p>Ele também ignora o separador decimal árabe <code>٫</code> (U+066B), o separador de milhar árabe <code>٬</code> (U+066C), as marcas bidi invisíveis que o Intl coloca em volta do sinal de menos, o sinal de porcentagem árabe <code>٪</code> e todos os outros alfabetos: devanágari, bengali, tailandês, largura total e mais.</p>

<h2>A solução</h2>
${code(`import { parse } from "numberparrot";

parse("١٬٢٣٤٫٥٦", "ar-EG");      // 1234.56
parse("۱۲۳٫۴۵", "fa-IR");         // 123.45
parse("١٥٪", "ar-EG");            // 0.15
parse("१२,३४,५६७.८९", "hi-IN");   // 1234567.89 (devanágari)
parse("๑,๒๓๔.๕", "th-TH");       // 1234.5 (tailandês)
parse("১,২৩৪.৫", "bn-BD");        // 1234.5 (bengali)
parse("１２３４．５", "ja-JP");    // 1234.5 (largura total)`)}
<p>Todo dígito decimal Unicode é aceito, qualquer que seja o locale informado. Textos com alfabetos misturados também funcionam: <code>parse("١٢٣", "en-US")</code> é <code>123</code>.</p>

<h2>Normalize enquanto a pessoa digita</h2>
${code(`import { normalizeInput } from "numberparrot";

normalizeInput("١٢٫٥", "ar-EG");
// { text: "12٫5", value: 12.5, valid: true, complete: true }`)}
`,
  },
  {
    file: "compact-number-abbreviations-javascript.html",
    nav: "1.5K e 2,5 Mio.",
    title: "Interprete 1.5K, 2.5M e 1,5 Mio. em JavaScript",
    description:
      "Transforme números compactos como 1.5K, 2.5M, 2,5 Mio. ou 3億 em números reais com as palavras de cada locale, e veja por que uma regex para k e m quebra.",
    summary: "1.5K, 2,5 Mio. e 3億 para números reais, em todo locale.",
    body: () => `
<p class="lead">O <code>Intl.NumberFormat</code> imprime 1500 como <code>1.5K</code> na notação compacta. Transformar esse texto de volta em 1500 fica por sua conta, e a maioria dos códigos mantém o 1.5 e descarta o K em silêncio.</p>

<h2>O que o parseFloat faz com um sufixo</h2>
${code(`parseFloat("1.5K");    // 1.5   (o K é ignorado)
parseFloat("2,5 Mio."); // 2     (para na vírgula)
Number("1.5K");        // NaN`)}
<p class="callout warn">Um número errado é pior que <code>NaN</code>. Um gráfico que mostra 1.5 onde os dados dizem 1.500 parece certo até alguém ler.</p>

<h2>Por que uma tabela de k, m e b não basta</h2>
<p>A solução comum é um pequeno mapa de <code>k</code>, <code>m</code> e <code>b</code> para potências de dez. Funciona para o inglês e falha em todo o resto, porque cada idioma tem as suas palavras compactas, e a mesma letra pode significar coisas diferentes:</p>
<div class="table-wrap"><table>
<thead><tr><th>Texto</th><th>Locale</th><th>Significado</th></tr></thead>
<tbody>
<tr><td><code>1.5K</code></td><td>en-US</td><td>1500</td></tr>
<tr><td><code>2,5 Mio.</code></td><td>de-DE</td><td>2500000</td></tr>
<tr><td><code>1,5 mil</code></td><td>es-ES, pt-BR</td><td>1500</td></tr>
<tr><td><code>1,5 M</code></td><td>es-ES</td><td>1500000</td></tr>
<tr><td><code>1,5 mi</code></td><td>pt-BR</td><td>1500000</td></tr>
<tr><td><code>1.5万</code></td><td>ja-JP</td><td>15000</td></tr>
</tbody></table></div>
<p>Um mapa baseado em letras não lê <code>mi</code> e só acerta o <code>M</code> em espanhol como milhão por sorte. O japonês agrupa os dígitos de dez mil em dez mil (<code>万</code>), não de mil em mil, então até a potência de dez é diferente.</p>

<h2>A solução</h2>
<p>Informe o locale em que o número foi escrito. O numberparrot lê as palavras compactas daquele locale no próprio <code>Intl.NumberFormat</code>, então não há lista para manter atualizada, e multiplica os dígitos como texto, então não há erro de ponto flutuante:</p>
${code(`import { parse } from "numberparrot";

parse("1.5K", "en-US");        // 1500
parse("1.15B", "en-US");       // 1150000000
parse("2,5 Mio.", "de-DE");    // 2500000
parse("1,5 mil", "pt-BR");     // 1500
parse("1.5万", "ja-JP");        // 15000
parse("1.5k", "en-US");        // 1500 (qualquer caixa, quando só uma leitura serve)`)}

<h2>Moeda, colunas e locales desconhecidos</h2>
<p>As palavras compactas funcionam ao lado de uma moeda, no <code>detect</code> e no <code>parseColumn</code>, onde valem as palavras de qualquer locale candidato:</p>
${code(`import { parseCurrency, detect, parseColumn } from "numberparrot";

parseCurrency("$1.5K", "en-US");
// { amount: 1500, currency: "USD", symbol: "$", fractionDigits: 2 }

detect("1,5 Mio.").value;                       // 1500000
parseColumn(["1,5 Mio.", "2 Mrd."]).values;     // [1500000, 2000000000]`)}

<h2>Modo strict</h2>
<p>No modo strict só são aceitas as palavras compactas exatas do locale, na mesma caixa em que o Intl as imprime. Qualquer outra coisa lança um erro, então um <code>k</code> minúsculo ou uma palavra de outro idioma nunca é adivinhado:</p>
${code(`parse("1.5K", "en-US", { strict: true });  // 1500
parse("1.5k", "en-US", { strict: true });  // lança UNKNOWN_CURRENCY`)}

<h2>O que ele garante</h2>
<p>A suíte de testes formata valores com <code>notation: "compact"</code>, curto e longo, em 17 locales e os lê de volta. O resultado é o valor exato ou <code>NaN</code>, nunca um número diferente.</p>
`,
  },
];

export { API } from "./pt-api.mjs";
