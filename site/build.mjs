// Generates the static site in docs/ (GitHub Pages): the home page, the API reference, the
// guides and the 404 page in four languages (en at the root, then pt/, es/ and ja/), plus the
// search indexes, the sitemap and robots.txt.
//
//   node site/build.mjs
//
// Every page shares the layout below, so titles, descriptions, canonical and hreflang links,
// Open Graph, Twitter and JSON-LD stay complete and unique per language. Strings come from
// site/i18n/<lang>.json, the guides and the API reference from site/content/<lang>.mjs. The
// interactive parts (the floor microphone, the hall board, the verbatim record, search, the
// locale picker) are prerendered here with the same pure functions the browser runs
// (docs/board-model.js), so every page is complete without JavaScript and Voodoo.js only takes
// over. Styling is docs/site.css on top of Monsoon; the icons are glyphfox.
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHighlighter } from 'shiki';
import { boothBack, boothFront, hemicycle, icon, lostScene, picoHead, seatPositions, sprite } from './art.mjs';
import {
  EXAMPLES, PASTES, PLACES, REGIONS, boardState, cityName, computePaste, localeCard, record, regionName, setStrings,
} from '../docs/board-model.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

// Asset versioning: every local script and stylesheet is linked with ?v=<hash of the sources>, and the
// module imports inside docs/site.js and docs/board-model.js carry the same hash, so a browser never runs a
// cached old script against new markup. The hash covers the assets and every text the pages are built from.
const ASSET_FILES = ['site.css', 'site.js', 'board-model.js', 'numberparrot.js', 'seasons.js', 'fonts/fonts.css'];
const VERSIONED = /(from\s+|import\()(["'])(\.\/[\w.-]+\.js)(?:\?v=[0-9a-f]+)?\2/g;
const bare = (s) => s.replace(/\?v=[0-9a-f]{6,}/g, '');
const sourcesOf = (dir, ext) => readdirSync(join(root, dir)).filter((f) => f.endsWith(ext)).sort().map((f) => `${dir}/${f}`);
const ASSET_V = (() => {
  const h = createHash('sha256');
  for (const f of [...ASSET_FILES.map((x) => `docs/${x}`), ...sourcesOf('site/i18n', '.json'), ...sourcesOf('site/content', '.mjs')]) {
    h.update(f).update(bare(readFileSync(join(root, f), 'utf8')));
  }
  return h.digest('hex').slice(0, 10);
})();
for (const f of ['site.js', 'board-model.js']) {
  const file = join(root, 'docs', f);
  const before = readFileSync(file, 'utf8');
  const after = before.replace(VERSIONED, (_, pre, q, path) => `${pre}${q}${path}?v=${ASSET_V}${q}`);
  if (after !== before) writeFileSync(file, after);
}
const v = (path) => `${path}?v=${ASSET_V}`;
const SITE = 'https://kwy404.github.io/numberparrot/';
const REPO = 'https://github.com/kwy404/numberparrot';
const NPM = 'https://www.npmjs.com/package/numberparrot';
const VERSION = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
const AUTHOR_URL = 'https://github.com/kwy404';
const LINKEDIN = 'https://www.linkedin.com/in/alexandre-silva-173687256/';
const AUTHOR = { '@type': 'Person', name: 'Alexandre Kohler', url: AUTHOR_URL, sameAs: [AUTHOR_URL, LINKEDIN] };
const PUBLISHED = '2026-10-12';
const MODIFIED = process.env.SITE_DATE || '2026-12-04';
const MONSOON_CSS = 'https://cdn.jsdelivr.net/npm/monsooncss@0.2.1/dist/monsoon.min.css';
const VOODOO = 'https://cdn.jsdelivr.net/npm/voodoojs@1.1.1/dist/voodoo.full.min.js';
export const LANGS = ['en', 'pt', 'es', 'ja'];
const LIBS = {
  monsoon: ['Monsoon', 'https://github.com/kwy404/monsoon'],
  voodoo: ['Voodoo.js', 'https://github.com/kwy404/Voodoo.js'],
  glyphfox: ['glyphfox', 'https://github.com/kwy404/glyphfox'],
};
const MORE = [
  ['Monsoon', 'https://kwy404.github.io/monsoon/'],
  ['Voodoo.js', 'https://kwy404.github.io/Voodoo.js/'],
  ['glyphfox', 'https://kwy404.github.io/glyphfox/'],
  ['breakhound', 'https://kwy404.github.io/breakhound/'],
  ['vueleap', 'https://kwy404.github.io/vueleap/'],
  ['graphemely', 'https://kwy404.github.io/graphemely/'],
  ['edgegoat', 'https://kwy404.github.io/edgegoat/'],
  ['cookieowl', 'https://kwy404.github.io/cookieowl/'],
  ['installkite', 'https://kwy404.github.io/installkite/'],
  ['a11ymedic', 'https://kwy404.github.io/a11ymedic/'],
  ['fontsketch', 'https://kwy404.github.io/fontsketch/'],
  ['kastor', 'https://kwy404.github.io/kastor/'],
];

// Route shown on every guide: what the delegate said and what it means.
const ROUTES = {
  'parsefloat-comma-decimal-separator.html': { from: '1,5', to: '1.5', city: 'de-DE', icon: 'scan' },
  'parse-localized-number-javascript.html': { from: '1 234,56', to: '1234.56', city: 'de-CH', icon: 'globe' },
  'parse-currency-string-javascript.html': { from: 'R$ 10,00', to: '10 BRL', city: 'pt-BR', icon: 'coins' },
  'arabic-digits-to-number-javascript.html': { from: '\u0661\u0662\u0663\u066B\u0664', to: '123.4', city: 'ar-EG', icon: 'hash' },
  'compact-number-abbreviations-javascript.html': { from: '1.5K', to: '1500', city: 'en-US', icon: 'zap' },
};
const API_FILE = 'api.html';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const stripTags = (s) => s.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const slug = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** A JavaScript string literal for an attribute written in double quotes. */
const jsq = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const read = (p) => JSON.parse(readFileSync(join(here, p), 'utf8'));
/** Hyphens never start a new line: U+2011 does not break. */
const nb = (s) => String(s).replace(/(\w)-(?=\w)/g, '$1\u2011');

export function strings(lang) {
  const data = read(`i18n/${lang}.json`);
  const t = (key, vars = {}) => {
    const v = key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), data);
    if (v === undefined) throw new Error(`site/i18n/${lang}.json: missing key ${key}`);
    if (typeof v !== 'string') return v;
    return v.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  };
  t.data = data;
  return t;
}

async function contentFor(lang) {
  return import(pathToFileURL(join(here, `content/${lang}.mjs`)).href);
}

// ------------------------------------------------------------ shared pieces
const dirOf = (lang) => (lang === 'en' ? '' : `${lang}/`);
const urlOf = (lang, file = '') => SITE + dirOf(lang) + (file === 'index.html' ? '' : file);

const FORCE_STYLE = `<style>:root{color-scheme:only light!important}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){color-scheme:only dark!important}}:root[data-theme="light"],:root.light{color-scheme:only light!important}:root[data-theme="dark"],:root.dark{color-scheme:only dark!important}</style>`;
// Forced dark browsers (Opera GX, Chromium auto dark): the resolved theme is always written as
// "only light" or "only dark", inline and in the meta tag, and again when the theme changes.
const CS_FORCE = `<script>(function(){var r=document.documentElement,q=matchMedia('(prefers-color-scheme: light)');r.classList.add('np-js');function t(){var a=r.getAttribute('data-theme');if(a==='light'||a==='dark')return a;return q.matches?'light':'dark'}function p(){var c='only '+t(),m=document.querySelectorAll('meta[name=color-scheme]'),i;if(r.style.colorScheme!==c)r.style.colorScheme=c;if(!m.length&&document.head){var n=document.createElement('meta');n.name='color-scheme';document.head.appendChild(n);m=[n]}for(i=0;i<m.length;i++)if(m[i].content!==c)m[i].content=c}try{var s=localStorage.getItem('voodoo:theme');if(s&&s.charAt(0)==='"')s=JSON.parse(s);if(s==='light'||s==='dark')r.setAttribute('data-theme',s)}catch(e){}p();new MutationObserver(p).observe(r,{attributes:true,attributeFilter:['data-theme','style']});if(q.addEventListener)q.addEventListener('change',p);document.addEventListener('DOMContentLoaded',p)})();</script>`;
// On the English home page only: a first visit with a pt, es or ja browser goes to that language.
const LANG_BOOT = `<script>(function(){try{var k='numberparrot:lang',s=localStorage.getItem(k);if(s)return;var l=(navigator.language||'').slice(0,2).toLowerCase();if(l==='pt'||l==='es'||l==='ja'){localStorage.setItem(k,l);location.replace(l+'/'+location.search+location.hash)}else localStorage.setItem(k,'en')}catch(e){}})();</script>`;

function head({ lang, t, file, title, description, jsonld, type, base, i18n }) {
  const url = urlOf(lang, file);
  const alternates = LANGS.map((l) => `<link rel="alternate" hreflang="${l === 'pt' ? 'pt-BR' : l}" href="${urlOf(l, file)}">`).join('\n');
  return `<!doctype html>
<html lang="${t('lang.html')}">
<head>${CS_FORCE}
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
${FORCE_STYLE}
${file === 'index.html' && lang === 'en' ? LANG_BOOT : ''}
<script src="${v(base + 'seasons.js')}"></script>
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
${alternates}
<link rel="alternate" hreflang="x-default" href="${urlOf('en', file)}">
<meta name="author" content="Alexandre Kohler">
<meta name="theme-color" content="#e6e7e1" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0a0d10" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="numberparrot">
<meta property="og:locale" content="${t('lang.og')}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(t('meta.ogAlt'))}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE}og.png">
<meta name="twitter:image:alt" content="${esc(t('meta.ogAlt'))}">
<link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="preload" href="${base}fonts/anybody-latin-standard-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${base}fonts/be-vietnam-pro-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${v(base + 'fonts/fonts.css')}">
<link rel="stylesheet" href="${MONSOON_CSS}">
<link rel="stylesheet" href="${v(base + 'site.css')}">
<script src="${VOODOO}" data-manual defer></script>
<script type="module" src="${v(base + 'site.js')}"></script>
<script type="application/json" id="np-i18n">${JSON.stringify(i18n).replaceAll('<', '\\u003c')}</script>
<script type="application/ld+json">${JSON.stringify(jsonld)}</script>
</head>`;
}

function langMenu(lang, t, file, base) {
  const items = LANGS.map((l) => {
    const s = strings(l);
    const href = `${base}${dirOf(l)}${file === 'index.html' ? '' : file}` || './';
    return `<li role="none"><a role="menuitem" href="${href}" hreflang="${s('lang.html')}" lang="${s('lang.html')}" data-lang="${l}"${l === lang ? ' aria-current="true"' : ''}>${l === lang ? icon('check', 'np-ic np-ic-xs') : '<span class="np-ic-xs" aria-hidden="true"></span>'}${esc(s('lang.name'))}</a></li>`;
  }).join('');
  return `<div class="np-lang" v-component="np-menu">
    <button type="button" class="np-iconbtn np-lang-btn" aria-haspopup="true" :aria-expanded="open ? 'true' : 'false'" aria-expanded="false" aria-controls="np-lang-list" aria-label="${esc(t('lang.current'))}" @click="toggle()" @keydown="btnKeys($event)">${icon('globe')}<span class="np-lang-code">${lang.toUpperCase()}</span>${icon('down', 'np-ic np-ic-xs')}</button>
    <ul id="np-lang-list" class="np-menu" role="menu" aria-label="${esc(t('lang.menu'))}" v-cloak v-show="open" style="display:none" @keydown="listKeys($event)">${items}</ul>
  </div>`;
}

const NAV = [
  ['floor', 'index.html#floor'],
  ['hall', 'index.html#hall'],
  ['record', 'index.html#record'],
  ['cases', 'index.html#cases'],
  ['api', 'api.html'],
  ['docs', 'index.html#documents'],
  ['faq', 'index.html#qa'],
];

function topbar({ lang, t, file, base, current }) {
  const home = (anchor) => (anchor.startsWith('index.html') ? `./${anchor.slice('index.html'.length)}` : anchor);
  const links = NAV.map(([key, href], i) => `<a class="np-navlink" href="${home(href)}"${current === key ? ' aria-current="page"' : ''}><i aria-hidden="true">${i + 1}</i><span>${esc(t(`nav.${key}`))}</span></a>`).join('');
  return `<header class="np-top">
  <div class="np-wrap np-top-row">
    <a class="np-brand" href="./" aria-label="${esc(t('common.home'))}"><span class="np-brand-lamp" aria-hidden="true"></span><span class="np-word">number<b>parrot</b></span></a>
    <a class="np-ver" href="${REPO}/blob/main/CHANGELOG.md" aria-label="${esc(t('common.version', { v: VERSION }))}">v${VERSION}</a>
    <nav class="np-nav" aria-label="${esc(t('nav.main'))}">${links}</nav>
    <div class="np-top-end">
      <button type="button" class="np-searchbtn" @click="openSearch()" aria-haspopup="dialog" aria-label="${esc(t('search.dialog'))}">${icon('search')}<span class="np-searchbtn-label">${esc(t('search.button'))}</span><kbd aria-hidden="true">Ctrl K</kbd></button>
      ${langMenu(lang, t, file, base)}
      <a class="np-iconbtn np-hide-sm" href="https://github.com/sponsors/kwy404" rel="noopener" aria-label="Sponsor" title="Sponsor"><svg class="np-ic" viewBox="0 0 24 24" style="fill:#ea4aaa;stroke:none" aria-hidden="true" focusable="false"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.2 0 4 1.2 5.4 3.1 1.4-1.9 3.2-3.1 5.4-3.1 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z"/></svg></a><a class="np-iconbtn np-hide-sm" href="${REPO}" aria-label="${esc(t('common.github'))}">${icon('github')}</a>
      <button type="button" class="np-iconbtn np-theme" v-theme-toggle aria-label="${esc(t('common.theme'))}" title="${esc(t('common.themeTitle'))}"><span class="np-ti np-ti-system">${icon('system')}</span><span class="np-ti np-ti-light">${icon('sun')}</span><span class="np-ti np-ti-dark">${icon('moon')}</span></button>
      <button type="button" class="np-iconbtn np-menu-btn" aria-controls="np-mobile" aria-expanded="false" :aria-expanded="menu ? 'true' : 'false'" @click="menu = !menu" aria-label="${esc(t('common.menu'))}">${icon('menu')}</button>
    </div>
  </div>
  <nav id="np-mobile" class="np-mobile" aria-label="${esc(t('nav.mobile'))}" style="display:none" v-show="menu" @click="menu = false">
    <div class="np-wrap">${links}<a class="np-navlink np-navlink-plain" href="${REPO}"><span>GitHub</span></a><a class="np-navlink np-navlink-plain" href="${NPM}"><span>npm</span></a></div>
  </nav>
</header>`;
}

function footer({ t, guides }) {
  const lib = (k) => `<a href="${LIBS[k][1]}">${LIBS[k][0]}</a>`;
  const anchor = (a) => a;
  return `<footer class="np-foot">
  <div class="np-wrap np-foot-grid">
    <div class="np-foot-brand">
      <a class="np-brand" href="./"><span class="np-brand-lamp" aria-hidden="true"></span><span class="np-word">number<b>parrot</b></span></a>
      <p>${esc(t('footer.tagline'))}</p>
      <div class="np-foot-social">
        <a class="np-iconbtn" href="${REPO}" aria-label="${esc(t('common.github'))}">${icon('github')}</a>
        <a class="np-iconbtn" href="${NPM}" aria-label="${esc(t('common.npm'))}">${icon('package')}</a>
        <a class="np-iconbtn" href="${REPO}/blob/main/CHANGELOG.md" aria-label="${esc(t('common.changelog'))}">${icon('history')}</a>
      </div>
    </div>
    <nav aria-labelledby="ft-site"><p class="np-foot-title" id="ft-site">${esc(t('footer.site'))}</p><ul>
      <li><a href="${anchor('./#floor')}">${esc(t('nav.floor'))}</a></li><li><a href="${anchor('./#hall')}">${esc(t('nav.hall'))}</a></li><li><a href="${anchor('./#record')}">${esc(t('nav.record'))}</a></li><li><a href="${anchor('./#cases')}">${esc(t('nav.cases'))}</a></li><li><a href="${anchor(API_FILE)}">${esc(t('footer.apiRef'))}</a></li><li><a href="${anchor('./#qa')}">${esc(t('nav.faq'))}</a></li><li><a href="${REPO}/issues">${esc(t('footer.report'))}</a></li>
    </ul></nav>
    <nav aria-labelledby="ft-guides"><p class="np-foot-title" id="ft-guides">${esc(t('footer.guides'))}</p><ul>
      ${guides.map((g) => `<li><a href="${g.file}">${esc(g.nav)}</a></li>`).join('')}
    </ul></nav>
    <nav aria-labelledby="ft-more"><p class="np-foot-title" id="ft-more">${esc(t('footer.more'))}</p><ul class="np-foot-more">
      ${MORE.map(([name, url]) => `<li><a href="${url}">${name}</a></li>`).join('')}
    </ul></nav>
  </div>
  <div class="np-wrap"><div class="np-foot-bottom">
    <p>${esc(t('footer.madeBy'))} <strong>Alexandre Kohler</strong> <a class="np-foot-me" href="${AUTHOR_URL}" rel="me noopener" aria-label="${esc(t('footer.onGithub'))}">${icon('github')}GitHub</a> <a class="np-foot-me" href="${LINKEDIN}" rel="me noopener" aria-label="${esc(t('footer.onLinkedin'))}">${icon('linkedin')}LinkedIn</a></p>
    <p>${t('footer.built', { monsoon: lib('monsoon'), voodoo: lib('voodoo'), glyphfox: lib('glyphfox') })}</p>
  </div></div>
</footer>`;
}

function searchDialog(t) {
  return `<dialog id="np-search" class="np-search" aria-label="${esc(t('search.dialog'))}">
  <div class="np-search-box">
    <label class="np-search-field">${icon('search')}<span class="sr-only">${esc(t('search.dialog'))}</span>
      <input type="search" placeholder="${esc(t('search.placeholder'))}" autocomplete="off" spellcheck="false" v-model="q" @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)" @keydown.enter.prevent="go()" @keydown.esc.prevent="closeSearch()">
    </label>
    <div class="np-search-list" role="listbox" aria-label="${esc(t('search.results'))}">
      <a class="np-hit" role="option" v-for="(hit, i) in hits" :key="hit.url" :href="hit.url" :aria-selected="i === sel ? 'true' : 'false'" @mouseenter="sel = i" @click="closeSearch()"><span class="np-hit-kind" v-text="hit.kind"></span><span class="np-hit-title" v-text="hit.title"></span><span class="np-hit-text" v-text="hit.text"></span></a>
      <p class="np-search-empty" v-show="!hits.length" style="display:none">${esc(t('search.empty'))}</p>
    </div>
    <div class="np-search-foot"><span><kbd>Enter</kbd> ${esc(t('search.open'))}</span><span><kbd>Up</kbd> <kbd>Down</kbd> ${esc(t('search.move'))}</span><span><kbd>Esc</kbd> ${esc(t('search.esc'))}</span></div>
  </div>
  <form method="dialog" class="np-search-back"><button aria-label="${esc(t('search.closeLabel'))}">${esc(t('common.close'))}</button></form>
</dialog>`;
}

// ------------------------------------------------------------ code frames
let highlighter;
const LANG_OF = { ts: 'typescript', js: 'javascript', sh: 'shellscript', html: 'html', json: 'json' };
const BADGE = { ts: 'TS', js: 'JS', sh: '$_', html: '<>', json: '{}' };
const NAME = { ts: 'TypeScript', js: 'JavaScript', sh: 'Shell', html: 'HTML', json: 'JSON' };
const RAW = /<pre (data-mini="1" )?data-lang="([a-z]+)" data-title="([^"]*)"><code>([\s\S]*?)<\/code><\/pre>/g;
const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

