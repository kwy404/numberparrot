// Interactive parts of the numberparrot site, built with Voodoo.js (https://kwy404.github.io/Voodoo.js/).
// Every page loads Voodoo with data-manual: this module gives it the page state (V.data), two
// accessible components (the language menu and the locale picker) and then starts it. The pages
// declare their behavior in HTML (v-model, v-text, @click, v-effect, v-theme-toggle).
// Plain JavaScript is only used where Voodoo cannot help: the clipboard, the native dialog, focus
// movement, the scroll reveal, the pointer tracking of Pico's eyes and the record rotation.
import { EXAMPLES, PASTES, PLACES, boardState, cityName, computeBoard, computePaste, localeCard, record, setStrings } from "./board-model.js?v=fc0b2fba08";

const V = window.V;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const store = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* storage unavailable: the choice lasts for this page only */
    }
  },
};

// Strings of the page language, written into the page by site/build.mjs.
let I18N = { js: {}, common: {}, search: {} };
try {
  I18N = JSON.parse(document.getElementById("np-i18n").textContent);
} catch {
  /* the board then falls back to English keys */
}
setStrings(I18N.js);
const LOCALE_KEY = "numberparrot:locale";
const LANG_KEY = "numberparrot:lang";

// Keyboard helpers --------------------------------------------------------------------------
/** Arrow, Home and End keys inside a group of tabs or radios: focus and click the target. */
function groupKeys(event, role) {
  const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
  if (!keys.includes(event.key)) return;
  const current = event.currentTarget;
  const group = current.closest(`[role=${role}list], [role=radiogroup]`) || current.parentElement;
  const items = [...group.querySelectorAll(`[role=${role}]`)].filter((el) => el.offsetParent !== null);
  const at = items.indexOf(current);
  if (at < 0) return;
  event.preventDefault();
  let next = at;
  if (event.key === "Home") next = 0;
  else if (event.key === "End") next = items.length - 1;
  else if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (at + 1) % items.length;
  else next = (at - 1 + items.length) % items.length;
  items[next].focus();
  items[next].click();
}

// Search ------------------------------------------------------------------------------------
let ENTRIES = [];
let SUGGESTED = [];

/** Ranked search over the index. Pure. */
function search(query, limit) {
  const words = String(query ?? "").toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!words.length) return SUGGESTED.slice(0, limit);
  const scored = [];
  for (const entry of ENTRIES) {
    let score = 0;
    for (const word of words) {
      if (!entry.hay.includes(word)) {
        score = -1;
        break;
      }
      if (entry.name.startsWith(word)) score += 6;
      else if (entry.name.includes(word)) score += 3;
      else score += 1;
    }
    if (score > 0) {
      if (entry.top) score += 2;
      scored.push([score, entry]);
    }
  }
  return scored
    .sort((a, b) => b[0] - a[0])
    .slice(0, limit)
    .map(([, entry]) => entry);
}

async function loadIndex() {
  if (!I18N.index) return;
  try {
    const url = new URL(I18N.index, document.baseURI).href;
    const list = (await import(url)).default;
    // The first entries after the pages are the reference and the functions: they lead the empty search.
    ENTRIES = list.map((entry, i) => ({
      ...entry,
      url: new URL(entry.url, document.baseURI).href,
      hay: `${entry.title} ${entry.text} ${entry.kind}`.toLowerCase(),
      name: entry.title.toLowerCase(),
      top: i >= 5 && i < 5 + 12,
    }));
    SUGGESTED = ENTRIES.filter((e) => e.top);
  } catch {
    ENTRIES = [];
  }
}

