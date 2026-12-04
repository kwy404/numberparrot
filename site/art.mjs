// The art of the interpreting booth: the glyphfox icon sprite and the hand drawn SVG
// illustrations (Pico with a headset, the booth scene, the hemicycle of delegate seats,
// the 404 scene, the favicon). Colors come from CSS custom properties (--c-*) in
// docs/site.css, so the same markup follows the light and the dark theme. The same
// functions draw the standalone files (README banner, favicon) with fixed colors.
// Used by site/build.mjs and scripts/build-assets.mjs.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pico, PICO_COLORS } from '../scripts/pico.mjs';

const require = createRequire(import.meta.url);
const GLYPHFOX = JSON.parse(readFileSync(require.resolve('glyphfox/icons.json'), 'utf8'));

// Icon names on the page mapped to glyphfox icons.
const ICONS = {
  mic: 'mic',
  headset: 'headset',
  headphones: 'headphones',
  radio: 'radio',
  globe: 'globe',
  coins: 'coins',
  copy: 'copy',
  check: 'check',
  search: 'search',
  sun: 'sun',
  moon: 'moon',
  system: 'monitor',
  menu: 'menu',
  close: 'x',
  book: 'book-open',
  arrow: 'arrow-right',
  github: 'brand-github',
  linkedin: 'brand-linkedin',
  package: 'package',
  clock: 'clock',
  hash: 'hash',
  percent: 'percent',
  quote: 'quote',
  type: 'type',
  file: 'file-text',
  files: 'files',
  folder: 'folder',
  list: 'list',
  table: 'table',
  receipt: 'receipt',
  printer: 'printer',
  signal: 'signal',
  megaphone: 'megaphone',
  help: 'circle-help',
  plus: 'plus',
  minus: 'minus',
  down: 'chevron-down',
  up: 'chevron-up',
  right: 'chevron-right',
  external: 'external-link',
  download: 'download',
  history: 'history',
  tag: 'tag',
  calc: 'calculator',
  flag: 'flag',
  sparkles: 'sparkles',
  zap: 'zap',
  shield: 'shield-check',
  terminal: 'terminal',
  code: 'code',
  braces: 'braces',
  scan: 'scan',
  volume: 'volume',
  pin: 'flag',
  paste: 'clipboard-list',
};

/** One hidden sprite per page; icons are then <svg><use href="#i-name"/></svg>. */
export function sprite() {
  const symbols = Object.entries(ICONS).map(([id, name]) => {
    const data = GLYPHFOX[name];
    if (!data) throw new Error(`glyphfox has no icon "${name}"`);
    return `<symbol id="i-${id}" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${data.body}</g></symbol>`;
  });
  return `<svg class="np-sprite" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><defs>
${symbols.join('\n')}
</defs></svg>`;
}

/** An icon from the sprite. */
export function icon(name, cls = 'np-ic') {
  if (!ICONS[name]) throw new Error(`unknown icon ${name}`);
  return `<svg class="${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;
}

/** Replaces the CSS variables of an illustration with the fixed colors of a palette, for standalone files. */
export function solid(svg, palette) {
  return svg.replace(/var\(--c-([a-z0-9-]+)\)/g, (m, k) => {
    if (!palette[k]) throw new Error(`no standalone color for --c-${k}`);
    return palette[k];
  });
}

export const LIGHT = {
  wall: '#cfd3cb', slat: '#bcc2b8', slat2: '#d7dbd3', frame: '#12161a', glass: '#8db6c2', glass2: '#b9d6de',
  room: '#27323a', room2: '#3a4852', lime: '#a6dc12', red: '#e2381c', redglow: '#ff7a5c', screen: '#12161a',
  ink: '#12161a', panel: '#f2f3ee', steel: '#4b5560', desk: '#dfe2da', desk2: '#c4c9bf', bg: '#e6e7e1', paper: '#f7f6ee',
  headset: '#242b31', limeink: '#4a6a00', soft: '#4b5560',
};
export const DARK = {
  wall: '#141b20', slat: '#10161a', slat2: '#1a2227', frame: '#05080a', glass: '#28454f', glass2: '#3b6371',
  room: '#0d1317', room2: '#18222a', lime: '#c6f432', red: '#ff5a3d', redglow: '#ff8566', screen: '#05080a',
  ink: '#e8eee9', panel: '#12181d', steel: '#a7b3ba', desk: '#1c252b', desk2: '#121a1f', bg: '#0a0d10', paper: '#151c21',
  headset: '#0d1114', limeink: '#c6f432', soft: '#a7b3ba',
};

// ------------------------------------------------------------ Pico
/** Pico the parrot, seen in profile, with a headset and a boom microphone. */
export function picoHead(cls = 'np-pico-base') {
  const body = pico(PICO_COLORS)
    .replace(
      /<circle cx="250" cy="130" r="17" fill="#1D2B3A"\/>\s*<circle cx="256" cy="123" r="6" fill="#FFFFFF"\/>/,
      '<g class="np-pupil"><circle cx="250" cy="130" r="17" fill="#1D2B3A"/><circle cx="256" cy="123" r="6" fill="#FFFFFF"/></g>',
    )
    .replace('<g id="pico">', '<g>');
  const headset = `<g class="np-headset">
    <path d="M178 134 C146 40 270 14 266 96" fill="none" stroke="var(--c-headset)" stroke-width="13" stroke-linecap="round"/>
    <path d="M178 134 C150 52 262 26 262 92" fill="none" stroke="var(--c-lime)" stroke-width="2.5" stroke-linecap="round" opacity=".85"/>
    <ellipse cx="178" cy="164" rx="23" ry="31" fill="var(--c-headset)"/>
    <ellipse cx="178" cy="164" rx="13" ry="20" fill="none" stroke="var(--c-lime)" stroke-width="3"/>
    <path d="M170 192 C176 238 240 240 274 200" fill="none" stroke="var(--c-headset)" stroke-width="6" stroke-linecap="round"/>
    <circle cx="276" cy="198" r="11" fill="var(--c-headset)"/>
    <circle class="np-mic-led" cx="276" cy="198" r="4.5" fill="var(--c-lime)"/>
  </g>`;
  return `<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" aria-hidden="true" focusable="false">${body}${headset}</svg>`;
}