/** Turns the raw code blocks of a page into highlighted frames with a copy button. */
function highlight(html, t) {
  let n = 0;
  return html.replace(RAW, (_, mini, lang, title, body) => {
    n++;
    const id = `code-${n}`;
    const source = decode(body);
    const lines = source.split('\n').length;
    const pre = highlighter
      .codeToHtml(source, { lang: LANG_OF[lang] ?? 'text', themes: { light: 'light-plus', dark: 'dark-plus' }, defaultColor: false })
      .replace(' tabindex="0"', ` tabindex="0" aria-label="${esc(t('common.codeOf', { title }))}"`);
    const copy = `<button type="button" class="np-code-copy" aria-label="${esc(t('common.copyCode', { title }))}" @click="copy($el)">${icon('copy')}<span v-text="copied === '${id}' ? ${jsq(t('common.copied'))} : ${jsq(t('common.copy'))}">${esc(t('common.copy'))}</span></button>`;
    const bar = `<div class="np-code-bar"><span class="np-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="np-code-tab"><span class="np-code-badge" data-lang="${lang}" aria-hidden="true">${esc(BADGE[lang] ?? lang)}</span>${esc(title)}</span>${copy}</div>`;
    const status = mini ? '' : `<div class="np-code-status" aria-hidden="true"><span>${icon('check')}numberparrot</span><span>${NAME[lang] ?? lang}</span><span>UTF-8</span><span>${t(lines === 1 ? 'common.line' : 'common.lines', { n: lines })}</span></div>`;
    return `<figure class="np-code${mini ? ' np-code-mini' : ''}" id="${id}" data-lang="${lang}">${bar}${pre}${status}</figure>`;
  });
}

