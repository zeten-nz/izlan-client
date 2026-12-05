// Qism 10.1 — "oldin / keyin" taqqoslash sahifasi: docs/izlan-2.0/screens/compare.html
// Oldin: screens/before/<nom>--{mobile,desktop}.png (Qism 0.7). Keyin: screens/after/<til>/<nom>--{402,1440}.jpg (audit.e2e.mjs).
//   node e2e/release/compare-page.mjs
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const SCREENS = path.resolve("../docs/izlan-2.0/screens");
// [sarlavha, oldingi nom, keyingi nom]
const PAIRS = [
  ["Bosh sahifa (mehmon)", "landing", "guest-home"],
  ["Kirish", "login", "login"],
  ["Ro'yxatdan o'tish", "register", "register"],
  ["O'quvchi: Asosiy", "student-home", "student-home"],
  ["Yo'nalishlar / O'rganish", "student-directions", "student-directions"],
  ["Profil", "student-account", "student-account"],
  ["Balans / Premium", "student-balance", "student-balance"],
  ["Daftar", "student-notebook", "student-notebook"],
  ["Progress", "student-progress", "student-progress"],
  ["Mukofotlar", "student-rewards", "student-rewards"],
  ["Grammatika", "grammar", "grammar"],
];
const EXTRA = ["guest-learn", "guest-board", "guest-test", "guest-about", "student-practice", "student-compete", "student-leaderboard"];

const rel = (p) => path.relative(SCREENS, p).split(path.sep).join("/");
const img = (p, alt) => (existsSync(p) ? `<img loading="lazy" src="${rel(p)}" alt="${alt}">` : `<div class="none">surat yo'q</div>`);
const ORDER = ["uz", "uz-Cyrl", "ru", "en"];
const locales = existsSync(path.join(SCREENS, "after")) ? readdirSync(path.join(SCREENS, "after")).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)) : [];

let rows = "";
for (const [title, before, after] of PAIRS) {
  for (const [vpB, vpA, label] of [
    ["mobile", "402", "Telefon"],
    ["desktop", "1440", "Kompyuter"],
  ]) {
    rows += `<section class="${vpB}"><h2>${title} <small>${label}</small></h2><div class="grid">
      <figure><figcaption>Oldin</figcaption>${img(path.join(SCREENS, "before", `${before}--${vpB}.png`), `${title} oldin`)}</figure>
      ${locales.map((l) => `<figure><figcaption>Keyin · ${l}</figcaption>${img(path.join(SCREENS, "after", l, `${after}--${vpA}.jpg`), `${title} keyin ${l}`)}</figure>`).join("")}
    </div></section>`;
  }
}
let extra = "";
for (const n of EXTRA)
  extra += `<section class="mobile"><h2>${n} <small>yangi ekran</small></h2><div class="grid">${locales
    .flatMap((l) => ["320", "402", "768"].map((w) => `<figure><figcaption>${l} · ${w}px</figcaption>${img(path.join(SCREENS, "after", l, `${n}--${w}.jpg`), `${n} ${l} ${w}`)}</figure>`))
    .join("")}</div></section>`;

const html = `<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Izlan 2.0 — oldin / keyin</title>
<style>
body{margin:0;font:15px/1.5 system-ui,sans-serif;background:#f6f7f9;color:#1b1d22}
header{padding:24px 28px;background:#fff;border-bottom:1px solid #e3e6ea;position:sticky;top:0;z-index:1}
h1{margin:0;font-size:24px}header p{margin:4px 0 0;color:#5c6370}
main{padding:20px 28px;display:grid;gap:28px}
section{background:#fff;border-radius:16px;padding:18px;box-shadow:0 1px 3px #0001}
h2{margin:0 0 12px;font-size:18px}h2 small{color:#8a919c;font-weight:500;margin-left:6px}
.grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));align-items:start}
.desktop .grid{grid-template-columns:repeat(auto-fill,minmax(520px,1fr))}
figure{margin:0}figcaption{font-weight:600;font-size:13px;margin-bottom:6px;color:#3a3f47}
img{width:100%;max-height:900px;object-fit:cover;object-position:top;border:1px solid #e3e6ea;border-radius:10px;display:block}
.none{padding:40px;text-align:center;color:#8a919c;border:1px dashed #cfd4da;border-radius:10px}
</style></head><body>
<header><h1>Izlan 2.0 — oldin / keyin</h1><p>Oldin: Qism 0.7 suratlari. Keyin: Qism 10 auditi (${locales.join(", ")}). Suratlar sahifa bo'yi bo'yicha qirqilgan — to'liq ko'rish uchun rasmni yangi oynada oching.</p></header>
<main>${rows}<h2 style="margin:8px 0 0">Yangi ekranlar (oldin yo'q edi)</h2>${extra}</main></body></html>`;
writeFileSync(path.join(SCREENS, "compare.html"), html);
console.log("✓", rel(path.join(SCREENS, "compare.html")), `(${locales.length} til)`);
