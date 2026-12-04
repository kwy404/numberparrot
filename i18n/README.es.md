<p align="right"><a href="https://github.com/kwy404/numberparrot/blob/main/README.md">English</a> | <a href="https://github.com/kwy404/numberparrot/blob/main/i18n/README.pt-BR.md">Português (Brasil)</a> | <b>Español</b> | <a href="https://github.com/kwy404/numberparrot/blob/main/i18n/README.ja.md">日本語</a></p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://cdn.jsdelivr.net/gh/kwy404/numberparrot@main/assets/banner-dark.svg">
    <img src="https://cdn.jsdelivr.net/gh/kwy404/numberparrot@main/assets/banner.svg" width="880" alt="Banner de numberparrot con Pico el loro">
  </picture>
</p>

<h1 align="center">numberparrot</h1>

<p align="center">
  <b><code>parseFloat("1.234,56")</code> devuelve <code>1.234</code>. numberparrot devuelve <code>1234.56</code>.</b><br>
  Lee de vuelta como números de JavaScript los números y precios escritos en cualquier configuración regional, con los datos de <code>Intl</code> que tu entorno ya tiene.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/numberparrot"><img src="https://img.shields.io/npm/v/numberparrot?color=2FBF71&label=npm" width="80" alt="versión en npm"></a>
  <a href="https://www.npmjs.com/package/numberparrot"><img src="https://img.shields.io/npm/dm/numberparrot" alt="descargas mensuales en npm"></a>
  <a href="https://github.com/kwy404/numberparrot/actions/workflows/ci.yml"><img src="https://github.com/kwy404/numberparrot/actions/workflows/ci.yml/badge.svg" width="92" alt="estado del CI"></a>
  <a href="https://github.com/kwy404/numberparrot/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" width="78" alt="licencia MIT"></a>
</p>

<p align="center">
  <a href="https://kwy404.github.io/numberparrot/"><b>Pruébalo en vivo: pega cualquier número o columna en la página de inicio</b></a>
</p>

## Instalación

```sh
npm install numberparrot
```

Cero dependencias. ESM, CommonJS y tipos de TypeScript. Node.js 18 y posteriores, Deno, Bun y navegadores modernos. Cerca de 7 kB comprimido toda la biblioteca, 4 kB solo `parse`.

## Inicio rápido

```ts
import { parse, parseCurrency, parseColumn } from "numberparrot";

parse("1.234,56", "pt-BR");       // 1234.56
parse("1 234,56", "fr-FR");       // 1234.56 (cualquier tipo de espacio)
parse("1'234.56", "de-CH");       // 1234.56
parse("12,34,567.89", "en-IN");   // 1234567.89
parse("١٬٢٣٤٫٥٦", "ar-EG");       // 1234.56
parse("(1.234,56)", "de-DE");     // -1234.56
parse("1.234,56", "en-US");       // NaN: no es un número en-US
parse("1,5 Mio.", "de-DE");       // 1500000 (las palabras compactas también se leen)
parse("2.5K", "en-US");           // 2500

parseCurrency("R$ 1.234,56", "pt-BR");
// { amount: 1234.56, currency: "BRL", symbol: "R$", fractionDigits: 2 }

parseColumn(["1,234", "12,5", "1.000,00"]).values;
// [1.234, 12.5, 1000]: "12,5" muestra que la coma es el separador decimal
```

`parse` nunca adivina. La entrada que no encaja con la configuración regional devuelve `NaN`, o lanza un `NumberParseError` con la razón en modo `strict`.

## Qué resuelve

- **Cualquier configuración regional** que conozca el `Intl` de tu entorno: los separadores, dígitos y símbolos vienen de `Intl.NumberFormat`.
- **Precios** con símbolos o códigos ISO a cualquier lado, y centavos enteros exactos con `toMinorUnits` (`"0,29"` es `29`, nunca `28.999999999999996`).
- **Números compactos** como `1.5K`, `2,5 Mio.`, `1,2 mil` y `3億`: la palabra viene de `Intl.NumberFormat` con `notation: "compact"`, así que sigue la configuración regional, y nunca se descarta en silencio.
- **Cualquier dígito**: arabigoíndicos, persas, devanagari, bengalíes, tailandeses, de ancho completo y todos los demás dígitos Unicode.
- **Negativos contables** entre paréntesis, con el menos al final y con el signo menos Unicode.
- **Formatos desconocidos**: `detect()` lee un valor y señala la ambigüedad real como `"1,234"`; `parseColumn()` lee una columna entera.
- **Campos de formulario**: `normalizeInput()` limpia un campo en cada pulsación y mantiene válidos los valores parciales como `"1.234,"`.