const rawCode = (text, lang = 'ts', title = lang === 'sh' ? 'Terminal' : `example.${lang}`, mini = false) =>
  `<pre ${mini ? 'data-mini="1" ' : ''}data-lang="${lang}" data-title="${esc(title)}"><code>${esc(text.trim())}</code></pre>`;

// ------------------------------------------------------------ shared components
const MANAGERS = [
  ['npm', 'npm install numberparrot'],
  ['pnpm', 'pnpm add numberparrot'],
  ['yarn', 'yarn add numberparrot'],
  ['bun', 'bun add numberparrot'],
];
let tabSet = 0;
/** Package manager tabs. Static HTML shows npm; Voodoo.js switches the panels. */
function installTabs(t) {
  tabSet++;
  const tabs = MANAGERS.map(([name], i) => `<button type="button" role="tab" class="np-pm" id="pm-${tabSet}-${name}" aria-controls="pm-${tabSet}-${name}-panel" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" :aria-selected="pm === '${name}' ? 'true' : 'false'" :tabindex="pm === '${name}' ? 0 : -1" @click="pm = '${name}'" @keydown="tabKeys($event)">${name}</button>`).join('');
  const panels = MANAGERS.map(([name, command], i) => `<div role="tabpanel" id="pm-${tabSet}-${name}-panel" aria-labelledby="pm-${tabSet}-${name}"${i === 0 ? '' : ' style="display:none"'} v-show="pm === '${name}'">
${rawCode(command, 'sh', t('common.terminal'), true)}
</div>`).join('\n');
  return `<div class="np-install-tabs"><div class="np-pms" role="tablist" aria-label="${esc(t('channels.pmLabel'))}">${tabs}</div>
${panels}
</div>`;
}

function plate(t, n, text, extra = '') {
  return `<p class="np-plate${extra}"><span class="np-chan">${esc(t('common.channel', { n }))}</span><span>${esc(text)}</span></p>`;
}

function sectionHead({ t, n, eyebrow, h2, id, p }) {
  return `<header class="np-shead" data-reveal>
      ${plate(t, n, eyebrow)}
      <h2 id="${id}">${nb(esc(h2))}</h2>
      ${p ? `<p class="np-slede">${p}</p>` : ''}
    </header>`;
}

function docCard(t, g, i, base) {
  const r = ROUTES[g.file];
  const isApi = g.file === API_FILE;
  return `<a class="np-doccard${isApi ? ' np-doccard-ref' : ''}" href="${base}${g.file}" data-reveal>
  <span class="np-doccard-no" aria-hidden="true">${isApi ? esc(t('docs.ref')) : esc(t('docs.doc', { n: String(i + 1).padStart(2, '0') }))}</span>
  <span class="np-doccard-route" aria-hidden="true">${isApi ? icon('braces') : `<span dir="auto">${esc(r.from)}</span>${icon('arrow')}<span>${esc(r.to)}</span>`}</span>
  <strong class="np-doccard-title">${nb(esc(g.title))}</strong>
  <span class="np-doccard-text">${esc(g.summary)}</span>
</a>`;
}

function docGrid(t, guides, base, exclude) {
  const all = [...guides, { file: API_FILE, title: t('docs.apiTitle'), summary: t('docs.apiSummary') }];
  return `<div class="np-docs">
${all.filter((g) => g.file !== exclude).map((g) => docCard(t, g, all.indexOf(g), base)).join('\n')}
</div>`;
}

// ------------------------------------------------------------ layout
function layout(o) {
  const { t, body, bodyClass = '', guides, base } = o;
  return `${head(o)}
<body class="${bodyClass}">
${sprite()}
<a class="np-skip" href="#main">${esc(t('common.skip'))}</a>
${topbar(o)}
<main id="main">
${body}
</main>
${footer({ t, base, guides })}
${searchDialog(t)}
</body>
</html>
`;
}