// Page state ---------------------------------------------------------------------------------
if (V) {
  await loadIndex();
  // Values and pure functions only, as the Voodoo.js security guide recommends.
  Object.assign(V.config.globals, { computeBoard, computePaste });
  // The paste box rows are prerendered for the first paint; the v-for rows take over.
  for (const row of document.querySelectorAll("[data-prerender]")) row.remove();

  const savedLocale = store.get(LOCALE_KEY);
  const startLocale = PLACES.some((p) => p.locale === savedLocale) ? savedLocale : "pt-BR";
  const dialog = () => document.getElementById("np-search");

  const S = V.data({
    menu: false,
    pm: "npm",
    copied: "",
    api: "parse",
    cs: 0,
    fq: 0,
    // search dialog and docs rail search
    q: "",
    hits: search("", 8),
    sel: 0,
    rq: "",
    rhits: [],
    // locale card
    locOpen: !matchMedia("(max-width: 1023px)").matches,
    loc: startLocale,
    trial: "1.234,56",
    card: localeCard(startLocale, "1.234,56"),
    // paste and see
    P: { text: PASTES[0].text, r: computePaste(PASTES[0].text) },
    // world board
    B: boardState(),
    openSearch() {
      const d = dialog();
      if (!d || d.open) return;
      S.q = "";
      S.menu = false;
      d.showModal();
      requestAnimationFrame(() => d.querySelector("input")?.focus());
    },
    closeSearch() {
      dialog()?.close();
    },
    move(step) {
      if (!S.hits.length) return;
      S.sel = (S.sel + step + S.hits.length) % S.hits.length;
      dialog()?.querySelectorAll(".np-hit")[S.sel]?.scrollIntoView({ block: "nearest" });
    },
    go() {
      const hit = S.hits[S.sel];
      if (!hit) return;
      S.closeSearch();
      location.href = hit.url;
    },
    goRail() {
      const hit = S.rhits[0];
      if (hit) location.href = hit.url;
    },
    sample(i) {
      S.P.text = PASTES[i].text;
    },
    setMode(mode) {
      const from = S.B.mode;
      S.B.mode = mode;
      if (mode === "detect") S.B.text = EXAMPLES.detect[0];
      else if (from === "detect") S.B.text = EXAMPLES[mode][0];
    },
    tabKeys(event) {
      groupKeys(event, "tab");
    },
    radioKeys(event) {
      groupKeys(event, "radio");
    },
    async copyText(text, id) {
      try {
        await navigator.clipboard.writeText(text);
        S.copied = id;
        setTimeout(() => {
          if (S.copied === id) S.copied = "";
        }, 1600);
      } catch {
        S.copied = "";
      }
    },
    copy(button) {
      const frame = button.closest(".np-code");
      const pre = frame && frame.querySelector("pre");
      if (pre) S.copyText(pre.textContent.replace(/\n$/, ""), frame.id);
    },
  });

  V.effect(() => {
    S.hits = search(S.q, 8);
    S.sel = 0;
  });
  V.effect(() => {
    S.rhits = search(S.rq, 6);
  });
  V.effect(() => {
    S.card = localeCard(S.loc, S.trial);
    store.set(LOCALE_KEY, S.loc);
  });

  addEventListener("keydown", (event) => {
    const typing = /^(INPUT|TEXTAREA)$/.test(event.target.tagName) || event.target.isContentEditable;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      S.openSearch();
    } else if (event.key === "/" && !typing) {
      event.preventDefault();
      const railInput = document.querySelector(".np-rail-search input");
      if (railInput && railInput.offsetParent) railInput.focus();
      else S.openSearch();
    } else if (event.key === "Escape" && S.menu) {
      S.menu = false;
    }
  });
  // A click on the backdrop closes the dialog.
  dialog()?.addEventListener("click", (event) => {
    if (event.target === dialog()) S.closeSearch();
  });

  // ---------------------------------------------------------------- language menu
  V.component("np-menu", {
    state() {
      return { open: false };
    },
    mounted() {
      const el = this.$el;
      document.addEventListener("click", (e) => {
        if (this.open && el && !el.contains(e.target)) this.open = false;
      });
      el.addEventListener("focusout", (e) => {
        if (this.open && e.relatedTarget && !el.contains(e.relatedTarget)) this.open = false;
      });
      // A language picked by hand is remembered, so the English home page stops guessing.
      el.addEventListener("click", (e) => {
        const a = e.target instanceof Element ? e.target.closest("a[data-lang]") : null;
        if (a) store.set(LANG_KEY, a.getAttribute("data-lang"));
      });
    },
    methods: {
      items() {
        return [...this.$el.querySelectorAll("[role=menuitem]")];
      },
      focusItem(i) {
        this.$nextTick().then(() => {
          const list = this.items();
          if (!list.length) return;
          const at = i < 0 ? list.findIndex((a) => a.getAttribute("aria-current")) : i;
          list[Math.max(0, Math.min(list.length - 1, at))].focus();
        });
      },
      toggle() {
        this.open = !this.open;
      },
      btnKeys(e) {
        if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.open = true;
          this.focusItem(e.key === "ArrowDown" ? 0 : -1);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          this.open = true;
          this.focusItem(99);
        } else if (e.key === "Escape") {
          this.open = false;
        }
      },
      listKeys(e) {
        const list = this.items();
        const at = list.indexOf(document.activeElement);
        if (e.key === "ArrowDown") {
          e.preventDefault();
          list[(at + 1) % list.length].focus();
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          list[(at - 1 + list.length) % list.length].focus();
        } else if (e.key === "Home") {
          e.preventDefault();
          list[0].focus();
        } else if (e.key === "End") {
          e.preventDefault();
          list[list.length - 1].focus();
        } else if (e.key === "Escape" || e.key === "Tab") {
          this.open = false;
          if (e.key === "Escape") {
            e.preventDefault();
            this.$el.querySelector(".np-lang-btn")?.focus();
          }
        }
      },
    },
  });

  // ---------------------------------------------------------------- locale picker (listbox)
  V.component("np-lb", {
    state() {
      return { open: false, label: "" };
    },
    mounted() {
      const value = this.$el.getAttribute("data-value");
      this.label = this.labelFor(value);
      const el = this.$el;
      document.addEventListener("click", (e) => {
        if (this.open && el && !el.contains(e.target)) this.open = false;
      });
      el.addEventListener("focusout", (e) => {
        if (this.open && e.relatedTarget && !el.contains(e.relatedTarget)) this.open = false;
      });
      // The card follows the stored locale on load.
      if (S.loc !== value) this.choose(el.querySelector(`[data-value="${S.loc}"]`), false);
    },
    methods: {
      options() {
        return [...this.$el.querySelectorAll("[role=option]")];
      },
      labelFor(value) {
        const li = this.$el.querySelector(`[data-value="${value}"]`);
        return li ? `${value} ${li.querySelector("span").textContent}` : value;
      },
      mark(li) {
        const list = this.$el.querySelector("[role=listbox]");
        for (const o of this.options()) o.classList.toggle("is-active", o === li);
        if (li) {
          list.setAttribute("aria-activedescendant", li.id);
          li.scrollIntoView({ block: "nearest" });
        }
      },
      choose(li, close = true) {
        if (!li) return;
        for (const o of this.options()) o.setAttribute("aria-selected", String(o === li));
        const value = li.getAttribute("data-value");
        this.label = this.labelFor(value);
        S.loc = value;
        if (close) {
          this.open = false;
          this.$el.querySelector("[role=combobox]")?.focus();
        }
      },
      toggle() {
        this.open ? (this.open = false) : this.show();
      },
      show() {
        this.open = true;
        this.$nextTick().then(() => {
          const list = this.$el.querySelector("[role=listbox]");
          list.focus();
          this.mark(this.options().find((o) => o.getAttribute("aria-selected") === "true") || this.options()[0]);
        });
      },
      clicked(e) {
        this.choose(e.target instanceof Element ? e.target.closest("[role=option]") : null);
      },
      btnKeys(e) {
        if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
          e.preventDefault();
          this.show();
        } else if (e.key === "Escape") this.open = false;
      },
      listKeys(e) {
        const list = this.options();
        const at = list.findIndex((o) => o.classList.contains("is-active"));
        const go = (i) => {
          e.preventDefault();
          this.mark(list[Math.max(0, Math.min(list.length - 1, i))]);
        };
        if (e.key === "ArrowDown") go(at + 1);
        else if (e.key === "ArrowUp") go(at - 1);
        else if (e.key === "Home") go(0);
        else if (e.key === "End") go(list.length - 1);
        else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.choose(list[at]);
        } else if (e.key === "Escape" || e.key === "Tab") {
          this.open = false;
          if (e.key === "Escape") {
            e.preventDefault();
            this.$el.querySelector("[role=combobox]")?.focus();
          }
        } else if (e.key.length === 1) {
          // Type a few letters of a code or a city to jump to it.
          const typed = (this._typed = ((this._typed || "") + e.key).toLowerCase());
          clearTimeout(this._typedTimer);
          this._typedTimer = setTimeout(() => (this._typed = ""), 700);
          const hit = list.find((o) => o.textContent.toLowerCase().startsWith(typed)) || list.find((o) => o.textContent.toLowerCase().includes(typed));
          if (hit) this.mark(hit);
        }
      },
    },
  });

  V.start();
}