## API

| Función | Qué hace |
| --- | --- |
| `parse(input, locale?, options?)` | Lee un número. `NaN` si no es un número válido en la configuración regional. |
| `tryParse(input, locale?, options?)` | Como `parse`, pero devuelve `{ ok, value, code, message }` y nunca lanza. |
| `parseCurrency(input, locale?, options?)` | Monto, código ISO y símbolo de un precio. `toMinorUnits` da centavos enteros. |
| `detect(input, candidates?)` | Deduce el separador decimal de un valor desconocido, con una confianza y las otras lecturas. |
| `parseColumn(values, candidates?)` | Lee una columna en un formato desconocido. Las celdas claras deciden por las ambiguas; las que desentonan quedan en `invalid`. |
| `isValid(input, locale?, options?)` | `true` cuando `parse` devolvería un número. |
| `createParser(locale?, options?)` | Las funciones anteriores ligadas a una configuración regional, resuelta una sola vez. |
| `normalizeInput(value, locale?, options?)` | Limpia lo que el usuario está escribiendo e indica si está completo. |
| `getLocaleInfo(locale?)` | Los símbolos decimal, de grupo, menos y porcentaje, y los dígitos de una configuración regional. |

Opciones: `strict` (lanza con una razón, solo separadores exactos), `keepPercent` (`"15%"` es `15`), `looseGrouping` (acepta grupos en cualquier posición). Todas las opciones y códigos de error están en la [referencia de la API](https://kwy404.github.io/numberparrot/api.html).

## Guías

- [Por qué parseFloat lee mal los decimales con coma](https://kwy404.github.io/numberparrot/parsefloat-comma-decimal-separator.html)
- [Leer números de vuelta desde Intl.NumberFormat](https://kwy404.github.io/numberparrot/parse-localized-number-javascript.html)
- [Cadenas de moneda y centavos exactos](https://kwy404.github.io/numberparrot/parse-currency-string-javascript.html)
- [Dígitos árabes, persas y de otras escrituras](https://kwy404.github.io/numberparrot/arabic-digits-to-number-javascript.html)
- [Interpreta 1.5K, 2.5M y 1,5 Mio. en JavaScript](https://kwy404.github.io/numberparrot/compact-number-abbreviations-javascript.html)

## Contribuir

Los issues y pull requests son bienvenidos. Consulta [CONTRIBUTING.md](https://github.com/kwy404/numberparrot/blob/main/CONTRIBUTING.md) y el [CHANGELOG](https://github.com/kwy404/numberparrot/blob/main/CHANGELOG.md).

## Más de kwy404

- [Monsoon](https://kwy404.github.io/monsoon/): CSS utility-first sin paso de compilación
- [Voodoo.js](https://kwy404.github.io/Voodoo.js/): HTML reactivo sin paso de compilación
- [breakhound](https://kwy404.github.io/breakhound/): encuentra errores en bibliotecas de JavaScript de forma automática
- [vueleap](https://kwy404.github.io/vueleap/): migra código de Vue 2 a Vue 3
- [graphemely](https://kwy404.github.io/graphemely/): trunca, corta y cuenta cadenas con emoji de forma segura
- [edgegoat](https://kwy404.github.io/edgegoat/): entradas de prueba con casos límite para fechas, unicode y números
- [cookieowl](https://kwy404.github.io/cookieowl/): un banner de consentimiento de cookies que bloquea los rastreadores hasta recibir el consentimiento
- [installkite](https://kwy404.github.io/installkite/): hace que un sitio web sea instalable y funcione sin conexión
- [a11ymedic](https://kwy404.github.io/a11ymedic/): un verificador de accesibilidad que explica cada corrección
- [fontsketch](https://kwy404.github.io/fontsketch/): convierte tu letra manuscrita en una fuente, en el navegador
- [kastor](https://kwy404.github.io/kastor/): un ORM de TypeScript para muchas bases de datos

## Autor

Hecho por Alexandre Kohler ([GitHub](https://github.com/kwy404), [LinkedIn](https://www.linkedin.com/in/alexandre-silva-173687256/)). El sitio está construido con [Monsoon](https://kwy404.github.io/monsoon/), [Voodoo.js](https://kwy404.github.io/Voodoo.js/) y [glyphfox](https://kwy404.github.io/glyphfox/), y está disponible en inglés, portugués, español y japonés.

## Licencia

[MIT](https://github.com/kwy404/numberparrot/blob/main/LICENSE) © 2026 Alexandre Kohler. Pico el loro y las ilustraciones de `assets/` tienen la misma licencia.