/** Adds ids to every h2, maps the content classes and returns the table of contents. */
function prepareBody(html, t) {
  const toc = [];
  const seen = new Set();
  const out = html
    .replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner) => {
      let id = slug(inner) || 'section';
      while (seen.has(id)) id += '-2';
      seen.add(id);
      toc.push({ id, text: stripTags(inner) });
      return `<h2 id="${id}">${inner}<a class="np-anchor" href="#${id}" aria-label="${esc(t('doc.anchor'))}">#</a></h2>`;
    })
    .replace(/<table>/g, '<table class="np-table">')
    .replace(/class="table-wrap"/g, 'class="np-table-wrap"')
    .replace(/<p class="callout warn">([\s\S]*?)<\/p>/g, `<div class="np-callout np-callout-warn"><p class="np-callout-title">${icon('megaphone')}${esc(t('doc.watchOut'))}</p><p>$1</p></div>`)
    .replace(/<p class="callout">([\s\S]*?)<\/p>/g, `<div class="np-callout"><p class="np-callout-title">${icon('sparkles')}${esc(t('doc.goodToKnow'))}</p><p>$1</p></div>`)
    .replace(/class="good"/g, 'class="np-good"')
    .replace(/class="bad"/g, 'class="np-bad"');
  return { html: out, toc };
}

function localeList(selected) {
  return REGIONS.map((r) => `<li role="presentation" class="np-lb-group" data-group="${r.id}"><span>${esc(regionName(r))}</span><ul role="group" aria-label="${esc(regionName(r))}">${r.places
    .map(([loc, , , ]) => {
      const p = PLACES.find((x) => x.locale === loc);
      return `<li role="option" id="np-lb-${loc}" data-value="${loc}" aria-selected="${loc === selected}"><code>${loc}</code><span>${esc(cityName(p))}</span></li>`;
    })
    .join('')}</ul></li>`).join('');
}

function rail(t, toc) {
  const c = localeCard('pt-BR', '1.234,56');
  const row = (label, key) => `<div><dt>${esc(label)}</dt><dd dir="auto" v-text="card.${key}">${esc(c[key])}</dd></div>`;
  return `<aside class="np-rail" aria-label="${esc(t('doc.railLabel'))}">
  <div class="np-rail-inner">
    <div class="np-rail-search" @keydown.esc="rq = ''">
      <label class="np-field"><span class="sr-only">${esc(t('doc.searchLabel'))}</span>${icon('search')}
        <input type="search" placeholder="${esc(t('doc.searchPlaceholder'))}" autocomplete="off" spellcheck="false" v-model="rq" @keydown.enter.prevent="goRail()"><kbd aria-hidden="true">/</kbd>
      </label>
      <ul class="np-rail-hits" v-show="rq" style="display:none" aria-label="${esc(t('search.results'))}">
        <li v-for="hit in rhits" :key="hit.url"><a :href="hit.url"><span class="np-hit-kind" v-text="hit.kind"></span><span v-text="hit.title"></span></a></li>
        <li class="np-rail-empty" v-show="!rhits.length">${esc(t('doc.noMatch'))}</li>
      </ul>
    </div>
    <div class="np-loc" id="np-loc">
      <button type="button" class="np-loc-head" aria-expanded="true" :aria-expanded="locOpen ? 'true' : 'false'" aria-controls="np-loc-body" @click="locOpen = !locOpen">${icon('globe')}<span>${esc(t('doc.locTitle'))}</span><span class="np-loc-tag" v-text="card.locale">${c.locale}</span>${icon('down', 'np-ic np-ic-xs np-loc-chev')}</button>
      <div class="np-loc-body" id="np-loc-body" v-show="locOpen">
        <div class="np-lb" v-component="np-lb" data-value="pt-BR">
          <span class="np-lb-label" id="np-lb-label">${esc(t('doc.locLabel'))}</span>
          <button type="button" class="np-lb-btn" role="combobox" aria-haspopup="listbox" aria-labelledby="np-lb-label np-lb-btn-text" :aria-expanded="open ? 'true' : 'false'" aria-expanded="false" aria-controls="np-lb-list" @click="toggle()" @keydown="btnKeys($event)"><span id="np-lb-btn-text" v-text="label">pt-BR ${esc(cityName(PLACES.find((p) => p.locale === 'pt-BR')))}</span>${icon('down', 'np-ic np-ic-xs')}</button>
          <ul class="np-lb-list" id="np-lb-list" role="listbox" aria-labelledby="np-lb-label" tabindex="-1" v-show="open" style="display:none" @keydown="listKeys($event)" @click="clicked($event)">${localeList('pt-BR')}</ul>
        </div>
        <p class="np-loc-city" v-text="card.title">${esc(c.title)}</p>
        <dl class="np-loc-dl">
          ${row(t('doc.decimal'), 'decimal')}${row(t('doc.group'), 'group')}${row(t('doc.minus'), 'minus')}${row(t('doc.digits'), 'digits')}${row(t('doc.writes'), 'sample')}${row(t('doc.money'), 'money')}
        </dl>
        <label class="np-loc-try" for="np-loc-try">${esc(t('doc.tryIn'))} <span v-text="card.locale">${c.locale}</span></label>
        <input id="np-loc-try" class="np-input" v-model="trial" autocomplete="off" spellcheck="false" value="1.234,56">
        <p class="np-loc-out" data-ok="true" :data-ok="card.ok ? 'true' : 'false'"><code>parse()</code><output v-text="card.result">${esc(c.result)}</output></p>
      </div>
    </div>
    ${toc.length ? `<nav class="np-toc" aria-labelledby="np-toc-title"><p class="np-toc-title" id="np-toc-title">${esc(t('doc.toc'))}</p><ul>${toc.map((x) => `<li><a href="#${x.id}">${esc(x.text)}</a></li>`).join('')}</ul></nav>` : ''}
  </div>
</aside>`;
}

const minutesOf = (html) => Math.max(2, Math.round(stripTags(html).split(/\s+/).length / 200));
const dateLabel = (lang, iso) => new Intl.DateTimeFormat(lang === 'pt' ? 'pt-BR' : lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso));

function docPage({ t, lang, file, h1, lead, kicker, content, toc, minutes }) {
  const isRef = kicker === 'ref';
  const route = ROUTES[file];
  const crumb = isRef ? t('doc.crumbApi') : `${route.from} \u2192 ${route.to}`;
  const mark = isRef
    ? `<div class="np-doc-art" aria-hidden="true"><span class="np-doc-stamp">${icon('braces')}<b>API</b></span></div>`
    : `<div class="np-doc-art" aria-hidden="true"><span class="np-doc-route"><span dir="auto">${esc(route.from)}</span>${icon('arrow')}<span>${esc(route.to)}</span></span><span class="np-doc-stamp">${icon(route.icon)}<b>${esc(t('docs.doc', { n: String(Object.keys(ROUTES).indexOf(file) + 1).padStart(2, '0') }))}</b></span></div>`;
  return `<div class="np-wrap np-doc">
${rail(t, toc)}
<article class="np-article">
  <nav aria-label="${esc(t('doc.breadcrumb'))}"><ol class="np-crumbs"><li><a href="./">numberparrot</a></li><li><a href="${isRef ? 'api.html' : './#documents'}">${esc(isRef ? t('doc.kickerRef') : t('doc.kickerGuide'))}</a></li><li><span aria-current="page" dir="auto">${esc(crumb)}</span></li></ol></nav>
  <header class="np-doc-head">
    <div>
      <p class="np-plate"><span class="np-chan">${esc(isRef ? t('doc.kickerRef') : t('doc.kickerGuide'))}</span></p>
      <h1>${nb(esc(h1))}</h1>
      <p class="np-lede">${lead}</p>
      <p class="np-meta"><span>${icon('clock')}${esc(t('doc.minutes', { n: minutes }))}</span><span>${icon('check')}${esc(t('doc.updated'))} <time datetime="${MODIFIED}">${dateLabel(lang, MODIFIED)}</time></span><span>${icon('code')}numberparrot ${VERSION}</span></p>
    </div>
    ${mark}
  </header>
  <div class="np-prose">
${content}
  </div>
</article>
</div>`;
}

