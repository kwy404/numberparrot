// Writes the README banners (assets/banner.svg and banner-dark.svg) and the HTML templates of the
// social images (scripts/templates/og.html and social-preview.html) from the booth art the site
// uses. Render the templates to PNG with: bash scripts/render-images.sh
//
//   node scripts/social.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DARK, LIGHT, boothBack, boothFront, picoHead } from "../site/art.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const SANS = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const MONO = "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace";

const vars = (t) => Object.entries(t).map(([k, v]) => `--c-${k}:${v}`).join(";");
const at = (svg, x, y, w, h) => svg.replace(/^<svg /, `<svg x="${x}" y="${y}" width="${w}" height="${h}" `).replace(/class="[^"]*"/, "");

function banner(t, dark) {
  const sx = 0.66;
  const bw = 640 * sx;
  const bh = 440 * sx;
  const x0 = 1280 - bw - 48;
  const y0 = (400 - bh) / 2;
  const back = boothBack("ON AIR").replace('class="np-lamp-glass"', "").replace(/class="[^"]*"/g, "")
    .replace("<text x=\"0\" y=\"6\" text-anchor=\"middle\" >", `<text x="0" y="7" text-anchor="middle" font-family="${SANS}" font-size="21" font-weight="800" letter-spacing="3" fill="#fff">`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="400" viewBox="0 0 1280 400" role="img" aria-label="numberparrot banner with Pico the parrot in an interpreting booth">
  <title>numberparrot: read numbers written in any locale</title>
  <style>svg{${vars(t)}}.lt{font:800 20px ${SANS};letter-spacing:.14em;fill:#fff}</style>
  <rect width="1280" height="400" rx="28" fill="var(--c-bg)"/>
  <g opacity=".5" fill="var(--c-steel)">${Array.from({ length: 58 }, (_, i) => `<circle cx="${22 + i * 22}" cy="22" r="1.4"/>`).join("")}</g>
  <text x="64" y="120" font-family="${SANS}" font-size="78" font-weight="800" fill="var(--c-ink)" letter-spacing="-2">number<tspan fill="${dark ? t.lime : "#5d7f00"}">parrot</tspan></text>
  <text x="66" y="170" font-family="${SANS}" font-size="28" fill="var(--c-soft)">Read numbers written in any locale</text>
  <g font-family="${MONO}" font-size="24">
    <rect x="64" y="212" width="640" height="104" rx="14" fill="var(--c-screen)"/>
    <text x="90" y="256" fill="${dark ? "#7f9a3a" : "#94a85a"}">parseFloat("1.234,56")</text>
    <text x="470" y="256" fill="#ff8a72" font-weight="700">// 1.234</text>
    <text x="90" y="296" fill="${dark ? "#cdf65a" : "#d4f26a"}">parse("1.234,56", "pt-BR")</text>
    <text x="470" y="296" fill="${dark ? "#cdf65a" : "#d4f26a"}" font-weight="700">// 1234.56</text>
  </g>
  <g transform="translate(${x0} ${y0}) scale(${sx})">
    <clipPath id="c"><rect width="640" height="440" rx="22"/></clipPath>
    <g clip-path="url(#c)">${at(back, 0, 0, 640, 440)}${at(picoHead(""), 196, 100, 248, 248)}${at(boothFront(), 0, 0, 640, 440)}</g>
    <rect width="640" height="440" rx="22" fill="none" stroke="var(--c-frame)" stroke-width="5"/>
  </g>
</svg>
`;
}
writeFileSync(join(root, "assets/banner.svg"), banner(LIGHT, false));
writeFileSync(join(root, "assets/banner-dark.svg"), banner(DARK, true));

function page(name, w, h) {
  return `<!doctype html>
<html lang="en" data-theme="light">
<head><meta charset="utf-8"><title>numberparrot ${name}</title>
<link rel="stylesheet" href="../../docs/fonts/fonts.css">
<link rel="stylesheet" href="../../docs/site.css">
<link rel="stylesheet" href="card.css">
<style>:root{--w:${w}px;--h:${h}px}</style></head>
<body class="np-card-img">
  <div class="np-card-copy">
    <p class="np-plate"><span class="np-chan">CH 1</span> Simultaneous interpreting for numbers</p>
    <p class="np-card-brand"><span class="np-word">number<b>parrot</b></span><span class="np-card-ver">v${pkg.version}</span></p>
    <h1>Read numbers written in any locale</h1>
    <p class="np-card-sub"><code>parseFloat("1.234,56")</code> returns 1.234. numberparrot returns 1234.56.</p>
    <p class="np-card-url">kwy404.github.io/numberparrot</p>
  </div>
  <div class="np-booth np-card-art" data-on="true">${boothBack("ON AIR")}<span class="np-pico">${picoHead()}</span>${boothFront()}</div>
</body>
</html>
`;
}
mkdirSync(join(here, "templates"), { recursive: true });
writeFileSync(join(here, "templates/og.html"), page("og image", 1200, 630));
writeFileSync(join(here, "templates/social-preview.html"), page("social preview", 1280, 640));
writeFileSync(
  join(here, "templates/card.css"),
  `/* Layout of the social images; the art and colors come from docs/site.css. */
html, body { margin: 0; width: var(--w); height: var(--h); overflow: hidden; }
.np-card-img { display: grid; grid-template-columns: 1fr 470px; align-items: center; gap: 36px; box-sizing: border-box; padding: 40px 56px 40px 64px; }
.np-card-brand { display: flex; align-items: center; gap: 12px; margin: 0 0 18px; }
.np-card-brand .np-word { font-size: 34px; }
.np-card-ver { padding: 2px 10px; border: 2px solid var(--c-line); border-radius: 99px; font: 700 16px var(--f-mono); color: var(--c-soft); }
.np-card-img h1 { font: 800 54px/1.05 var(--f-display); font-stretch: 114%; letter-spacing: -.02em; margin: 0; }
.np-card-sub { margin: 18px 0 0; font: 500 21px/1.5 var(--f-body); color: var(--c-soft); }
.np-card-url { margin: 18px 0 0; font: 700 18px var(--f-mono); color: var(--c-limeink); }
.np-card-art { width: 470px; }
`,
);
console.log("wrote assets/banner.svg, banner-dark.svg and scripts/templates/*");