// Scroll reveal ---------------------------------------------------------------------------------
{
  const items = [...document.querySelectorAll("[data-reveal]")];
  if (items.length && "IntersectionObserver" in window && !reduce) {
    document.documentElement.classList.add("np-reveal-on");
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    for (const el of items) io.observe(el);
  }
}

// The booth: Pico's eyes follow the pointer, the ON AIR lamp lights while you work ------------------------
{
  const booth = document.querySelector("[data-booth]");
  const pico = booth && booth.querySelector("[data-pico]");
  if (booth && pico) {
    let idle;
    const lamp = (on) => booth.setAttribute("data-on", String(on));
    const wake = () => {
      lamp(true);
      clearTimeout(idle);
      idle = setTimeout(() => lamp(false), 9000);
    };
    wake();
    const console_ = document.querySelector(".np-console");
    for (const type of ["input", "focusin", "pointerdown"]) console_?.addEventListener(type, wake);
    const look = (x, y) => {
      const r = pico.getBoundingClientRect();
      const dx = x - (r.left + r.width / 2);
      const dy = y - (r.top + r.height * 0.42);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 260);
      pico.style.setProperty("--px", ((dx / d) * 9 * k).toFixed(1));
      pico.style.setProperty("--py", ((dy / d) * 7 * k).toFixed(1));
    };
    if (!reduce) addEventListener("pointermove", (e) => look(e.clientX, e.clientY), { passive: true });
  }
}