// ------------------------------------------------------------ pages
async function buildLanguage(lang) {
  const t = strings(lang);
  setStrings(t.data.js);
  const base = lang === 'en' ? '' : '../';
  const { GUIDES, API } = await contentFor(lang);
  const guides = GUIDES;
  const outDir = join(root, 'docs', dirOf(lang));
  mkdirSync(outDir, { recursive: true });
  const written = [];
  const page = (file, html) => {
    writeFileSync(join(outDir, file), html);
    written.push(file);
  };
  const i18n = {
    lang,
    base,
    index: v('search-index.js'),
    common: { copy: t('common.copy'), copied: t('common.copied') },
    js: t.data.js,
    season: t.data.season,
    search: { empty: t('search.empty') },
  };
  const ctx = (o) => ({ lang, t, base, guides, i18n, ...o });

  // Guides ----------------------------------------------------------------------------------
  for (const guide of guides) {
    const raw = guide.body();
    const leadMatch = raw.match(/<p class="lead">([\s\S]*?)<\/p>/);
    const lead = leadMatch ? leadMatch[1] : esc(guide.description);
    const rest = leadMatch ? raw.replace(leadMatch[0], '') : raw;
    tabSet = 0;
    const install = `
<h2>${esc(t('doc.installH'))}</h2>
${installTabs(t)}
<p>${t('doc.installP', { home: `<a href="./#floor">${esc(t('doc.installHome'))}</a>`, api: `<a href="api.html">${esc(t('doc.installApi'))}</a>` })}</p>
<h2>${esc(t('doc.moreGuides'))}</h2>
${docGrid(t, guides, '', guide.file)}`;
    const { html, toc } = prepareBody(rest + install, t);
    const jsonld = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'TechArticle', headline: guide.title, description: guide.description, url: urlOf(lang, guide.file), image: SITE + 'og.png', datePublished: PUBLISHED, dateModified: MODIFIED, inLanguage: t('lang.html'), author: AUTHOR, publisher: AUTHOR, mainEntityOfPage: urlOf(lang, guide.file), about: { '@type': 'SoftwareSourceCode', name: 'numberparrot', codeRepository: REPO, programmingLanguage: 'TypeScript' } },
        { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'numberparrot', item: urlOf(lang, 'index.html') }, { '@type': 'ListItem', position: 2, name: guide.title, item: urlOf(lang, guide.file) }] },
      ],
    };
    const body = docPage({ t, lang, file: guide.file, h1: guide.title, lead, kicker: 'guide', content: html, toc, minutes: minutesOf(html), base });
    page(guide.file, highlight(layout(ctx({ file: guide.file, title: `${guide.title} | numberparrot`, description: guide.description, body, jsonld, type: 'article', current: 'docs' })), t));
  }

  // API reference ---------------------------------------------------------------------------
  {
    tabSet = 0;
    const sections = API.map((fn) => `
<h2>${esc(fn.name)}</h2>
<p class="np-sig"><code>${esc(fn.signature)}</code></p>
${fn.body()}
${rawCode(fn.example, 'ts', `${fn.name}.ts`)}`).join('\n');
    const localeRows = PLACES.map((p) => {
      const c = localeCard(p.locale, '');
      const sym = (x) => ([...x].length === 1 ? `<code>${esc(x)}</code>` : esc(x));
      return `<tr><td><code>${p.locale}</code></td><td>${esc(cityName(p))}</td><td dir="auto"><code>${esc(c.sample)}</code></td><td>${sym(c.decimal)}</td><td>${sym(c.group)}</td><td>${esc(c.system)}</td></tr>`;
    }).join('\n');
    const api = t.data.api;
    const content = `
<p>${api.intro}</p>
${rawCode(`import {
  parse,
  tryParse,
  parseCurrency,
  detect,
  parseColumn,
  isValid,
  createParser,
  normalizeInput,
  getLocaleInfo,
  NumberParseError,
} from "numberparrot";`, 'ts', 'imports.ts')}
${sections}
<h2>${esc(api.localesH)}</h2>
<p>${api.localesP.replace('{n}', PLACES.length)}</p>
<div class="np-table-wrap"><table>
<thead><tr><th>${esc(api.thLocale)}</th><th>${esc(api.thCity)}</th><th>1234567.89</th><th>${esc(api.thDecimal)}</th><th>${esc(api.thGroup)}</th><th>${esc(api.thDigits)}</th></tr></thead>
<tbody>
${localeRows}
</tbody></table></div>
<h2>${esc(api.runtimeH)}</h2>
<ul>
${api.runtime.map((x) => `<li>${x}</li>`).join('\n')}
</ul>
<h2>${esc(t('doc.installH'))}</h2>
${installTabs(t)}
<h2>${esc(t('doc.guidesH'))}</h2>
${docGrid(t, guides, '', API_FILE)}`;
    const { html, toc } = prepareBody(content, t);
    const jsonld = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'TechArticle', headline: t('api.title'), description: t('api.description'), url: urlOf(lang, API_FILE), image: SITE + 'og.png', datePublished: MODIFIED, dateModified: MODIFIED, inLanguage: t('lang.html'), author: AUTHOR, publisher: AUTHOR, mainEntityOfPage: urlOf(lang, API_FILE), about: { '@type': 'SoftwareSourceCode', name: 'numberparrot', codeRepository: REPO, programmingLanguage: 'TypeScript' } },
        { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'numberparrot', item: urlOf(lang, 'index.html') }, { '@type': 'ListItem', position: 2, name: t('api.title'), item: urlOf(lang, API_FILE) }] },
      ],
    };
    const body = docPage({ t, lang, file: API_FILE, h1: t('api.h1'), lead: t('api.lead'), kicker: 'ref', content: html, toc, minutes: minutesOf(html), base });
    page(API_FILE, highlight(layout(ctx({ file: API_FILE, title: `${t('api.title')} | numberparrot`, description: t('api.description'), body, jsonld, type: 'article', current: 'api' })), t));
  }

  // Home page -------------------------------------------------------------------------------
  {
    tabSet = 0;
    const html = indexBody({ t, lang, base, guides, API });
    const faq = t.data.faq.items;
    const jsonld = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'SoftwareSourceCode', name: 'numberparrot', description: t('meta.homeDescription'), url: urlOf(lang, 'index.html'), codeRepository: REPO, programmingLanguage: ['TypeScript', 'JavaScript'], runtimePlatform: ['Node.js', 'Deno', 'Bun', 'Web browsers'], license: 'https://opensource.org/licenses/MIT', author: AUTHOR, version: VERSION, image: SITE + 'og.png', inLanguage: t('lang.html') },
        { '@type': 'WebSite', name: 'numberparrot', url: urlOf(lang, 'index.html'), inLanguage: t('lang.html'), author: AUTHOR },
        { '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: stripTags(f.a) } })) },
      ],
    };
    page('index.html', highlight(layout(ctx({ file: 'index.html', title: t('meta.homeTitle'), description: t('meta.homeDescription'), body: html, jsonld, type: 'website', current: '' })), t));
  }

  // Search index ----------------------------------------------------------------------------
  const kinds = t.data.search.kinds;
  const index = [
    { kind: kinds.page, title: t('hero.searchFloor'), text: t('hero.searchFloorText'), url: './#floor' },
    { kind: kinds.page, title: t('nav.hall'), text: t('hall.searchText', { n: PLACES.length }), url: './#hall' },
    { kind: kinds.page, title: t('nav.record'), text: t('record.searchText'), url: './#record' },
    { kind: kinds.page, title: t('nav.cases'), text: t('cases.searchText'), url: './#cases' },
    { kind: kinds.page, title: t('nav.faq'), text: t('faq.title'), url: './#qa' },
    { kind: kinds.reference, title: t('api.title'), text: t('docs.apiSummary'), url: API_FILE },
    ...API.map((fn) => ({ kind: kinds.function, title: fn.name, text: fn.summary, url: `${API_FILE}#${slug(fn.name)}` })),
    ...guides.map((g) => ({ kind: kinds.guide, title: g.title, text: g.summary, url: g.file })),
    ...guides.flatMap((g) => prepareBody(g.body(), t).toc.map((x) => ({ kind: kinds.section, title: x.text, text: g.nav, url: `${g.file}#${x.id}` }))),
    ...PLACES.map((p) => {
      const c = localeCard(p.locale, '');
      return { kind: kinds.locale, title: `${p.locale} ${cityName(p)}`, text: t('search.localeText', { sample: c.sample, decimal: c.decimal }), url: `${API_FILE}#${slug(t.data.api.localesH)}` };
    }),
  ];
  writeFileSync(join(outDir, 'search-index.js'), `// Generated by site/build.mjs: the entries of the docs search (${lang}).\nexport default [\n${index.map((e) => `  ${JSON.stringify(e)},`).join('\n')}\n];\n`);
  return { lang, files: written, guides };
}

