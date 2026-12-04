// Contenido en español de las guías y de la referencia de la API. Cada body es HTML plano;
// site/build.mjs lo envuelve en el diseño de referencia, agrega anclas a los títulos y una tabla
// de contenido, y convierte cada bloque <pre data-lang> en un marco de código resaltado. Las
// traducciones de pt.mjs, es.mjs y ja.mjs mantienen la misma estructura y el mismo código.
export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Un ejemplo de código, resaltado por site/build.mjs. */
export const code = (text, lang = "ts", title = lang === "sh" ? "Terminal" : `example.${lang}`) =>
  `<pre data-lang="${lang}" data-title="${esc(title)}"><code>${esc(text.trim())}</code></pre>`;

export const GUIDES = [
  {
    file: "parsefloat-comma-decimal-separator.html",
    nav: "parseFloat y las comas",
    title: "Por qué parseFloat lee mal los decimales con coma",
    description:
      'Qué hacen parseFloat y Number con "1,5" y "1.234,56", por qué cambiar caracteres no lo arregla y cómo leer un número con su configuración regional.',
    summary: "Por qué parseFloat devuelve 1.234 para 1.234,56, y la solución.",
    body: () => `
<p class="lead"><code>parseFloat</code> no falla con los números escritos con coma como separador decimal. Hace algo peor: devuelve un número incorrecto.</p>

<h2>Qué hace realmente parseFloat</h2>
<p><code>parseFloat</code> lee caracteres desde el inicio de la cadena mientras parezcan un número en inglés, luego se detiene y devuelve lo que tenga. Nunca reporta un error por el resto de la cadena.</p>
${code(`parseFloat("1,5");           // 1      (se detiene en ",")
parseFloat("1.234,56");      // 1.234  (se detiene en el segundo ".")
parseFloat("1'234.56");      // 1      (se detiene en "'")
parseFloat("12,34,567.89");  // 12     (se detiene en ",")
parseFloat("R$ 10,00");      // NaN    (empieza con "R")`)}
<p class="callout warn">Un número incorrecto es más peligroso que <code>NaN</code>: <code>1.234</code> pasa todas las comprobaciones de <code>isNaN</code> y termina sin hacer ruido en tu base de datos, tu factura o tu gráfica.</p>

<h2>Number() es más estricto, pero no más listo</h2>
${code(`Number("1,5");       // NaN
Number("1.234,56");  // NaN
Number("1 234");     // NaN`)}
<p><code>Number</code> rechaza la cadena completa, lo cual es más seguro, pero igual solo entiende un formato: el punto como separador decimal y ninguna agrupación.</p>

<h2>Por qué replace(",", ".") no basta</h2>
<p>La respuesta más común en internet es cambiar la coma por un punto. Funciona con <code>"1,5"</code> y falla con todo lo demás:</p>
<div class="table-wrap"><table>
<thead><tr><th>Entrada</th><th>Significado</th><th><code>Number(s.replace(",", "."))</code></th></tr></thead>
<tbody>
<tr><td><code>1,5</code></td><td>1.5 (de-DE)</td><td class="good">1.5</td></tr>
<tr><td><code>1.234,56</code></td><td>1234.56 (pt-BR)</td><td class="bad">NaN</td></tr>
<tr><td><code>1,234</code></td><td>1234 (en-US)</td><td class="bad">1.234</td></tr>
<tr><td><code>1 234,56</code></td><td>1234.56 (fr-FR)</td><td class="bad">NaN</td></tr>
<tr><td><code>R$ 10,00</code></td><td>10 (pt-BR)</td><td class="bad">NaN</td></tr>
</tbody></table></div>
<p>Quitar antes todos los puntos (<code>s.replace(/\\./g, "").replace(",", ".")</code>) arregla la entrada brasileña y corrompe en silencio la entrada en inglés, donde el punto es el separador decimal. No existe un cambio de caracteres que sirva para todas las configuraciones regionales, porque el significado de <code>.</code> y <code>,</code> depende de quién escribió el número.</p>


<h2>La solución</h2>
<p>Interpreta con la configuración regional en la que se escribió el número. numberparrot obtiene los separadores de <code>Intl.NumberFormat</code> y valida la cadena completa:</p>
${code(`import { parse } from "numberparrot";

parse("1,5", "pt-BR");           // 1.5
parse("1.234,56", "pt-BR");      // 1234.56
parse("1'234.56", "de-CH");      // 1234.56
parse("12,34,567.89", "en-IN");  // 1234567.89

// El modo estricto lanza un error con la razón en lugar de devolver NaN
parse("1,23", "en-US", { strict: true }); // NumberParseError: INVALID_GROUPING`)}

<h2>Comparación</h2>
<div class="table-wrap"><table>
<thead><tr><th>Entrada</th><th>Configuración regional</th><th>parseFloat</th><th>Number</th><th>numberparrot</th></tr></thead>
<tbody>
<tr><td><code>1,5</code></td><td>pt-BR</td><td class="bad">1</td><td class="bad">NaN</td><td class="good">1.5</td></tr>
<tr><td><code>1.234,56</code></td><td>de-DE</td><td class="bad">1.234</td><td class="bad">NaN</td><td class="good">1234.56</td></tr>
<tr><td><code>1 234,56</code></td><td>fr-FR</td><td class="bad">1</td><td class="bad">NaN</td><td class="good">1234.56</td></tr>
<tr><td><code>-1.234,56</code></td><td>it-IT</td><td class="bad">-1.234</td><td class="bad">NaN</td><td class="good">-1234.56</td></tr>
</tbody></table></div>

<h2>Cuando no conoces la configuración regional</h2>
<p>Para un valor pegado, <code>detect()</code> deduce el separador decimal a partir de la propia cadena e indica cuando no puede estar seguro. Para una columna completa de un CSV, <code>parseColumn()</code> deja que las celdas claras decidan por las que no lo son:</p>
${code(`import { detect, parseColumn } from "numberparrot";

detect("1.234,56").value;  // 1234.56, confidence 0.95
detect("1,234");           // ambiguous: true, alternatives [1234, 1.234]

parseColumn(["1,234", "12,5", "1.000,00"]).values;
// [1.234, 12.5, 1000]: "12,5" muestra que la coma es el separador decimal`)}

<h2>En un campo de formulario</h2>
<p><code>tryParse</code> nunca lanza y explica por qué se rechazó un valor, lo cual es útil para los mensajes de validación:</p>
${code(`import { createParser } from "numberparrot";

const local = createParser(navigator.language); // por ejemplo "pt-BR"
input.addEventListener("change", () => {
  const result = local.tryParse(input.value);
  input.setCustomValidity(result.ok ? "" : \`Not a number here: \${result.message}\`);
});`)}
`,
  },
  {
    file: "parse-localized-number-javascript.html",
    nav: "Leer la salida de Intl",
    title: "Leer números de vuelta desde Intl.NumberFormat",
    description:
      "Intl.NumberFormat escribe números en cualquier configuración regional, pero no puede leerlos de vuelta. Qué lo hace difícil y cómo lo resuelve numberparrot con los mismos datos de Intl.",
    summary: "Lee de vuelta lo que escriben toLocaleString e Intl.NumberFormat.",
    body: () => `
<p class="lead"><code>toLocaleString()</code> e <code>Intl.NumberFormat</code> pueden escribir un número en cualquier configuración regional. Nada incorporado puede leerlo de vuelta.</p>

<h2>El viaje de ida y vuelta roto</h2>
${code(`const text = (1234567.891).toLocaleString("fr-FR"); // "1 234 567,891"
parseFloat(text); // 1
Number(text);     // NaN`)}

<h2>Por qué una expresión regular rápida no sobrevive a las configuraciones regionales reales</h2>
<p>Un truco popular consiste en pedirle a <code>Intl.NumberFormat</code> los caracteres de grupo y de decimal con <code>formatToParts</code> y reemplazarlos. Es la idea correcta, pero los detalles muerden:</p>
<ul>
<li><strong>Caracteres invisibles.</strong> fr-FR agrupa con un espacio fino de no separación (U+202F), ru-RU y sv-SE con un espacio de no separación (U+00A0). Los usuarios escriben un espacio normal. Una expresión regular construida con el carácter de Intl no coincidirá con lo que la gente escribe.</li>
<li><strong>Apóstrofos.</strong> de-CH agrupa con un apóstrofo, que se imprime como <code>'</code> o como una comilla simple derecha según la versión de ICU.</li>
<li><strong>Agrupación india.</strong> en-IN y hi-IN escriben <code>12,34,567.89</code>: grupos de dos después de los primeros tres dígitos.</li>
<li><strong>Otros dígitos.</strong> ar-EG imprime dígitos arabigoíndicos con los separadores <code>٫</code> y <code>٬</code>, fa-IR dígitos persas, e Intl inserta marcas bidi invisibles alrededor del signo menos.</li>
<li><strong>Signos.</strong> sv-SE imprime el signo menos U+2212, no un guion. Los formatos contables usan paréntesis.</li>
</ul>

<h2>La solución</h2>
<p>numberparrot hace el trabajo de <code>formatToParts</code> una sola vez por configuración regional, lo guarda en caché y resuelve todos los casos anteriores:</p>
${code(`import { parse } from "numberparrot";

const locales = ["fr-FR", "de-CH", "en-IN", "ar-EG", "sv-SE", "ja-JP"];
for (const locale of locales) {
  const text = new Intl.NumberFormat(locale).format(-1234567.891);
  console.log(locale, text, parse(text, locale)); // siempre -1234567.891
}`)}
<p>Las pruebas ejecutan este viaje de ida y vuelta con 17 configuraciones regionales y más de 80 valores en estilos decimal, científico, porcentaje, moneda y contable.</p>

<h2>Garantía de ida y vuelta</h2>
<p>Para valores impresos con suficientes dígitos significativos (17), la lectura devuelve exactamente el mismo número de JavaScript. Las pruebas lo comprueban con 17 configuraciones regionales en estilos decimal, científico, porcentaje, moneda y contable:</p>
${code(`const nf = new Intl.NumberFormat("fr-FR", { maximumSignificantDigits: 17 });
const value = 0.1 + 0.2;
parse(nf.format(value), "fr-FR") === value; // true`)}

<h2>Sistemas de numeración y extensiones</h2>
${code(`parse(new Intl.NumberFormat("th-TH-u-nu-thai").format(1234.5), "th-TH-u-nu-thai"); // 1234.5
parse(new Intl.NumberFormat("hi-IN-u-nu-deva").format(1234.5), "hi-IN-u-nu-deva"); // 1234.5`)}

<h2>Mira los datos de la configuración regional</h2>
${code(`import { getLocaleInfo } from "numberparrot";

getLocaleInfo("de-CH");
// { locale: "de-CH", decimal: ".", group: "'", minusSign: "-",
//   percentSign: "%", exponent: "E", digits: "0123456789", numberingSystem: "latn" }`)}

<h2>Interpreta muchos valores rápido</h2>
${code(`import { createParser } from "numberparrot";

const sv = createParser("sv-SE");
rows.map((row) => sv.parse(row.amount));`)}
`,
  },
  {
    file: "parse-currency-string-javascript.html",
    nav: "Cadenas de moneda",
    title: "Cadenas de moneda y centavos exactos",
    description:
      'Cómo obtener el monto y el código ISO de precios como "R$ 1.234,56" o "($1,234.56)", con unidades menores enteras para dinero.',
    summary: "Monto y código ISO a partir de cadenas como R$ 1.234,56, € y ₹.",
    body: () => `
<p class="lead">Los precios vienen con símbolos, códigos, espacios y paréntesis. Así se obtienen el monto y la moneda de forma segura.</p>

<h2>El enfoque que falla: quitar todo lo que no sea un dígito</h2>
${code(`const toNumber = (s) => parseFloat(s.replace(/[^0-9.-]/g, ""));

toNumber("$1,234.56");     // 1234.56   bien
toNumber("R$ 1.234,56");   // 1.23456   mal
toNumber("1 234,56 €");    // 123456    mal
toNumber("($1,234.56)");   // 1234.56   signo incorrecto`)}
<p>La expresión regular no puede saber si <code>.</code> y <code>,</code> son separadores decimales o de grupo, descarta los paréntesis contables y tira la moneda.</p>

<h2>La solución: parseCurrency</h2>
${code(`import { parseCurrency } from "numberparrot";

parseCurrency("R$ 1.234,56", "pt-BR");
// { amount: 1234.56, currency: "BRL", symbol: "R$", fractionDigits: 2 }

parseCurrency("1 234,56 €", "fr-FR");    // { amount: 1234.56, currency: "EUR", ... }
parseCurrency("₹12,34,567.89", "en-IN"); // { amount: 1234567.89, currency: "INR", ... }
parseCurrency("CHF 1'234.50", "de-CH");  // { amount: 1234.5, currency: "CHF", ... }
parseCurrency("($1,234.56)", "en-US");   // { amount: -1234.56, currency: "USD", ... }
parseCurrency("1.234,56 EUR", "de-DE");  // los códigos ISO también funcionan`)}
<p>Los símbolos se resuelven con <code>Intl</code> para la configuración regional, así que el mismo <code>$</code> significa USD en en-US, CAD en en-CA y MXN en es-MX. Un texto de moneda desconocido da <code>currency: null</code>, o un error en modo estricto.</p>

<h2>Centavos exactos para dinero</h2>
<p>Nunca multipliques un decimal flotante por 100 para obtener centavos: <code>0.29 * 100</code> es <code>28.999999999999996</code>. Pide mejor unidades menores; numberparrot desplaza los dígitos decimales como texto:</p>
${code(`parseCurrency("0,29", "pt-BR", { toMinorUnits: true }).amount;    // 29
parseCurrency("R$ 19,99", "pt-BR", { toMinorUnits: true }).amount; // 1999
parseCurrency("¥1,235", "ja-JP", { toMinorUnits: true }).amount;   // 1235 (JPY no tiene unidad menor)
parseCurrency("$1.005", "en-US", { toMinorUnits: true, strict: true });
// lanza PRECISION_LOSS: USD tiene 2 decimales`)}

<h2>Moneda predeterminada</h2>
${code(`parseCurrency("12,50", "pt-BR", { currency: "BRL" });
// { amount: 12.5, currency: "BRL", symbol: null, fractionDigits: 2 }`)}
`,
  },
  {
    file: "arabic-digits-to-number-javascript.html",
    nav: "Otras escrituras de dígitos",
    title: "Dígitos árabes, persas y de otras escrituras",
    description:
      "Cómo lee numberparrot los dígitos arabigoíndicos, persas, devanagari, tailandeses y de ancho completo, con los separadores decimal y de grupo árabes.",
    summary: "١٬٢٣٤٫٥٦ y ۱۲۳٫۴۵ a números reales.",
    body: () => `
<p class="lead">Los dígitos arabigoíndicos y persas son dígitos de verdad, e <code>Intl.NumberFormat</code> los imprime por defecto en configuraciones regionales como ar-EG y fa-IR. JavaScript no puede leerlos de vuelta.</p>

<h2>El problema</h2>
${code(`const text = new Intl.NumberFormat("ar-EG").format(1234.56); // "١٬٢٣٤٫٥٦"
Number(text);     // NaN
parseFloat(text); // NaN
Number("١٢٣");    // NaN`)}

<h2>El truco habitual y sus huecos</h2>
<p>Un fragmento común convierte cada dígito con su código de carácter:</p>
${code(`const toLatin = (s) =>
  s.replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x0660)
   .replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x06f0);

Number(toLatin("١٢٣"));        // 123, bien
Number(toLatin("١٬٢٣٤٫٥٦"));   // NaN: ٬ y ٫ siguen ahí`)}
<p>Además se le escapan el separador decimal árabe <code>٫</code> (U+066B), el separador de millares árabe <code>٬</code> (U+066C), las marcas bidi invisibles que Intl coloca alrededor del signo menos, el signo de porcentaje árabe <code>٪</code> y todas las demás escrituras: devanagari, bengalí, tailandés, ancho completo y más.</p>

<h2>La solución</h2>
${code(`import { parse } from "numberparrot";

parse("١٬٢٣٤٫٥٦", "ar-EG");      // 1234.56
parse("۱۲۳٫۴۵", "fa-IR");         // 123.45
parse("١٥٪", "ar-EG");            // 0.15
parse("१२,३४,५६७.८९", "hi-IN");   // 1234567.89 (devanagari)
parse("๑,๒๓๔.๕", "th-TH");       // 1234.5 (tailandés)
parse("১,২৩৪.৫", "bn-BD");        // 1234.5 (bengalí)
parse("１２３４．５", "ja-JP");    // 1234.5 (ancho completo)`)}
<p>Se admite cada dígito decimal de Unicode, sin importar la configuración regional que pases. El texto con escrituras mezcladas también funciona: <code>parse("١٢٣", "en-US")</code> es <code>123</code>.</p>

<h2>Normaliza mientras el usuario escribe</h2>
${code(`import { normalizeInput } from "numberparrot";

normalizeInput("١٢٫٥", "ar-EG");
// { text: "12٫5", value: 12.5, valid: true, complete: true }`)}
`,
  },
  {
    file: "compact-number-abbreviations-javascript.html",
    nav: "1.5K y 2,5 Mio.",
    title: "Interpreta 1.5K, 2.5M y 1,5 Mio. en JavaScript",
    description:
      "Convierte números compactos como 1.5K, 2.5M, 2,5 Mio. o 3億 en números reales con las palabras de cada configuración regional, y mira por qué falla una expresión regular para k y m.",
    summary: "1.5K, 2,5 Mio. y 3億 a números reales, en todas las configuraciones regionales.",
    body: () => `
<p class="lead"><code>Intl.NumberFormat</code> imprime 1500 como <code>1.5K</code> en notación compacta. Convertir ese texto de vuelta en 1500 queda por tu cuenta, y la mayoría del código se queda sin avisar con el 1.5 y descarta la K.</p>

<h2>Qué hace parseFloat con un sufijo</h2>
${code(`parseFloat("1.5K");    // 1.5   (la K se ignora)
parseFloat("2,5 Mio."); // 2     (se detiene en la coma)
Number("1.5K");        // NaN`)}
<p class="callout warn">Un número incorrecto es peor que <code>NaN</code>. Una gráfica que muestra 1.5 donde los datos dicen 1,500 se ve bien hasta que alguien la lee.</p>

<h2>Por qué una tabla de k, m y b no basta</h2>
<p>La solución común es un pequeño mapa de <code>k</code>, <code>m</code> y <code>b</code> a potencias de diez. Funciona en inglés y falla en todas partes, porque cada idioma tiene sus propias palabras compactas, y la misma letra puede significar cosas distintas:</p>
<div class="table-wrap"><table>
<thead><tr><th>Texto</th><th>Configuración regional</th><th>Significado</th></tr></thead>
<tbody>
<tr><td><code>1.5K</code></td><td>en-US</td><td>1500</td></tr>
<tr><td><code>2,5 Mio.</code></td><td>de-DE</td><td>2500000</td></tr>
<tr><td><code>1,5 mil</code></td><td>es-ES, pt-BR</td><td>1500</td></tr>
<tr><td><code>1,5 M</code></td><td>es-ES</td><td>1500000</td></tr>
<tr><td><code>1,5 mi</code></td><td>pt-BR</td><td>1500000</td></tr>
<tr><td><code>1.5万</code></td><td>ja-JP</td><td>15000</td></tr>
</tbody></table></div>
<p>Un mapa basado en letras no lee <code>mi</code> y lee <code>M</code> en español como millón solo por suerte. El japonés agrupa los dígitos de diez mil en diez mil (<code>万</code>), no de mil en mil, así que hasta la potencia de diez es distinta.</p>

<h2>La solución</h2>
<p>Pasa la configuración regional en la que se escribió el número. numberparrot lee las palabras compactas de esa configuración regional desde el propio <code>Intl.NumberFormat</code>, así que no hay ninguna lista que mantener al día, y multiplica los dígitos como texto, así que no hay deriva de punto flotante:</p>
${code(`import { parse } from "numberparrot";

parse("1.5K", "en-US");        // 1500
parse("1.15B", "en-US");       // 1150000000
parse("2,5 Mio.", "de-DE");    // 2500000
parse("1,5 mil", "pt-BR");     // 1500
parse("1.5万", "ja-JP");        // 15000
parse("1.5k", "en-US");        // 1500 (mayúsculas o minúsculas, cuando solo cabe una lectura)`)}

<h2>Moneda, columnas y configuraciones regionales desconocidas</h2>
<p>Las palabras compactas funcionan junto a una moneda, en <code>detect</code> y en <code>parseColumn</code>, donde cuentan las palabras de cualquier configuración regional candidata:</p>
${code(`import { parseCurrency, detect, parseColumn } from "numberparrot";

parseCurrency("$1.5K", "en-US");
// { amount: 1500, currency: "USD", symbol: "$", fractionDigits: 2 }

detect("1,5 Mio.").value;                       // 1500000
parseColumn(["1,5 Mio.", "2 Mrd."]).values;     // [1500000, 2000000000]`)}

<h2>Modo estricto</h2>
<p>En modo estricto solo se aceptan las palabras compactas exactas de la configuración regional, con las mayúsculas y minúsculas exactas con que las imprime Intl. Cualquier otra cosa lanza un error, así que nunca se adivina una <code>k</code> minúscula ni una palabra de otro idioma:</p>
${code(`parse("1.5K", "en-US", { strict: true });  // 1500
parse("1.5k", "en-US", { strict: true });  // lanza UNKNOWN_CURRENCY`)}

<h2>Qué garantiza</h2>
<p>Las pruebas dan formato a valores con <code>notation: "compact"</code>, corto y largo, en 17 configuraciones regionales y los leen de vuelta. El resultado es el valor exacto o <code>NaN</code>, nunca un número distinto.</p>
`,
  },
];

export { API } from "./es-api.mjs";