// ------------------------------------------------------------ the booth scene
/** Back layer of the booth: the wall of acoustic slats, the lamp and the empty room behind the glass. */
export function boothBack(lamp) {
  const slats = [];
  for (let x = 0; x < 640; x += 14) slats.push(`<rect x="${x}" y="0" width="9" height="440" fill="var(--c-slat)"/><rect x="${x + 9}" y="0" width="5" height="440" fill="var(--c-slat2)"/>`);
  return `<svg class="np-booth-back" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 440" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
  <rect width="640" height="440" fill="var(--c-wall)"/>
  ${slats.join('')}
  <rect x="86" y="74" width="468" height="300" rx="14" fill="var(--c-frame)"/>
  <rect x="100" y="88" width="440" height="272" rx="6" fill="var(--c-room)"/>
  <path d="M100 88h440v70c-60 14-140 20-220 20S160 172 100 158z" fill="var(--c-room2)" opacity=".55"/>
  <rect x="150" y="104" width="340" height="8" rx="4" fill="var(--c-glass2)" opacity=".5"/>
  <g class="np-lamp" transform="translate(320 36)">
    <rect x="-70" y="-24" width="140" height="48" rx="10" fill="var(--c-frame)"/>
    <rect class="np-lamp-glass" x="-62" y="-17" width="124" height="34" rx="6" fill="var(--c-red)"/>
    <text x="0" y="6" text-anchor="middle" class="np-lamp-text">${lamp}</text>
  </g>
</svg>`;
}

/** Front layer of the booth: the desk with the console and the glass with its reflection. */
export function boothFront() {
  const faders = [];
  for (let i = 0; i < 6; i++) {
    const x = 196 + i * 40;
    const y = 338 + ((i * 7) % 5) * 3;
    faders.push(`<rect x="${x}" y="326" width="6" height="30" rx="3" fill="var(--c-frame)"/><rect x="${x - 5}" y="${y}" width="16" height="9" rx="2.5" fill="var(--c-panel)" stroke="var(--c-frame)" stroke-width="1.5"/>`);
  }
  return `<svg class="np-booth-front" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 440" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
  <path d="M100 316c120-14 320-14 440 0v44H100z" fill="var(--c-desk)"/>
  <path d="M100 316c120-14 320-14 440 0v6c-120-14-320-14-440 0z" fill="var(--c-desk2)"/>
  <rect x="168" y="318" width="304" height="42" rx="6" fill="var(--c-screen)"/>
  ${faders.join('')}
  <circle cx="148" cy="338" r="5" fill="var(--c-lime)"/><circle cx="148" cy="352" r="5" fill="var(--c-steel)"/>
  <circle cx="492" cy="338" r="5" fill="var(--c-red)"/><circle cx="492" cy="352" r="5" fill="var(--c-lime)"/>
  <path d="M100 88h440v272H100z" fill="none" stroke="var(--c-frame)" stroke-width="2"/>
  <path d="M120 88h92L150 360h-50z" fill="var(--c-glass2)" opacity=".16"/>
  <path d="M236 88h40l-62 272h-40z" fill="var(--c-glass2)" opacity=".1"/>
  <rect x="86" y="74" width="468" height="300" rx="14" fill="none" stroke="var(--c-frame)" stroke-width="3"/>
</svg>`;
}