// ------------------------------------------------------------ home page body
function indexBody({ t, guides, API }) {
  const B = boardState();
  const P0 = computePaste(PASTES[0].text);
  const faq = t.data.faq.items;
  const names = seatPositions().map((_, i) => `${PLACES[i].locale} ${cityName(PLACES[i])}`);
  const states = B.b.tiles.map((x) => x.bs);

  // Hero --------------------------------------------------------------------------------
  const sampleChips = PASTES.map((p, i) => `<button type="button" class="np-chip" @click="sample(${i})">${esc(t(`console.samples.${p.key}`))}</button>`).join('');
  const pasteRow = (c, attrs = '') => `<li class="np-row" data-ok="${c.ok}" data-pf="${c.pfWrong ? 'bad' : 'ok'}" style="--i:${c.i}"${attrs}>
          <code class="np-row-raw" dir="ltr" v-text="c.raw">${esc(c.raw)}</code>
          <code class="np-row-pf" v-text="c.pf">${esc(c.pf)}</code>
          <span class="np-row-np"><code v-text="c.np">${esc(c.np)}</code><span class="np-row-cur" v-show="c.currency" v-text="c.currency"${c.currency ? '' : ' style="display:none"'}>${esc(c.currency)}</span></span>
          <span class="np-row-note" v-show="c.note" v-text="c.note"${c.note ? '' : ' style="display:none"'}>${esc(c.note)}</span>
        </li>`;
  const [first, ...rest] = P0.cells;
  const hero = `<section id="floor" class="np-hero" aria-labelledby="np-title">
  <div class="np-wrap np-hero-grid">
    <div class="np-hero-copy">
      ${plate(t, 1, t('hero.eyebrow'))}
      <h1 id="np-title">${nb(esc(t("hero.h1")))}</h1>
      <p class="np-lede">${t('hero.lead')}</p>
      <div class="np-cta">
        <button type="button" class="np-install" @click="copyText('npm i numberparrot', 'hero')" aria-label="${esc(t('hero.copyInstall'))}"><span class="np-prompt" aria-hidden="true">$</span><span>npm i numberparrot</span>${icon('copy')}<span class="np-install-state" v-text="copied === 'hero' ? ${jsq(t('common.copied'))} : ${jsq(t('common.copy'))}">${esc(t('common.copy'))}</span></button>
        <a class="np-btn np-btn-primary" href="api.html">${icon('book')}${esc(t('hero.api'))}</a>
        <a class="np-btn" href="${REPO}">${icon('github')}GitHub</a>
      </div>
      <ul class="np-facts" aria-label="${esc(t('hero.factsLabel'))}">
        <li>${icon('check')}${esc(t('hero.fact1'))}</li><li>${icon('check')}${esc(t('hero.fact2'))}</li><li>${icon('check')}${esc(t('hero.fact3'))}</li>
      </ul>
    </div>
    <div class="np-booth" data-booth role="img" aria-label="${esc(t('hero.boothAlt'))}">
      ${boothBack(esc(t('hero.lamp')))}
      <span class="np-pico" data-pico>${picoHead()}</span>
      ${boothFront()}
      <p class="np-bubble" aria-hidden="true" v-text="P.r.bubble">${esc(P0.bubble)}</p>
    </div>
  </div>
  <div class="np-wrap">
    <div class="np-console" data-state="sure" :data-state="P.r.empty ? 'empty' : (P.r.ambiguous || P.r.confidence < 60 ? 'unsure' : 'sure')" v-effect="P.r = computePaste(P.text)">
      <div class="np-floor">
        <div class="np-panel-head">
          <label class="np-panel-label" for="np-paste-text">${icon('mic')}${esc(t('console.label'))}</label>
          <span class="np-count" v-text="P.r.counter">${esc(P0.counter)}</span>
        </div>
        <textarea id="np-paste-text" class="np-paste" rows="6" placeholder="${esc(t('console.placeholder'))}" spellcheck="false" autocomplete="off" aria-describedby="np-paste-head" v-model="P.text">${esc(PASTES[0].text)}</textarea>
        <div class="np-chips" role="group" aria-label="${esc(t('console.samplesLabel'))}"><span class="np-chips-label">${esc(t('console.try'))}</span>${sampleChips}</div>
      </div>
      <div class="np-tape">
        <div class="np-verdict">
          <p class="np-verdict-head" id="np-paste-head" role="status" v-text="P.r.headline">${esc(P0.headline)}</p>
          <p class="np-verdict-reason" v-text="P.r.reason">${esc(P0.reason)}</p>
          <div class="np-confidence" v-show="!P.r.empty"><span>${esc(t('console.confidence'))}</span><span class="np-meter"><i style="width:${P0.confidence}%" :style="{ width: P.r.confidence + '%' }"></i></span><strong v-text="P.r.confidence + '%'">${P0.confidence}%</strong></div>
        </div>
        <div class="np-table" v-show="!P.r.empty">
          <div class="np-thead" aria-hidden="true"><span>${esc(t('console.thFloor'))}</span><span>parseFloat</span><span>numberparrot</span></div>
          <ol class="np-rows" aria-label="${esc(t('console.rowsLabel'))}">
        ${pasteRow(first, ' v-for="c in P.r.cells" :key="c.key" :style="{ \'--i\': c.i }" :data-ok="c.ok ? \'true\' : \'false\'" :data-pf="c.pfWrong ? \'bad\' : \'ok\'"')}
        ${rest.map((c) => pasteRow(c, ' data-prerender')).join('\n        ')}
          </ol>
          <p class="np-more" v-show="P.r.more" style="display:none" v-text="P.r.moreText"></p>
          <div class="np-tape-foot">
            <span class="np-wrong"><strong v-text="P.r.wrong">${P0.wrong}</strong> ${esc(t('console.wrongWith'))}</span>
            <span class="np-sum" v-show="P.r.total">${esc(t('console.sum'))} <code v-text="P.r.total">${esc(P0.total)}</code></span>
            <button type="button" class="np-btn np-btn-sm" @click="copyText(P.r.json, 'json')">${icon('copy')}<span v-text="copied === 'json' ? ${jsq(t('console.copiedJson'))} : ${jsq(t('console.copyJson'))}">${esc(t('console.copyJson'))}</span></button>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`;

  // Hall ----------------------------------------------------------------------------------
  const tile = (place, i) => {
    const x = B.b.tiles[i];
    return `<li class="np-desk" data-a="${x.as}" data-b="${x.bs}" :data-a="B.b.tiles[${i}].as" :data-b="B.b.tiles[${i}].bs">
  <div class="np-desk-head"><span class="np-desk-code">${place.locale}</span><i class="np-led" aria-hidden="true"></i></div>
  <p class="np-desk-city">${esc(cityName(place))}</p>
  <p class="np-desk-val" dir="auto" v-text="B.b.tiles[${i}].s">${esc(x.s)}</p>
  <p class="np-desk-row np-desk-a"><span class="np-desk-label" v-text="B.b.labels.a">${esc(t('js.modes.number.a'))}</span><span class="np-desk-out" dir="auto" v-text="B.b.tiles[${i}].a">${esc(x.a)}</span></p>
  <p class="np-desk-row np-desk-b"><span class="np-desk-label" v-text="B.b.labels.b">${esc(t('js.modes.number.b'))}</span><span class="np-desk-out" dir="auto" v-text="B.b.tiles[${i}].b">${esc(x.b)}</span></p>
</li>`;
  };
  let tileIndex = 0;
  const regionsHtml = REGIONS.map((r) => {
    const tiles = r.places.map(() => {
      const i = tileIndex++;
      return tile(PLACES[i], i);
    });
    return `<section class="np-region" aria-labelledby="rg-${r.id}">
  <header class="np-region-head">${icon('flag')}<h3 id="rg-${r.id}">${esc(regionName(r))}</h3><span>${esc(t('hall.localesCount', { n: r.places.length }))}</span></header>
  <ol class="np-desks" aria-label="${esc(regionName(r))}">
${tiles.join('\n')}
  </ol>
</section>`;
  }).join('\n');
  const modeBtn = (m, ic) => `<button type="button" role="radio" class="np-seg-btn" aria-checked="${m === 'number'}" :aria-checked="B.mode === '${m}' ? 'true' : 'false'" tabindex="${m === 'number' ? 0 : -1}" :tabindex="B.mode === '${m}' ? 0 : -1" @click="setMode('${m}')" @keydown="radioKeys($event)">${icon(ic)}<span>${esc(t(`hall.modes.${m}`))}</span></button>`;
  const exampleChips = Object.entries(EXAMPLES).map(([m, list]) => `<div class="np-chips np-examples" ${m === 'number' ? '' : 'style="display:none" '}v-show="B.mode === '${m}'" role="group" aria-label="${esc(t('hall.examplesLabel'))}"><span class="np-chips-label">${esc(t('console.try'))}</span>${list.map((x) => `<button type="button" class="np-chip" dir="ltr" @click="B.text = ${jsq(x)}">${esc(x)}</button>`).join('')}</div>`).join('');
  const hall = `<section id="hall" class="np-sec np-hall" aria-labelledby="hall-title">
  <div class="np-wrap">
    <div class="np-hall-head">
      ${sectionHead({ t, n: 2, eyebrow: t('hall.eyebrow'), h2: t('hall.title', { n: PLACES.length }), id: 'hall-title', p: t('hall.lead') })}
      <div class="np-hemi-wrap" aria-hidden="true">
        ${hemicycle(states, names)}
        <p class="np-bubble np-bubble-hall" v-text="B.b.bubble">${esc(B.b.bubble)}</p>
      </div>
    </div>
    <div class="np-board" data-mode="number" :data-mode="B.mode" v-effect="B.b = computeBoard(B.text, B.mode)">
      <div class="np-board-bar">
        <div class="np-board-in">
          <label class="np-board-label" for="np-board-text" v-text="B.mode === 'detect' ? ${jsq(t('hall.labelDetect'))} : (B.mode === 'currency' ? ${jsq(t('hall.labelCurrency'))} : ${jsq(t('hall.labelNumber'))})">${esc(t('hall.labelNumber'))}</label>
          <input id="np-board-text" class="np-board-field" value="${esc(B.text)}" v-model="B.text" autocomplete="off" spellcheck="false" aria-describedby="np-board-hint">
          ${exampleChips}
        </div>
        <div class="np-board-side">
          <div class="np-seg" role="radiogroup" aria-label="${esc(t('hall.modeGroup'))}">${modeBtn('number', 'hash')}${modeBtn('currency', 'coins')}${modeBtn('detect', 'scan')}</div>
          <div class="np-score">
            <p class="np-score-item np-score-bad"><strong v-text="B.b.wrong">${B.b.wrong}</strong><span v-text="B.mode === 'detect' ? ${jsq(t('hall.scoreWrongDetect'))} : ${jsq(t('hall.scoreWrong'))}">${esc(t('hall.scoreWrong'))}</span></p>
            <p class="np-score-item np-score-good"><strong v-text="B.b.right">${B.b.right}</strong><span v-text="B.mode === 'detect' ? ${jsq(t('hall.scoreRightDetect'))} : (B.mode === 'currency' ? ${jsq(t('hall.scoreRightCurrency'))} : ${jsq(t('hall.scoreRight'))})">${esc(t('hall.scoreRight'))}</span></p>
          </div>
        </div>
      </div>
      <p class="np-board-hint" id="np-board-hint"><span v-text="B.b.labels.hint">${esc(t('js.modes.number.hint'))}</span> <strong v-text="B.b.note"></strong></p>
      <div class="np-detect" style="display:none" v-show="B.mode === 'detect'">
        <div>
          <p class="np-detect-label">${esc(t('hall.detectPicks'))}</p>
          <p class="np-detect-value"><span v-text="B.b.detect ? B.b.detect.value : ''"></span><span class="np-badge" :data-warn="B.b.detect && B.b.detect.ambiguous ? 'true' : 'false'" v-text="B.b.detect ? B.b.detect.verdict : ''"></span></p>
          <div class="np-confidence"><span>${esc(t('console.confidence'))}</span><span class="np-meter"><i :style="{ width: (B.b.detect ? B.b.detect.confidence : 0) + '%' }"></i></span><strong v-text="(B.b.detect ? B.b.detect.confidence : 0) + '%'"></strong></div>
        </div>
        <div>
          <p class="np-detect-reason" v-text="B.b.detect ? B.b.detect.reason : ''"></p>
          <ul class="np-readings" aria-label="${esc(t('hall.readingsLabel'))}">
            <li v-for="r in (B.b.detect ? B.b.detect.readings : [])" :key="r.value" :data-best="r.best ? 'true' : 'false'"><code v-text="r.value"></code><span v-text="r.count"></span></li>
          </ul>
        </div>
      </div>
      <p class="np-summary" role="status" v-text="B.b.summary">${esc(B.b.summary)}</p>
      <div class="np-regions">
${regionsHtml}
      </div>
      <div class="np-legend">
        <span><i class="np-swatch np-swatch-bad"></i>${esc(t('hall.legendBad'))}</span>
        <span><i class="np-swatch np-swatch-good"></i>${esc(t('hall.legendGood'))}</span>
        <span><i class="np-swatch np-swatch-alt"></i>${esc(t('hall.legendAlt'))}</span>
        <span class="np-legend-note">${t('hall.legendNote', { v: VERSION })}</span>
      </div>
    </div>
  </div>
</section>`;

  // Record --------------------------------------------------------------------------------
  const R = record();
  const COLS = ['no', 'from', 'spoken', 'pf', 'np', 'verdict'];
  const recRows = R.slice(0, 6).map((row) => `<div class="np-rec-row" role="row" data-status="${row.status}">
      <span class="np-rec-cell np-c-no" role="cell" data-label="${esc(t('record.th.no'))}">${row.no}</span>
      <span class="np-rec-cell np-c-from" role="cell" data-label="${esc(t('record.th.from'))}">${esc(row.from)}</span>
      <span class="np-rec-cell np-c-spoken" role="cell" dir="auto" data-label="${esc(t('record.th.spoken'))}"><code>${esc(row.written)}</code></span>
      <span class="np-rec-cell np-c-pf" role="cell" data-label="parseFloat"><code>${esc(row.pf)}</code></span>
      <span class="np-rec-cell np-c-np" role="cell" data-label="numberparrot"><code>${esc(row.np)}</code></span>
      <span class="np-rec-cell np-c-verdict" role="cell" data-label="${esc(t('record.th.verdict'))}"><b class="np-stamp">${esc(t(`js.record.${row.status}`))}</b></span>
    </div>`).join('\n');
  const record_ = `<section id="record" class="np-sec np-record" aria-labelledby="rec-title">
  <div class="np-wrap">
    ${sectionHead({ t, n: 3, eyebrow: t('record.eyebrow'), h2: t('record.title'), id: 'rec-title', p: t('record.lead') })}
    <div class="np-paper" data-reveal>
      <div class="np-paper-head"><span>${icon('printer')}${esc(t('record.sheet'))}</span><span class="np-paper-meta">${esc(t('record.session'))} <b id="np-rec-page">1</b>/<span id="np-rec-pages">${Math.ceil(R.length / 6)}</span></span></div>
      <div class="np-rec" role="table" aria-label="${esc(t('record.tableLabel'))}">
        <div class="np-rec-row np-rec-headrow" role="row">${COLS.map((k) => `<span class="np-rec-th np-c-${k}" role="columnheader">${esc(k === 'pf' ? 'parseFloat' : k === 'np' ? 'numberparrot' : t(`record.th.${k}`))}</span>`).join('')}</div>
${recRows}
      </div>
      <div class="np-paper-foot">
        <p><span><i class="np-dot np-dot-verbatim"></i>${esc(t('record.legendVerbatim'))}</span><span><i class="np-dot np-dot-misheard"></i>${esc(t('record.legendMisheard'))}</span><span><i class="np-dot np-dot-lost"></i>${esc(t('record.legendLost'))}</span></p>
        <button type="button" class="np-btn np-btn-sm" id="np-rec-next">${icon('arrow')}${esc(t('record.next'))}</button>
      </div>
    </div>
  </div>
</section>`;

  // Cases ---------------------------------------------------------------------------------
  const CASES = [
    ['normalizeInput("1.234,", "pt-BR").value;\n// 1234', 'checkout.ts', 'pt-BR'],
    ['createParser("de-DE").parse("1.234,56");\n// 1234.56', 'import.ts', 'de-DE'],
    ['parseCurrency("\\uFFE51,235", "ja-JP").currency;\n// "JPY"', 'prices.ts', 'ja-JP'],
    ['parse("(1,234.56)", "en-GB");\n// -1234.56', 'ledger.ts', 'en-GB'],
    ['parseCurrency("\\u20B919.99", "en-IN", {\n  toMinorUnits: true,\n}).amount;\n// 1999', 'cents.ts', 'en-IN'],
    ['parse("1.5K", "en-US");  // 1500\nparse("2,5 Mio.", "de-DE");  // 2500000', 'compact.ts', 'en-US'],
    ['parse("\\u0661\\u066C\\u0662\\u0663\\u0664\\u066B\\u0665\\u0666", "ar-EG");\n// 1234.56', 'digits.ts', 'ar-EG'],
  ];
  const caseTexts = t.data.cases.items;
  const caseTabs = caseTexts.map((c, i) => `<button type="button" class="np-tab" role="tab" id="case-tab-${i}" aria-controls="case-panel-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" :aria-selected="cs === ${i} ? 'true' : 'false'" :tabindex="cs === ${i} ? 0 : -1" @click="cs = ${i}" @keydown="tabKeys($event)"><span class="np-tab-no" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span class="np-tab-title">${nb(esc(c.title))}</span></button>`).join('\n');
  const casePanels = caseTexts.map((c, i) => {
    const code = CASES[i][0].replace(/\\u([0-9A-F]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
    return `<div role="tabpanel" class="np-folder" id="case-panel-${i}" aria-labelledby="case-tab-${i}"${i === 0 ? '' : ' style="display:none"'} v-show="cs === ${i}">
  <p class="np-placard">${icon('pin')}<span>${esc(c.from)}</span><code>${CASES[i][2]}</code></p>
  <h3>${nb(esc(c.title))}</h3>
  <p>${esc(c.text)}</p>
  ${rawCode(code, 'ts', CASES[i][1], true)}
</div>`;
  }).join('\n');
  const cases = `<section id="cases" class="np-sec np-cases" aria-labelledby="cases-title">
  <div class="np-wrap">
    ${sectionHead({ t, n: 4, eyebrow: t('cases.eyebrow'), h2: t('cases.title', { n: caseTexts.length }), id: 'cases-title', p: t('cases.lead') })}
    <div class="np-folders" data-reveal>
      <div class="np-tabs" role="tablist" aria-label="${esc(t('cases.tabsLabel'))}" aria-orientation="vertical">
${caseTabs}
      </div>
      <div class="np-folder-wrap">
${casePanels}
      </div>
    </div>
  </div>
</section>`;

  // API -----------------------------------------------------------------------------------
  const apiList = API.map((fn, i) => `<button type="button" class="np-chan-btn" role="tab" id="api-tab-${fn.id}" aria-controls="api-panel-${fn.id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" :aria-selected="api === '${fn.id}' ? 'true' : 'false'" :tabindex="api === '${fn.id}' ? 0 : -1" @click="api = '${fn.id}'" @keydown="tabKeys($event)"><i class="np-led" aria-hidden="true"></i><code>${esc(fn.name)}</code><span>${esc(fn.summary)}</span></button>`).join('\n');
  const apiPanels = API.map((fn, i) => `<div role="tabpanel" id="api-panel-${fn.id}" aria-labelledby="api-tab-${fn.id}"${i === 0 ? '' : ' style="display:none"'} v-show="api === '${fn.id}'">
<p class="np-sig"><code>${esc(fn.signature)}</code></p>
${rawCode(fn.example, 'ts', `${fn.name}.ts`)}
<p class="np-api-more"><a href="api.html#${slug(fn.name)}">${esc(t('channels.more', { name: fn.name }))}</a></p>
</div>`).join('\n');
  const channels = `<section id="channels" class="np-sec np-channels" aria-labelledby="api-title">
  <div class="np-wrap">
    ${sectionHead({ t, n: 5, eyebrow: t('channels.eyebrow'), h2: t('channels.title'), id: 'api-title', p: t('channels.lead') })}
    <div class="np-rack" data-reveal>
      <div class="np-chan-list" role="tablist" aria-label="${esc(t('channels.tabsLabel'))}" aria-orientation="vertical">
${apiList}
      </div>
      <div class="np-lcd">
${apiPanels}
      </div>
    </div>
    <div class="np-install-row" data-reveal>
      <div><h3>${esc(t('channels.installTitle'))}</h3><p>${esc(t('channels.installP'))}</p></div>
      ${installTabs(t)}
    </div>
  </div>
</section>`;

  // Documents -----------------------------------------------------------------------------
  const docs = `<section id="documents" class="np-sec np-documents" aria-labelledby="docs-title">
  <div class="np-wrap">
    ${sectionHead({ t, n: 6, eyebrow: t('docs.eyebrow'), h2: t('docs.title'), id: 'docs-title', p: t('docs.lead', { n: guides.length }) })}
${docGrid(t, guides, '', null)}
  </div>
</section>`;

  // FAQ -----------------------------------------------------------------------------------
  const faqItems = faq.map((f, i) => `<div class="np-qa-item" data-open="${i === 0}" :data-open="fq === ${i} ? 'true' : 'false'">
  <h3><button type="button" class="np-qa-q" id="qa-q-${i}" aria-expanded="${i === 0}" :aria-expanded="fq === ${i} ? 'true' : 'false'" aria-controls="qa-a-${i}" @click="fq = fq === ${i} ? -1 : ${i}"><span>${nb(esc(f.q))}</span>${icon('plus', 'np-ic np-qa-plus')}</button></h3>
  <div class="np-qa-a" id="qa-a-${i}" role="region" aria-labelledby="qa-q-${i}"${i === 0 ? '' : ' style="display:none"'} v-show="fq === ${i}"><p>${f.a}</p></div>
</div>`).join('\n');
  const faqSection = `<section id="qa" class="np-sec np-faq" aria-labelledby="faq-title">
  <div class="np-wrap np-faq-grid">
    <div>
      ${sectionHead({ t, n: 7, eyebrow: t('faq.eyebrow'), h2: t('faq.title'), id: 'faq-title' })}
      <span class="np-pico np-faq-pico" aria-hidden="true">${picoHead()}</span>
    </div>
    <div class="np-qa" data-reveal>
${faqItems}
    </div>
  </div>
</section>`;

  return [hero, hall, record_, cases, channels, docs, faqSection].join('\n\n');
}

// ------------------------------------------------------------ 404
function notFound(allT) {
  const blocks = LANGS.map((lang) => {
    const t = allT[lang];
    const dir = lang === 'en' ? '' : `${lang}/`;
    return `<div class="np-lost-block" lang="${t('lang.html')}" data-lang="${lang}"${lang === 'en' ? '' : ' hidden'}>
    <div>
      ${plate(t, 0, t('notfound.eyebrow'))}
      <h1>${esc(t('notfound.h1'))}</h1>
      <p class="np-lede">${t('notfound.lead')}</p>
      <div class="np-cta"><a class="np-btn np-btn-primary" href="/numberparrot/${dir}">${icon('globe')}${esc(t('notfound.home'))}</a><a class="np-btn" href="/numberparrot/${dir}api.html">${icon('book')}${esc(t('hero.api'))}</a></div>
    </div>
  </div>`;
  }).join('\n');
  const t = allT.en;
  const bodyHtml = `<div class="np-wrap np-lost-grid">
  <div class="np-lost-copy">
${blocks}
  </div>
  <div class="np-lost-art">${lostScene(t('notfound.alt'))}</div>
</div>`;
  // Minimal chrome: GitHub Pages serves this file at any path, so every link is absolute.
  const html = `<!doctype html>
<html lang="en">
<head>${CS_FORCE}
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
${FORCE_STYLE}
<title>${esc(t('notfound.title'))} | numberparrot</title>
<meta name="robots" content="noindex">
<meta name="description" content="${esc(t('notfound.description'))}">
<link rel="icon" href="/numberparrot/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${v('/numberparrot/fonts/fonts.css')}">
<link rel="stylesheet" href="${v('/numberparrot/site.css')}">
<script>(function(){try{var l=localStorage.getItem('numberparrot:lang')||(navigator.language||'').slice(0,2).toLowerCase();if(l==='pt'||l==='es'||l==='ja'){document.addEventListener('DOMContentLoaded',function(){document.documentElement.lang=l==='pt'?'pt-BR':l;var b=document.querySelectorAll('.np-lost-block');for(var i=0;i<b.length;i++)b[i].hidden=b[i].getAttribute('data-lang')!==l})}}catch(e){}})();</script>
</head>
<body class="np-body-lost">
<main id="main">
${bodyHtml}
</main>
</body>
</html>
`;
  return html;
}

// ------------------------------------------------------------ run
highlighter = await createHighlighter({ themes: ['light-plus', 'dark-plus'], langs: Object.values(LANG_OF) });
const results = [];
const allT = {};
for (const lang of LANGS) allT[lang] = strings(lang);
for (const lang of LANGS) results.push(await buildLanguage(lang));
writeFileSync(join(root, 'docs/404.html'), notFound(allT));

const files = ['index.html', API_FILE, ...Object.keys(ROUTES)];
const alt = (file) => LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l === 'pt' ? 'pt-BR' : l}" href="${urlOf(l, file)}"/>`).join('') + `<xhtml:link rel="alternate" hreflang="x-default" href="${urlOf('en', file)}"/>`;
const urls = LANGS.flatMap((l) => files.map((f) => `  <url><loc>${urlOf(l, f)}</loc><lastmod>${MODIFIED}</lastmod>${alt(f)}</url>`));
writeFileSync(join(root, 'docs/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`);
writeFileSync(join(root, 'docs/robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
writeFileSync(join(root, 'docs/.nojekyll'), '');
highlighter.dispose();
for (const r of results) console.log(`${r.lang}: ${r.files.length} pages`);
console.log('wrote docs/404.html, sitemap.xml, robots.txt');