// The record: the sheet shows six sessions at a time and the button turns the page -----------------------
{
  const next = document.getElementById("np-rec-next");
  const rows = [...document.querySelectorAll(".np-rec-row:not(.np-rec-headrow)")];
  if (next && rows.length) {
    const all = record();
    const per = rows.length;
    const pages = Math.ceil(all.length / per);
    const pageEl = document.getElementById("np-rec-page");
    let page = 0;
    const draw = () => {
      rows.forEach((row, i) => {
        const r = all[page * per + i];
        row.hidden = !r;
        if (!r) return;
        row.dataset.status = r.status;
        row.style.setProperty("--r", String(i));
        row.querySelector(".np-c-no").textContent = r.no;
        row.querySelector(".np-c-from").textContent = r.from;
        row.querySelector(".np-c-spoken code").textContent = r.written;
        row.querySelector(".np-c-pf code").textContent = r.pf;
        row.querySelector(".np-c-np code").textContent = r.np;
        row.querySelector(".np-stamp").textContent = I18N.js.record[r.status];
        if (!reduce) {
          row.classList.remove("np-type");
          void row.offsetWidth;
          row.classList.add("np-type");
        }
      });
      if (pageEl) pageEl.textContent = String(page + 1);
    };
    next.addEventListener("click", () => {
      page = (page + 1) % pages;
      draw();
    });
    const paper = document.querySelector(".np-paper");
    if (paper && !reduce && "IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        rows.forEach((row, i) => row.style.setProperty("--r", String(i)));
        for (const row of rows) row.classList.add("np-type");
      });
      io.observe(paper);
    }
  }
}
