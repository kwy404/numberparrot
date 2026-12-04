// A referência da API, uma entrada por export. Usada por api.html e pela página inicial.
// Tradução em português (Brasil) de en-api.mjs, com a mesma estrutura.

const opt = (rows) => `<div class="table-wrap"><table>
<thead><tr><th>Opção</th><th>Tipo</th><th>Padrão</th><th>Descrição</th></tr></thead>
<tbody>
${rows.map(([name, type, def, text]) => `<tr><td><code>${name}</code></td><td><code>${type}</code></td><td>${def}</td><td>${text}</td></tr>`).join("\n")}
</tbody></table></div>`;

export const API = [
  {
    id: "parse",
    name: "parse",
    signature: "parse(input, locale?, options?): number",
    summary: "Lê um número escrito em um locale. NaN quando não é um número válido ali.",
    example: `import { parse } from "numberparrot";

parse("1.234,56", "pt-BR");      // 1234.56
parse("1'234.56", "de-CH");      // 1234.56
parse("12,34,567.89", "en-IN");  // 1234567.89
parse("(1.234,56)", "de-DE");    // -1234.56
parse("15%", "en-US");           // 0.15
parse("1.234,56", "en-US");      // NaN, não é um número en-US`,
    body: () => `
<p>Retorna um <code>number</code>, ou <code>NaN</code> quando <code>input</code> não é um número válido para o locale. Números são devolvidos sem alteração. O locale é uma tag BCP 47 (<code>"pt-BR"</code>), uma lista de tags, ou nada para usar o padrão do ambiente.</p>
${opt([
  ["strict", "boolean", "<code>false</code>", "Lança <code>NumberParseError</code> em vez de retornar <code>NaN</code>. Só são aceitos os separadores exatos do locale e as moedas reconhecidas, e um separador decimal precisa de dígitos dos dois lados."],
  ["keepPercent", "boolean", "<code>false</code>", "Retorna <code>15</code> para <code>\"15%\"</code> em vez de <code>0.15</code>."],
  ["looseGrouping", "boolean", "<code>false</code>", "Aceita separadores de grupo em qualquer posição (<code>\"1,23,4\"</code>). Por padrão eles precisam ficar onde ficam os grupos de milhar, ou os grupos lakh e crore indianos."],
])}
<p>Além do formato do próprio locale, o modo tolerante padrão aceita qualquer espaço em branco (incluindo U+00A0 e U+202F) ou apóstrofo como separador de grupo, o outro entre <code>.</code> e <code>,</code> como separador de grupo, um separador decimal inicial (<code>.5</code>) ou final (<code>5.</code>), sinais e moeda dos dois lados, expoentes (<code>E</code>, <code>e</code>, <code>×10^</code>), <code>∞</code>, palavras compactas como <code>1.5K</code> ou <code>2,5 Mio.</code> (lidas do <code>Intl</code> para o locale) e dígitos de qualquer alfabeto.</p>`,
  },
  {
    id: "try-parse",
    name: "tryParse",
    signature: "tryParse(input, locale?, options?): ParseResult",
    summary: "Como o parse, mas diz por que um valor foi rejeitado. Nunca lança erro.",
    example: `import { tryParse } from "numberparrot";

tryParse("1.234,56", "pt-BR");
// { ok: true, value: 1234.56, code: null, message: null }

tryParse("1,23", "en-US");
// { ok: false, value: NaN, code: "INVALID_GROUPING",
//   message: "Group separators are in the wrong places" }`,
    body: () => `
<p>Recebe os mesmos argumentos e opções do <code>parse</code> e retorna <code>{ ok, value, code, message }</code>. Quando <code>ok</code> é falso, <code>value</code> é <code>NaN</code> e <code>code</code> e <code>message</code> são os mesmos que o <code>NumberParseError</code> traria, então um formulário pode mostrar uma mensagem precisa sem o modo strict nem <code>try</code>.</p>`,
  },
  {
    id: "parse-currency",
    name: "parseCurrency",
    signature: "parseCurrency(input, locale?, options?): CurrencyResult",
    summary: "Valor, código ISO e símbolo de um preço, com centavos inteiros exatos sob demanda.",
    example: `import { parseCurrency } from "numberparrot";

parseCurrency("R$ 1.234,56", "pt-BR");
// { amount: 1234.56, currency: "BRL", symbol: "R$", fractionDigits: 2 }

parseCurrency("1 234,56 €", "fr-FR").currency;  // "EUR"
parseCurrency("($1,234.56)", "en-US").amount;   // -1234.56
parseCurrency("R$ 19,99", "pt-BR", { toMinorUnits: true }).amount; // 1999`,
    body: () => `
<p>Retorna <code>{ amount, currency, symbol, fractionDigits }</code>:</p>
<ul>
<li><code>amount</code>: o número, ou unidades menores inteiras com <code>toMinorUnits</code>. <code>NaN</code> quando inválido.</li>
<li><code>currency</code>: o código ISO 4217, ou <code>null</code> quando nenhum foi encontrado ou reconhecido.</li>
<li><code>symbol</code>: o texto da moeda como foi escrito (normalizado), ou <code>null</code>.</li>
<li><code>fractionDigits</code>: dígitos da unidade menor da moeda (2 para USD, 0 para JPY, 3 para BHD), ou <code>null</code>.</li>
</ul>
${opt([
  ["toMinorUnits", "boolean", "<code>false</code>", "Retorna um inteiro de unidades menores, calculado sobre os dígitos decimais como texto."],
  ["currency", "string", "nenhum", "Código ISO a assumir quando nenhum está escrito. No modo <code>strict</code>, uma moeda diferente lança <code>CURRENCY_MISMATCH</code>."],
  ["strict", "boolean", "<code>false</code>", "Como no <code>parse</code>; moedas desconhecidas lançam <code>UNKNOWN_CURRENCY</code> e arredondamentos lançam <code>PRECISION_LOSS</code>."],
  ["looseGrouping", "boolean", "<code>false</code>", "Como no <code>parse</code>."],
])}
<p>Os símbolos são resolvidos pelo <code>Intl</code> para o locale, então o mesmo <code>$</code> significa USD no en-US, CAD no en-CA e MXN no es-MX.</p>`,
  },
  {
    id: "detect",
    name: "detect",
    signature: "detect(input, candidates?): DetectResult",
    summary: "Descobre o separador decimal de um texto desconhecido e avisa quando não tem certeza.",
    example: `import { detect } from "numberparrot";

detect("1.234,56");
// { value: 1234.56, decimal: ",", group: ".", ambiguous: false, confidence: 0.95, ... }

detect("1,234");
// { value: 1234, ambiguous: true, confidence: 0.5, alternatives: [1234, 1.234], ... }`,
    body: () => `
<p>Adivinha como um número foi escrito. <code>candidates</code> tem como padrão <code>DEFAULT_CANDIDATES</code> (23 locales comuns, <code>en-US</code> primeiro); a ordem deles desempata.</p>
<div class="table-wrap"><table>
<thead><tr><th>Campo</th><th>Tipo</th><th>Descrição</th></tr></thead>
<tbody>
<tr><td><code>value</code></td><td><code>number</code></td><td>Melhor palpite, <code>NaN</code> quando o texto não é um número em nenhuma convenção.</td></tr>
<tr><td><code>decimal</code></td><td><code>string | null</code></td><td>Separador decimal encontrado ou assumido.</td></tr>
<tr><td><code>group</code></td><td><code>string | null</code></td><td>Separador de grupo encontrado ou assumido.</td></tr>
<tr><td><code>ambiguous</code></td><td><code>boolean</code></td><td>Verdadeiro quando o texto significa dois números diferentes conforme o locale.</td></tr>
<tr><td><code>confidence</code></td><td><code>number</code></td><td>De 0 a 1. <code>1</code> significa que só uma leitura é possível, <code>0.5</code> significa cara ou coroa.</td></tr>
<tr><td><code>reason</code></td><td><code>string</code></td><td>Explicação curta em inglês.</td></tr>
<tr><td><code>locales</code></td><td><code>string[]</code></td><td>Candidatos que leem o texto como <code>value</code>, do melhor para o pior.</td></tr>
<tr><td><code>alternatives</code></td><td><code>number[]</code></td><td>Todas as leituras distintas, com <code>value</code> primeiro.</td></tr>
</tbody></table></div>
<p>Mude o painel do salão na <a href="./#board">página inicial</a> para o modo Detectar e veja todas as leituras de um texto em 39 locales.</p>`,
  },
  {
    id: "parse-column",
    name: "parseColumn",
    signature: "parseColumn(values, candidates?): ColumnResult",
    summary: "Lê uma coluna inteira em um formato desconhecido. As células claras decidem pelas incertas.",
    example: `import { parseColumn } from "numberparrot";

parseColumn(["1,234", "12,5", "1.000,00"]);
// { values: [1.234, 12.5, 1000], locale: "pt-BR", decimal: ",",
//   ambiguous: false, confidence: 0.93, invalid: [], reason: ... }

parseColumn(["1,5", "2,25", "3.75"]).invalid; // [2]: o diferente dos demais`,
    body: () => `
<p>Um <code>"1,234"</code> isolado é ambíguo, mas uma coluna raramente é. O <code>parseColumn</code> roda o <code>detect</code> em cada célula, deixa as células sem ambiguidade votarem no separador decimal, escolhe o primeiro locale candidato que o escreve e lê todas as células com esse locale. <code>candidates</code> funciona como no <code>detect</code>.</p>
<div class="table-wrap"><table>
<thead><tr><th>Campo</th><th>Tipo</th><th>Descrição</th></tr></thead>
<tbody>
<tr><td><code>values</code></td><td><code>number[]</code></td><td>Um número por célula. Células em branco e células que não se encaixam viram <code>NaN</code>.</td></tr>
<tr><td><code>locale</code></td><td><code>string | null</code></td><td>O candidato usado em todas as células, <code>null</code> quando nenhuma célula é um número.</td></tr>
<tr><td><code>decimal</code></td><td><code>string | null</code></td><td>O separador decimal escolhido para a coluna.</td></tr>
<tr><td><code>ambiguous</code></td><td><code>boolean</code></td><td>Verdadeiro quando nenhuma célula define o formato e a ordem dos candidatos decidiu.</td></tr>
<tr><td><code>confidence</code></td><td><code>number</code></td><td>De 0 a 1. Menor quando as células discordam ou não se encaixam.</td></tr>
<tr><td><code>reason</code></td><td><code>string</code></td><td>Explicação curta em inglês que cita a célula decisiva.</td></tr>
<tr><td><code>invalid</code></td><td><code>number[]</code></td><td>Índices das células não vazias que não são números no formato escolhido.</td></tr>
</tbody></table></div>
<p>Cole uma coluna na caixa no topo da <a href="./">página inicial</a> para testar.</p>`,
  },
  {
    id: "is-valid",
    name: "isValid",
    signature: "isValid(input, locale?, options?): boolean",
    summary: "Verdadeiro quando o parse retornaria um número. Nunca lança erro.",
    example: `import { isValid } from "numberparrot";

isValid("1.234,56", "pt-BR");                 // true
isValid("1,23", "en-US");                     // false, grupo fora do lugar
isValid("1,23", "en-US", { strict: true });   // false, sem exceção`,
    body: () => `
<p><code>true</code> quando o <code>parse</code> retornaria um número. Nunca lança erro, nem com <code>strict: true</code>.</p>`,
  },
  {
    id: "create-parser",
    name: "createParser",
    signature: "createParser(locale?, options?): Parser",
    summary: "Resolve um locale uma vez e entrega todas as funções ligadas a ele.",
    example: `import { createParser } from "numberparrot";

const brl = createParser("pt-BR");
["1.234,56", "R$ 10,00", "(5,25)"].map(brl.parse); // [1234.56, 10, -5.25]
brl.info.decimal; // ","`,
    body: () => `
<p>Resolve o locale uma vez e retorna <code>{ info, parse, tryParse, isValid, parseCurrency, normalizeInput }</code> ligados a ele. É a forma mais rápida de ler muitos valores, por exemplo cada linha de um arquivo CSV.</p>`,
  },
  {
    id: "normalize-input",
    name: "normalizeInput",
    signature: "normalizeInput(value, locale?, options?): InputState",
    summary: "Limpa um campo de formulário a cada tecla e mantém válidos os valores parciais.",
    example: `import { normalizeInput } from "numberparrot";

normalizeInput("1.234,", "pt-BR");
// { text: "1.234,", value: 1234, valid: true, complete: false }

normalizeInput("١٢٫٥", "ar-EG");
// { text: "12٫5", value: 12.5, valid: true, complete: true }`,
    body: () => `
<p>Retorna <code>{ text, value, valid, complete }</code> para um campo de formulário. <code>text</code> é o texto limpo do campo e <code>complete</code> é <code>false</code> enquanto a pessoa ainda está digitando, por exemplo logo depois de um separador decimal. Opções: <code>maxFractionDigits</code> (descarta dígitos fracionários extras) e <code>allowNegative</code> (padrão <code>true</code>).</p>`,
  },
  {
    id: "get-locale-info",
    name: "getLocaleInfo",
    signature: "getLocaleInfo(locale?): LocaleInfo",
    summary: "Os símbolos que o numberparrot usa para um locale, direto do Intl.",
    example: `import { getLocaleInfo } from "numberparrot";

getLocaleInfo("de-CH");
// { locale: "de-CH", decimal: ".", group: "'", minusSign: "-",
//   percentSign: "%", exponent: "E", digits: "0123456789", numberingSystem: "latn" }`,
    body: () => `
<p>Retorna <code>{ locale, numberingSystem, decimal, group, minusSign, plusSign, percentSign, exponent, digits }</code>, lidos de <code>Intl.NumberFormat#formatToParts()</code> uma vez e guardados em cache. O seletor de locale de cada página da documentação é construído sobre ele.</p>`,
  },
  {
    id: "number-parse-error",
    name: "NumberParseError",
    signature: "class NumberParseError extends Error",
    summary: "Lançado no modo strict, com um código legível por máquina.",
    example: `import { parse, NumberParseError } from "numberparrot";

try {
  parse("1,23", "en-US", { strict: true });
} catch (error) {
  if (error instanceof NumberParseError) console.log(error.code); // "INVALID_GROUPING"
}`,
    body: () => `
<p>Lançado no modo <code>strict</code>. Tem <code>code</code>, <code>input</code> e <code>locale</code>.</p>
<div class="table-wrap"><table>
<thead><tr><th>Código</th><th>Significado</th></tr></thead>
<tbody>
<tr><td><code>EMPTY</code></td><td>A entrada está vazia ou tem só espaços em branco.</td></tr>
<tr><td><code>NOT_A_STRING</code></td><td>A entrada não é um texto nem um número.</td></tr>
<tr><td><code>NO_DIGITS</code></td><td>A entrada não contém dígitos.</td></tr>
<tr><td><code>INVALID_CHARACTER</code></td><td>Um caractere inesperado aparece dentro do número.</td></tr>
<tr><td><code>INVALID_SEPARATOR</code></td><td>Um separador não é válido para o locale (modo strict) ou aparece duas vezes seguidas.</td></tr>
<tr><td><code>MULTIPLE_DECIMALS</code></td><td>Mais de um separador decimal.</td></tr>
<tr><td><code>MIXED_GROUPS</code></td><td>Dois separadores de grupo diferentes em um só número.</td></tr>
<tr><td><code>INVALID_GROUPING</code></td><td>Separadores de grupo no lugar errado, como <code>1,23</code> no en-US.</td></tr>
<tr><td><code>INVALID_SIGN</code></td><td>Sinais ou parênteses duplicados ou em conflito.</td></tr>
<tr><td><code>INVALID_AFFIX</code></td><td>Texto antes ou depois do número que não é sinal, porcentagem nem moeda.</td></tr>
<tr><td><code>UNKNOWN_CURRENCY</code></td><td>O modo strict encontrou uma moeda que não consegue identificar.</td></tr>
<tr><td><code>CURRENCY_MISMATCH</code></td><td>A moeda escrita é diferente da opção <code>currency</code>.</td></tr>
<tr><td><code>PRECISION_LOSS</code></td><td>Converter para unidades menores exigiria arredondar (modo strict).</td></tr>
<tr><td><code>OUT_OF_RANGE</code></td><td>O valor não é finito, ou não é um inteiro seguro onde um é exigido.</td></tr>
</tbody></table></div>`,
  },
];
