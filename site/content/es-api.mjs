// La referencia de la API, una entrada por cada exportación. Se usa en api.html y en la página de inicio.
// Las traducciones viven en pt.mjs, es.mjs y ja.mjs junto a este archivo.

const opt = (rows) => `<div class="table-wrap"><table>
<thead><tr><th>Opción</th><th>Tipo</th><th>Predeterminado</th><th>Descripción</th></tr></thead>
<tbody>
${rows.map(([name, type, def, text]) => `<tr><td><code>${name}</code></td><td><code>${type}</code></td><td>${def}</td><td>${text}</td></tr>`).join("\n")}
</tbody></table></div>`;

export const API = [
  {
    id: "parse",
    name: "parse",
    signature: "parse(input, locale?, options?): number",
    summary: "Lee un número escrito en una configuración regional. NaN si no es un número válido ahí.",
    example: `import { parse } from "numberparrot";

parse("1.234,56", "pt-BR");      // 1234.56
parse("1'234.56", "de-CH");      // 1234.56
parse("12,34,567.89", "en-IN");  // 1234567.89
parse("(1.234,56)", "de-DE");    // -1234.56
parse("15%", "en-US");           // 0.15
parse("1.234,56", "en-US");      // NaN, no es un número en-US`,
    body: () => `
<p>Devuelve un <code>number</code>, o <code>NaN</code> cuando <code>input</code> no es un número válido para la configuración regional. Los números se devuelven sin cambios. La configuración regional es una etiqueta BCP 47 (<code>"pt-BR"</code>), una lista de etiquetas, o nada para usar la predeterminada del entorno.</p>
${opt([
  ["strict", "boolean", "<code>false</code>", "Lanza <code>NumberParseError</code> en lugar de devolver <code>NaN</code>. Solo se aceptan los separadores exactos de la configuración regional y las monedas reconocidas, y un separador decimal necesita dígitos a ambos lados."],
  ["keepPercent", "boolean", "<code>false</code>", "Devuelve <code>15</code> para <code>\"15%\"</code> en lugar de <code>0.15</code>."],
  ["looseGrouping", "boolean", "<code>false</code>", "Acepta separadores de grupo en cualquier posición (<code>\"1,23,4\"</code>). Por defecto deben estar donde van los grupos de millares, o de lakh y crore en la India."],
])}
<p>Además del formato propio de la configuración regional, el modo tolerante, que es el predeterminado, acepta cualquier espacio en blanco (incluidos U+00A0 y U+202F) o apóstrofo como separador de grupo, el otro de <code>.</code> y <code>,</code> como separador de grupo, un separador decimal al inicio (<code>.5</code>) o al final (<code>5.</code>), signos y moneda a cualquier lado, exponentes (<code>E</code>, <code>e</code>, <code>×10^</code>), <code>∞</code>, palabras compactas como <code>1.5K</code> o <code>2,5 Mio.</code> (leídas de <code>Intl</code> para la configuración regional) y dígitos de cualquier escritura.</p>`,
  },
  {
    id: "try-parse",
    name: "tryParse",
    signature: "tryParse(input, locale?, options?): ParseResult",
    summary: "Como parse, pero explica por qué se rechazó un valor. Nunca lanza.",
    example: `import { tryParse } from "numberparrot";

tryParse("1.234,56", "pt-BR");
// { ok: true, value: 1234.56, code: null, message: null }

tryParse("1,23", "en-US");
// { ok: false, value: NaN, code: "INVALID_GROUPING",
//   message: "Group separators are in the wrong places" }`,
    body: () => `
<p>Recibe los mismos argumentos y opciones que <code>parse</code> y devuelve <code>{ ok, value, code, message }</code>. Cuando <code>ok</code> es false, <code>value</code> es <code>NaN</code>, y <code>code</code> y <code>message</code> son los que llevaría <code>NumberParseError</code>, de modo que un formulario puede mostrar un mensaje preciso sin modo estricto ni <code>try</code>.</p>`,
  },
  {
    id: "parse-currency",
    name: "parseCurrency",
    signature: "parseCurrency(input, locale?, options?): CurrencyResult",
    summary: "Monto, código ISO y símbolo de un precio, con centavos enteros exactos si se piden.",
    example: `import { parseCurrency } from "numberparrot";

parseCurrency("R$ 1.234,56", "pt-BR");
// { amount: 1234.56, currency: "BRL", symbol: "R$", fractionDigits: 2 }

parseCurrency("1 234,56 €", "fr-FR").currency;  // "EUR"
parseCurrency("($1,234.56)", "en-US").amount;   // -1234.56
parseCurrency("R$ 19,99", "pt-BR", { toMinorUnits: true }).amount; // 1999`,
    body: () => `
<p>Devuelve <code>{ amount, currency, symbol, fractionDigits }</code>:</p>
<ul>
<li><code>amount</code>: el número, o unidades menores enteras con <code>toMinorUnits</code>. <code>NaN</code> si no es válido.</li>
<li><code>currency</code>: el código ISO 4217, o <code>null</code> si no se encontró o no se reconoció ninguno.</li>
<li><code>symbol</code>: el texto de la moneda tal como se escribió (normalizado), o <code>null</code>.</li>
<li><code>fractionDigits</code>: dígitos de la unidad menor de la moneda (2 para USD, 0 para JPY, 3 para BHD), o <code>null</code>.</li>
</ul>
${opt([
  ["toMinorUnits", "boolean", "<code>false</code>", "Devuelve un entero de unidades menores, calculado sobre los dígitos decimales como texto."],
  ["currency", "string", "ninguno", "Código ISO que se asume cuando no hay ninguno escrito. En modo <code>strict</code>, una moneda distinta lanza <code>CURRENCY_MISMATCH</code>."],
  ["strict", "boolean", "<code>false</code>", "Igual que en <code>parse</code>; las monedas desconocidas lanzan <code>UNKNOWN_CURRENCY</code> y el redondeo lanza <code>PRECISION_LOSS</code>."],
  ["looseGrouping", "boolean", "<code>false</code>", "Igual que en <code>parse</code>."],
])}
<p>Los símbolos se resuelven con <code>Intl</code> para la configuración regional, así que el mismo <code>$</code> significa USD en en-US, CAD en en-CA y MXN en es-MX.</p>`,
  },
  {
    id: "detect",
    name: "detect",
    signature: "detect(input, candidates?): DetectResult",
    summary: "Deduce el separador decimal de una cadena desconocida e indica cuando no puede estar seguro.",
    example: `import { detect } from "numberparrot";

detect("1.234,56");
// { value: 1234.56, decimal: ",", group: ".", ambiguous: false, confidence: 0.95, ... }

detect("1,234");
// { value: 1234, ambiguous: true, confidence: 0.5, alternatives: [1234, 1.234], ... }`,
    body: () => `
<p>Adivina cómo se escribió una cadena numérica. <code>candidates</code> es por defecto <code>DEFAULT_CANDIDATES</code> (23 configuraciones regionales comunes, con <code>en-US</code> primero); su orden desempata.</p>
<div class="table-wrap"><table>
<thead><tr><th>Campo</th><th>Tipo</th><th>Descripción</th></tr></thead>
<tbody>
<tr><td><code>value</code></td><td><code>number</code></td><td>Mejor opción, <code>NaN</code> cuando la cadena no es un número en ninguna convención.</td></tr>
<tr><td><code>decimal</code></td><td><code>string | null</code></td><td>Separador decimal encontrado o supuesto.</td></tr>
<tr><td><code>group</code></td><td><code>string | null</code></td><td>Separador de grupo encontrado o supuesto.</td></tr>
<tr><td><code>ambiguous</code></td><td><code>boolean</code></td><td>True cuando la cadena significa dos números distintos según la configuración regional.</td></tr>
<tr><td><code>confidence</code></td><td><code>number</code></td><td>De 0 a 1. <code>1</code> significa que solo hay una lectura posible, <code>0.5</code> significa un volado.</td></tr>
<tr><td><code>reason</code></td><td><code>string</code></td><td>Breve explicación en inglés.</td></tr>
<tr><td><code>locales</code></td><td><code>string[]</code></td><td>Candidatas que leen la cadena como <code>value</code>, la mejor primero.</td></tr>
<tr><td><code>alternatives</code></td><td><code>number[]</code></td><td>Cada lectura distinta, con <code>value</code> primero.</td></tr>
</tbody></table></div>
<p>Cambia el tablero mundial de la <a href="./#board">página de inicio</a> al modo Detectar para ver todas las lecturas de una cadena en 39 configuraciones regionales.</p>`,
  },
  {
    id: "parse-column",
    name: "parseColumn",
    signature: "parseColumn(values, candidates?): ColumnResult",
    summary: "Lee una columna entera en un formato desconocido. Las celdas claras deciden por las ambiguas.",
    example: `import { parseColumn } from "numberparrot";

parseColumn(["1,234", "12,5", "1.000,00"]);
// { values: [1.234, 12.5, 1000], locale: "pt-BR", decimal: ",",
//   ambiguous: false, confidence: 0.93, invalid: [], reason: ... }

parseColumn(["1,5", "2,25", "3.75"]).invalid; // [2]: la que desentona`,
    body: () => `
<p>Un solo <code>"1,234"</code> es ambiguo, pero una columna casi nunca lo es. <code>parseColumn</code> ejecuta <code>detect</code> en cada celda, deja que las celdas no ambiguas voten por el separador decimal, elige la primera configuración regional candidata que lo escribe y lee todas las celdas con esa misma. <code>candidates</code> funciona igual que en <code>detect</code>.</p>
<div class="table-wrap"><table>
<thead><tr><th>Campo</th><th>Tipo</th><th>Descripción</th></tr></thead>
<tbody>
<tr><td><code>values</code></td><td><code>number[]</code></td><td>Un número por celda. Las celdas vacías y las que no encajan son <code>NaN</code>.</td></tr>
<tr><td><code>locale</code></td><td><code>string | null</code></td><td>La candidata usada para todas las celdas, <code>null</code> cuando ninguna celda es un número.</td></tr>
<tr><td><code>decimal</code></td><td><code>string | null</code></td><td>El separador decimal elegido para la columna.</td></tr>
<tr><td><code>ambiguous</code></td><td><code>boolean</code></td><td>True cuando ninguna celda define el formato y decidió el orden de las candidatas.</td></tr>
<tr><td><code>confidence</code></td><td><code>number</code></td><td>De 0 a 1. Menor cuando las celdas discrepan o no encajan.</td></tr>
<tr><td><code>reason</code></td><td><code>string</code></td><td>Breve explicación en inglés que nombra la celda decisiva.</td></tr>
<tr><td><code>invalid</code></td><td><code>number[]</code></td><td>Índices de las celdas no vacías que no son números en el formato elegido.</td></tr>
</tbody></table></div>
<p>Pega una columna en el cuadro de arriba de la <a href="./">página de inicio</a> para probarlo.</p>`,
  },
  {
    id: "is-valid",
    name: "isValid",
    signature: "isValid(input, locale?, options?): boolean",
    summary: "True cuando parse devolvería un número. Nunca lanza.",
    example: `import { isValid } from "numberparrot";

isValid("1.234,56", "pt-BR");                 // true
isValid("1,23", "en-US");                     // false, grupo mal colocado
isValid("1,23", "en-US", { strict: true });   // false, sin excepción`,
    body: () => `
<p><code>true</code> cuando <code>parse</code> devolvería un número. Nunca lanza, ni siquiera con <code>strict: true</code>.</p>`,
  },
  {
    id: "create-parser",
    name: "createParser",
    signature: "createParser(locale?, options?): Parser",
    summary: "Resuelve una configuración regional una vez y obtén todas las funciones ya ligadas a ella.",
    example: `import { createParser } from "numberparrot";

const brl = createParser("pt-BR");
["1.234,56", "R$ 10,00", "(5,25)"].map(brl.parse); // [1234.56, 10, -5.25]
brl.info.decimal; // ","`,
    body: () => `
<p>Resuelve la configuración regional una sola vez y devuelve <code>{ info, parse, tryParse, isValid, parseCurrency, normalizeInput }</code> ligadas a ella. Es la forma más rápida de interpretar muchos valores, por ejemplo cada fila de un archivo CSV.</p>`,
  },
  {
    id: "normalize-input",
    name: "normalizeInput",
    signature: "normalizeInput(value, locale?, options?): InputState",
    summary: "Limpia un campo de formulario en cada pulsación y mantiene válidos los valores parciales.",
    example: `import { normalizeInput } from "numberparrot";

normalizeInput("1.234,", "pt-BR");
// { text: "1.234,", value: 1234, valid: true, complete: false }

normalizeInput("١٢٫٥", "ar-EG");
// { text: "12٫5", value: 12.5, valid: true, complete: true }`,
    body: () => `
<p>Devuelve <code>{ text, value, valid, complete }</code> para un campo de formulario. <code>text</code> es el texto limpio del campo y <code>complete</code> es <code>false</code> mientras el usuario sigue escribiendo, por ejemplo justo después de un separador decimal. Opciones: <code>maxFractionDigits</code> (descarta los dígitos fraccionarios sobrantes) y <code>allowNegative</code> (<code>true</code> por defecto).</p>`,
  },
  {
    id: "get-locale-info",
    name: "getLocaleInfo",
    signature: "getLocaleInfo(locale?): LocaleInfo",
    summary: "Los símbolos que numberparrot usa para una configuración regional, directo de Intl.",
    example: `import { getLocaleInfo } from "numberparrot";

getLocaleInfo("de-CH");
// { locale: "de-CH", decimal: ".", group: "'", minusSign: "-",
//   percentSign: "%", exponent: "E", digits: "0123456789", numberingSystem: "latn" }`,
    body: () => `
<p>Devuelve <code>{ locale, numberingSystem, decimal, group, minusSign, plusSign, percentSign, exponent, digits }</code>, leído una sola vez de <code>Intl.NumberFormat#formatToParts()</code> y guardado en caché. El selector de configuración regional de cada página de la documentación se construye con ella.</p>`,
  },
  {
    id: "number-parse-error",
    name: "NumberParseError",
    signature: "class NumberParseError extends Error",
    summary: "Se lanza en modo estricto, con un código legible por máquina.",
    example: `import { parse, NumberParseError } from "numberparrot";

try {
  parse("1,23", "en-US", { strict: true });
} catch (error) {
  if (error instanceof NumberParseError) console.log(error.code); // "INVALID_GROUPING"
}`,
    body: () => `
<p>Se lanza en modo <code>strict</code>. Tiene <code>code</code>, <code>input</code> y <code>locale</code>.</p>
<div class="table-wrap"><table>
<thead><tr><th>Código</th><th>Significado</th></tr></thead>
<tbody>
<tr><td><code>EMPTY</code></td><td>La entrada está vacía o solo tiene espacios en blanco.</td></tr>
<tr><td><code>NOT_A_STRING</code></td><td>La entrada no es una cadena ni un número.</td></tr>
<tr><td><code>NO_DIGITS</code></td><td>La entrada no contiene dígitos.</td></tr>
<tr><td><code>INVALID_CHARACTER</code></td><td>Aparece un carácter inesperado dentro del número.</td></tr>
<tr><td><code>INVALID_SEPARATOR</code></td><td>Un separador no es válido para la configuración regional (modo estricto) o aparece dos veces seguidas.</td></tr>
<tr><td><code>MULTIPLE_DECIMALS</code></td><td>Más de un separador decimal.</td></tr>
<tr><td><code>MIXED_GROUPS</code></td><td>Dos separadores de grupo distintos en un mismo número.</td></tr>
<tr><td><code>INVALID_GROUPING</code></td><td>Separadores de grupo en el lugar equivocado, como <code>1,23</code> en en-US.</td></tr>
<tr><td><code>INVALID_SIGN</code></td><td>Signos o paréntesis duplicados o contradictorios.</td></tr>
<tr><td><code>INVALID_AFFIX</code></td><td>Texto antes o después del número que no es un signo, un porcentaje ni una moneda.</td></tr>
<tr><td><code>UNKNOWN_CURRENCY</code></td><td>El modo estricto encontró una moneda que no puede identificar.</td></tr>
<tr><td><code>CURRENCY_MISMATCH</code></td><td>La moneda escrita difiere de la opción <code>currency</code>.</td></tr>
<tr><td><code>PRECISION_LOSS</code></td><td>Convertir a unidades menores exigiría redondear (modo estricto).</td></tr>
<tr><td><code>OUT_OF_RANGE</code></td><td>El valor no es finito, o no es un entero seguro donde se requiere uno.</td></tr>
</tbody></table></div>`,
  },
];
