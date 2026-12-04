// Fails when a translation is incomplete: a missing or extra key in site/i18n/<lang>.json, a changed
// {placeholder} or HTML tag, a guide or API entry that differs from English, a README that is
// missing, or a built page that is missing for a language.
//
//   node scripts/check-i18n.mjs
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const LANGS = ["en", "pt", "es", "ja"];
const READMES = { en: "README.md", pt: "i18n/README.pt-BR.md", es: "i18n/README.es.md", ja: "i18n/README.ja.md" };
const problems = [];
const fail = (msg) => problems.push(msg);

const flat = (obj, prefix = "", out = {}) => {
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === "object") flat(v, `${prefix}${k}.`, out);
    else out[`${prefix}${k}`] = v;
  }
  return out;
};
const holes = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
const tags = (s) => [...String(s).matchAll(/<\/?([a-z0-9]+)/gi)].map((m) => m[1].toLowerCase()).sort().join(",");

// Inline tags (code, strong, a, em) may move with the grammar; the block structure may not.
const blockTags = (s) =>
  tags(
    String(s)
      .replace(/<pre[\s\S]*?<\/pre>/g, "<pre>")
      .replace(/<\/?(code|strong|em|a|b|i|span|kbd)\b[^>]*>/gi, ""),
  );
const strings = {};
for (const lang of LANGS) strings[lang] = flat(JSON.parse(readFileSync(join(root, `site/i18n/${lang}.json`), "utf8")));
const base = strings.en;
for (const lang of LANGS.slice(1)) {
  const t = strings[lang];
  for (const key of Object.keys(base)) {
    if (!(key in t)) fail(`${lang}: missing key ${key}`);
    else {
      if (typeof t[key] === "string" && t[key].trim() === "") fail(`${lang}: empty value for ${key}`);
      if (holes(base[key]) !== holes(t[key])) fail(`${lang}: placeholders differ in ${key}`);
      if (tags(base[key]) !== tags(t[key])) fail(`${lang}: html tags differ in ${key}`);
    }
  }
  for (const key of Object.keys(t)) if (!(key in base)) fail(`${lang}: extra key ${key}`);
}

const content = {};
for (const lang of LANGS) content[lang] = await import(pathToFileURL(join(root, `site/content/${lang}.mjs`)).href);
const codeBlocks = (html) => (String(html).match(/<pre[\s\S]*?<\/pre>/g) || []).length;
for (const lang of LANGS.slice(1)) {
  const g = content[lang].GUIDES;
  const e = content.en.GUIDES;
  if (g.length !== e.length) fail(`${lang}: ${g.length} guides, English has ${e.length}`);
  e.forEach((guide, i) => {
    const x = g[i];
    if (!x) return;
    if (x.file !== guide.file) fail(`${lang}: guide ${i} file ${x.file} is not ${guide.file}`);
    for (const k of ["nav", "title", "description", "summary"]) if (!x[k] || x[k] === guide[k]) fail(`${lang}: guide ${guide.file} has an untranslated ${k}`);
    if (codeBlocks(x.body()) !== codeBlocks(guide.body())) fail(`${lang}: guide ${guide.file} has a different number of code blocks`);
    if (blockTags(x.body()) !== blockTags(guide.body())) fail(`${lang}: guide ${guide.file} has different html structure`);
  });
  const a = content[lang].API;
  const ea = content.en.API;
  if (a.length !== ea.length) fail(`${lang}: ${a.length} API entries, English has ${ea.length}`);
  ea.forEach((fn, i) => {
    if (a[i] && (a[i].id !== fn.id || a[i].name !== fn.name)) fail(`${lang}: API entry ${i} differs from English`);
  });
}

for (const lang of LANGS) {
  const readme = join(root, READMES[lang]);
  if (!existsSync(readme)) fail(`${lang}: ${READMES[lang]} is missing`);
  else {
    const text = readFileSync(readme, "utf8");
    for (const file of Object.values(READMES)) if (!text.includes(file.replace("README.md", "README.md")) && file !== READMES[lang] && !text.includes(file.split("/").pop())) fail(`${READMES[lang]}: no link to ${file}`);
    for (const m of text.matchAll(/(?:src|srcset)="(?!https?:)([^"]+)"/g)) if (!existsSync(join(root, m[1]))) fail(`${READMES[lang]}: image ${m[1]} does not exist`);
  }
  const dir = lang === "en" ? "docs" : `docs/${lang}`;
  for (const g of content.en.GUIDES.map((x) => x.file).concat(["index.html", "api.html"])) if (!existsSync(join(root, dir, g))) fail(`${lang}: built page ${dir}/${g} is missing (run node site/build.mjs)`);
}

if (problems.length) {
  console.error(problems.join("\n"));
  console.error(`\ncheck-i18n: ${problems.length} problem(s)`);
  process.exit(1);
}
console.log(`check-i18n: ${LANGS.length} languages, ${Object.keys(base).length} strings, ${content.en.GUIDES.length} guides, ${content.en.API.length} API entries, ${LANGS.length} READMEs. OK`);