// ------------------------------------------------------------ the hemicycle
const SEAT_ROWS = [
  [88, 11],
  [118, 13],
  [148, 15],
];
/** Seats of the hall as [x, y], ordered left to right, so regions sit side by side as blocs. */
export function seatPositions() {
  const seats = [];
  for (const [radius, count] of SEAT_ROWS) {
    for (let i = 0; i < count; i++) {
      const angle = Math.PI - (Math.PI * (i + 0.5)) / count;
      seats.push({ x: 180 + radius * Math.cos(angle), y: 168 - radius * Math.sin(angle), angle });
    }
  }
  return seats.sort((a, b) => b.angle - a.angle || a.y - b.y);
}

/** The hemicycle of delegate seats. `states` gives the starting state of every seat. */
export function hemicycle(states, names, bound = true) {
  const seats = seatPositions();
  const circles = seats
    .map((s, i) => {
      const st = states[i] || 'muted';
      return `<circle class="np-seat" cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" r="6.4" data-s="${st}"${bound ? ` :data-s="B.b.tiles[${i}].bs"` : ''}><title>${names[i] || ''}</title></circle>`;
    })
    .join('\n');
  return `<svg class="np-hemi" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 190" aria-hidden="true" focusable="false">
  <path d="M26 168a154 154 0 0 1 308 0" fill="none" stroke="var(--c-line)" stroke-width="1" stroke-dasharray="2 5" opacity=".7"/>
  <rect x="162" y="148" width="36" height="22" rx="4" fill="var(--c-frame)"/>
  <rect x="168" y="154" width="24" height="5" rx="2.5" fill="var(--c-lime)"/>
${circles}
</svg>`;
}

// ------------------------------------------------------------ 404
/** Pico with a cable that is no longer plugged in. */
export function lostScene(label) {
  return `<svg class="np-lost" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" role="img" aria-label="${label}">
  <rect x="20" y="236" width="440" height="22" rx="6" fill="var(--c-desk2)"/>
  <rect x="120" y="258" width="240" height="70" rx="8" fill="var(--c-screen)"/>
  <g fill="var(--c-frame)"><rect x="150" y="272" width="6" height="40" rx="3"/><rect x="190" y="272" width="6" height="40" rx="3"/><rect x="230" y="272" width="6" height="40" rx="3"/></g>
  <g fill="var(--c-panel)" stroke="var(--c-frame)" stroke-width="1.5"><rect x="145" y="296" width="16" height="9" rx="2.5"/><rect x="185" y="282" width="16" height="9" rx="2.5"/><rect x="225" y="300" width="16" height="9" rx="2.5"/></g>
  <path d="M350 258c40 6 56-26 36-48s-60-14-60 12" fill="none" stroke="var(--c-frame)" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 0"/>
  <path d="M326 224l-10-10m10 10l-14 2" stroke="var(--c-red)" stroke-width="4" stroke-linecap="round"/>
  <g transform="translate(150 20) scale(.66)">${pico(PICO_COLORS).replace('<g id="pico">', '<g>')}</g>
  <circle cx="392" cy="98" r="30" fill="var(--c-panel)" stroke="var(--c-frame)" stroke-width="2"/>
  <text x="392" y="106" text-anchor="middle" class="np-lost-nan">NaN</text>
</svg>`;
}

// ------------------------------------------------------------ standalone files
/** The favicon: the head of Pico with a headset on a dark tile. */
export function favicon() {
  const head = pico(PICO_COLORS)
    .replace('<g id="pico">', '<g>');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><title>numberparrot</title>
<rect width="64" height="64" rx="14" fill="#12161a"/>
<g transform="translate(-8 -6) scale(.2)" >${head}
<path d="M178 134 C146 40 270 14 266 96" fill="none" stroke="#a6dc12" stroke-width="14" stroke-linecap="round"/>
<ellipse cx="178" cy="164" rx="24" ry="32" fill="#a6dc12"/>
<path d="M170 192 C176 238 240 240 274 200" fill="none" stroke="#a6dc12" stroke-width="7" stroke-linecap="round"/>
<circle cx="276" cy="198" r="12" fill="#e2381c"/></g>
</svg>
`;
}
