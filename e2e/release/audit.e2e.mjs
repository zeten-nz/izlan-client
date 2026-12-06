// Qism 10.1 + 10.4 — reliz auditi: 20 ta asosiy ekran × 4 kenglik × 2 til.
// Har ekran: surat (docs/izlan-2.0/screens/after/<til>/<nom>--<kenglik>.jpg), axe-core (WCAG 2.1 A/AA),
// 44×44 dan kichik bosiladigan elementlar, gorizontal toshish, konsol/sahifa xatolari.
// Natija: docs/izlan-2.0/qism-10/audit.json + audit.md (qisqa jadval).
//
// Ishga tushirish (client/ ichida, dev serverlar ishlab turganda; server dist/ build qilingan bo'lishi kerak):
//   node e2e/release/audit.e2e.mjs                 → hammasi
//   node e2e/release/audit.e2e.mjs --no-shots      → faqat tekshiruvlar (surat yo'q)
//   ONLY=student-home,login node e2e/release/audit.e2e.mjs
// O'zgaruvchilar: BASE (http://localhost:3000), SERVER_DIR (../server), CHROME, LOCALES (uz,ru), THEMES (std; std,max — Maksimalizm terisi), WIDTHS (320,402,768,1440),
// ROLE (student — mehmon + o'quvchi; staff — ustoz + admin sahifalari, docs/ustoz-admin, hisobot docs/ustoz-admin/audit/).
// Vaqtinchalik foydalanuvchilar bazada yaratiladi va oxirida o'chiriladi (email yuborilmaydi).
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:3000";
const SHOTS = !process.argv.includes("--no-shots");
const ONLY = process.env.ONLY?.split(",");
const LOCALES = (process.env.LOCALES ?? "uz,ru").split(",");
const THEMES = (process.env.THEMES ?? "std").split(","); // std | max (izlan_ui cookie → <html data-theme>)
const WIDTHS = (process.env.WIDTHS ?? "320,402,768,1440").split(",").map(Number);
const HEIGHT = { 320: 690, 402: 874, 768: 1024, 1440: 900 };
const SERVER_DIR = path.resolve(process.env.SERVER_DIR ?? "../server");
const ROLE = process.env.ROLE ?? "student";
const DOCS = path.resolve(ROLE === "staff" ? "../docs/ustoz-admin" : "../docs/izlan-2.0");
const SHOT_DIR = path.join(DOCS, "screens/after");
const REPORT_DIR = path.join(DOCS, ROLE === "staff" ? "audit" : "qism-10");
const require = createRequire(path.join(SERVER_DIR, "package.json"));
const { PrismaClient } = require("@prisma/client");
const { hashPassword } = require(path.join(SERVER_DIR, "dist/auth/crypto.util.js"));
const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const prisma = new PrismaClient();

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const root = path.join(os.homedir(), "AppData/Local/ms-playwright");
  const dir = existsSync(root) ? readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().pop() : null;
  const exe = dir && path.join(root, dir, "chrome-win64/chrome.exe");
  if (!exe || !existsSync(exe)) throw new Error("Chromium topilmadi: CHROME=<yo'l> bering yoki `npx playwright install chromium`.");
  return exe;
}

// [nom, yo'l] — mehmon (kirmagan) va o'quvchi (kirgan, yo'nalish tanlangan)
const GUEST = [
  ["guest-home", "/"],
  ["guest-learn", "/kurslar"],
  ["guest-board", "/reyting"],
  ["guest-test-pick", "/daraja-testi"],
  ["guest-test", "/daraja-testi?yonalish=english"],
  ["guest-about", "/haqida"],
  ["login", "/login"],
  ["register", "/register"],
  ["forgot", "/forgot-password"],
];
const STUDENT = [
  ["student-home", "/student"],
  ["student-directions", "/student/directions"],
  ["student-practice", "/student/practice"],
  ["student-compete", "/student/compete"],
  ["student-leaderboard", "/student/compete/reyting"],
  ["student-account", "/student/account"],
  ["student-balance", "/student/balance"],
  ["student-notebook", "/student/notebook"],
  ["student-progress", "/student/progress"],
  ["student-rewards", "/student/rewards"],
  ["grammar", "/grammar"],
];
// Ustoz/admin (docs/ustoz-admin). ":class", ":lesson" — audit boshida yaratilgan sinf va dars id'lari bilan almashtiriladi.
const TEACHER = [
  ["teacher-home", "/teacher"],
  ["teacher-lessons", "/teacher/lessons"],
  ["teacher-classes", "/teacher/classes"],
  ["teacher-class", "/teacher/classes/:class"],
  ["teacher-questions", "/teacher/questions"],
  ["teacher-library", "/teacher/library"],
  ["teacher-grammar", "/teacher/grammar"],
  ["staff-grammar", "/grammar"],
  ["teacher-editor", "/teacher/lessons/:lesson"],
  ["teacher-present", "/teacher/lessons/:lesson/present?source=draft"],
];
const ADMIN = [
  ["admin-home", "/admin"],
  ["admin-incomes", "/admin/incomes"],
  ["admin-incomes-report", "/admin/incomes?tab=report"],
  ["admin-teachers", "/admin/teachers"],
  ["admin-catalog", "/admin/catalog"],
  ["admin-cosmetics", "/admin/cosmetics"],
  ["admin-achievements", "/admin/achievements"],
  ["admin-grammar", "/admin/grammar"],
  ["admin-grammar-releases", "/admin/grammar/releases"],
  ["admin-grammar-new", "/admin/grammar/new"],
];

const tag = `aud${Date.now().toString(36)}`;
const PASS = `Au${randomBytes(9).toString("base64url")}9a`;
const userIds = [];

/** Vaqtinchalik foydalanuvchi + sessiya cookie'si. */
async function tempUser(role, suffix = "") {
  const username = `${tag}${suffix}`;
  const u = await prisma.user.create({
    data: { username, email: `${username}@test.invalid`, firstName: "Audit", lastName: "Test", birthYear: 1995, role, emailVerifiedAt: new Date(), passwordHash: await hashPassword(PASS) },
  });
  userIds.push(u.id);
  const res = await fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ identifier: username, password: PASS }) });
  if (res.status !== 200) throw new Error(`login ${res.status}`);
  const [name, value] = (res.headers.get("set-cookie") ?? "").split(";")[0].split("=");
  const api = (p, body) =>
    fetch(`${BASE}/api${p}`, {
      method: body ? "POST" : "GET",
      headers: { cookie: `${name}=${value}`, ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    }).then((r) => r.json());
  return { cookie: { name, value }, api };
}

/** Sahifa ichida: kichik bosiladigan elementlar va toshish. Matn ichidagi (inline) havolalar WCAG 2.5.8 istisnosi — sanalmaydi. */
function inspect() {
  const sel = "a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role=link], [role=checkbox], [role=radio], [role=switch]";
  const small = [];
  for (const el of document.querySelectorAll(sel)) {
    if (el.closest("nextjs-portal, [aria-hidden=true], [inert]")) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none" || cs.display === "inline" || el.disabled) continue;
    // Yashirin input ustidagi label bosiladi (checkbox/radio) — label o'lchami hisoblanadi
    let box = el.getBoundingClientRect();
    if ((el.type === "checkbox" || el.type === "radio") && el.closest("label")) box = el.closest("label").getBoundingClientRect();
    if (box.width === 0 || box.height === 0) continue;
    // `.tap` (globals.css): ::after bosish maydonini ≥ 44×44 ga kengaytiradi
    const tap = el.classList.contains("tap");
    const w = tap ? Math.max(box.width, 44) : box.width;
    const h = tap ? Math.max(box.height, 44) : box.height;
    if (w < 44 || h < 44) {
      const name = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("placeholder") || el.tagName).trim().replace(/\s+/g, " ").slice(0, 40);
      small.push({ tag: el.tagName.toLowerCase(), name, w: Math.round(box.width), h: Math.round(box.height), under24: box.width < 24 || box.height < 24 });
    }
  }
  const de = document.documentElement;
  return { small, overflowX: de.scrollWidth - window.innerWidth, lang: de.lang, title: document.title };
}

async function audit(browser, cookie, list, locale, width, out, theme = "std") {
  const pages = ONLY ? list.filter(([n]) => ONLY.includes(n)) : list;
  if (!pages.length) return;
  const mobile = width < 768;
  const ctx = await browser.newContext({
    viewport: { width, height: HEIGHT[width] ?? 900 },
    deviceScaleFactor: mobile ? 2 : 1,
    isMobile: mobile,
    hasTouch: mobile,
    locale: locale === "ru" ? "ru-RU" : "uz-UZ",
  });
  const cookies = [
    { name: "izlan_locale", value: locale, url: BASE },
    { name: "izlan_ui", value: theme, url: BASE },
  ];
  if (cookie) cookies.push({ ...cookie, url: BASE });
  await ctx.addCookies(cookies);
  await ctx.addInitScript(() => {
    try {
      sessionStorage.setItem("izlan:preloaded", "1");
    } catch {}
  });
  const page = await ctx.newPage();
  let errors = [];
  const first = (t) => t.split("\n")[0].slice(0, 240);
  page.on("pageerror", (e) => errors.push(`pageerror: ${first(e.message)}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${first(m.text())}`));
  for (const [name, url] of pages) {
    errors = [];
    const resp = await page.goto(BASE + url, { waitUntil: "networkidle" }).catch(() => null);
    await page.waitForTimeout(600);
    // TEXT_DUMP=<papka> — ko'rinadigan matn + aria-label/title/placeholder (tarjima qoldiqlarini qidirish uchun, U6)
    if (process.env.TEXT_DUMP) {
      const text = await page.evaluate(() => {
        const attrs = [...document.querySelectorAll("[aria-label],[title],[placeholder]")].flatMap((el) => ["aria-label", "title", "placeholder"].map((a) => el.getAttribute(a)).filter(Boolean));
        return `${document.title}\n${document.body.innerText}\n--- attrs ---\n${[...new Set(attrs)].join("\n")}`;
      });
      mkdirSync(process.env.TEXT_DUMP, { recursive: true });
      writeFileSync(path.join(process.env.TEXT_DUMP, `${locale}-${name}.txt`), text);
    }
    const info = await page.evaluate(inspect);
    await page.addScriptTag({ content: AXE });
    const axe = await page.evaluate(async () => {
      const r = await window.axe.run({ exclude: [["nextjs-portal"]] }, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }, resultTypes: ["violations"] });
      return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, targets: v.nodes.slice(0, 3).map((n) => n.target.join(" ")) }));
    });
    if (SHOTS) {
      const dir = path.join(theme === "std" ? SHOT_DIR : `${SHOT_DIR}-${theme}`, locale);
      mkdirSync(dir, { recursive: true });
      await page.screenshot({ path: path.join(dir, `${name}--${width}.jpg`), type: "jpeg", quality: 72, fullPage: true });
    }
    const row = { name: theme === "std" ? name : `${theme}:${name}`, theme, url, locale, width, status: resp?.status() ?? 0, finalUrl: page.url().replace(BASE, ""), ...info, axe, errors: [...new Set(errors)] };
    out.push(row);
    if (process.env.SMALL_DEBUG && info.small.length) console.log(JSON.stringify(info.small));
    const flag = [axe.length && `axe:${axe.length}`, info.small.length && `<44:${info.small.length}`, info.overflowX > 1 && `toshish:${info.overflowX}px`, row.errors.length && `xato:${row.errors.length}`].filter(Boolean).join(" ");
    console.log(`${flag ? "!" : "✓"} ${theme} ${locale} ${String(width).padStart(4)} ${name} ${flag}`);
  }
  await ctx.close();
}

function summarize(rows) {
  const lines = ["# Qism 10 — reliz auditi", "", `Sana: ${new Date().toISOString().slice(0, 16).replace("T", " ")} · ${rows.length} o'lchov (${LOCALES.join("/")} × ${WIDTHS.join("/")}px)`, ""];
  const byRule = new Map();
  for (const r of rows) for (const v of r.axe) {
    const k = `${v.id} (${v.impact})`;
    const e = byRule.get(k) ?? { help: v.help, pages: new Set(), nodes: 0 };
    e.pages.add(r.name);
    e.nodes += v.nodes;
    byRule.set(k, e);
  }
  lines.push("## axe-core (WCAG 2.1 A/AA)", "");
  if (!byRule.size) lines.push("Buzilish yo'q ✅", "");
  else {
    lines.push("| Qoida | Tavsif | Sahifalar | Tugunlar (jami) |", "|---|---|---|---|");
    for (const [k, e] of byRule) lines.push(`| ${k} | ${e.help} | ${[...e.pages].join(", ")} | ${e.nodes} |`);
    lines.push("");
  }
  lines.push("## Toshish, kichik tugmalar, xatolar (sahifa bo'yicha eng yomoni)", "", "| Sahifa | Gorizontal toshish | < 44px | < 24px | Konsol xatolari |", "|---|---|---|---|---|");
  const names = [...new Set(rows.map((r) => r.name))];
  for (const n of names) {
    const rs = rows.filter((r) => r.name === n);
    const over = rs.filter((r) => r.overflowX > 1).map((r) => `${r.locale} ${r.width}px: ${r.overflowX}px`);
    const small = Math.max(...rs.map((r) => r.small.length));
    const tiny = Math.max(...rs.map((r) => r.small.filter((s) => s.under24).length));
    const errs = [...new Set(rs.flatMap((r) => r.errors))];
    lines.push(`| ${n} | ${over.join("; ") || "—"} | ${small} | ${tiny} | ${errs.length ? errs.slice(0, 2).join("<br>") : "—"} |`);
  }
  lines.push("", "To'liq ro'yxat (har element o'lchami, axe nishonlari): `audit.json`.");
  return lines.join("\n") + "\n";
}

async function main() {
  mkdirSync(REPORT_DIR, { recursive: true });
  if (ROLE === "staff") return mainStaff();
  const { cookie: { name, value }, api } = await tempUser("STUDENT");
  const dir = (await api("/learning/catalog")).find((d) => d.active);
  if (dir) {
    await api("/learning/directions", { directionIds: [dir.id] });
    await api(`/learning/directions/${dir.id}/start-from-zero`, {});
  }
  const rows = [];
  const browser = await chromium.launch({ executablePath: findChrome() });
  try {
    for (const theme of THEMES)
      for (const locale of LOCALES)
        for (const w of WIDTHS) {
          await audit(browser, null, GUEST, locale, w, rows, theme);
          await audit(browser, { name, value }, STUDENT, locale, w, rows, theme);
        }
  } finally {
    await browser.close();
  }
  const base = THEMES.join(",") === "std" ? "audit" : `audit-${THEMES.join("-")}`;
  writeFileSync(path.join(REPORT_DIR, `${base}.json`), JSON.stringify(rows, null, 1));
  writeFileSync(path.join(REPORT_DIR, `${base}.md`), summarize(rows));
  console.log(`\n${rows.length} o'lchov → ${path.relative(process.cwd(), REPORT_DIR)}/${base}.md`);
}

async function mainStaff() {
  const teacher = await tempUser("TEACHER", "t");
  const admin = await tempUser("ADMIN", "a");
  const cls = await teacher.api("/staff/classes", { name: "Audit 7-B", room: "101" });
  const topic = await prisma.topic.findFirst({ where: { level: { direction: { slug: "english" } } }, orderBy: [{ level: { ord: "asc" } }, { ord: "asc" }] });
  const lesson = topic ? await teacher.api("/staff/lessons", { topicId: topic.id, title: "Audit darsi" }) : {};
  const teacherPages = TEACHER.map(([n, u]) => [n, u.replace(":class", cls.id ?? cls.classroom?.id ?? "x").replace(":lesson", lesson.id ?? "x")]);
  const rows = [];
  const browser = await chromium.launch({ executablePath: findChrome() });
  try {
    for (const theme of THEMES)
      for (const locale of LOCALES)
        for (const w of WIDTHS) {
          await audit(browser, teacher.cookie, teacherPages, locale, w, rows, theme);
          await audit(browser, admin.cookie, ADMIN, locale, w, rows, theme);
        }
  } finally {
    await browser.close();
    if (lesson.id) await prisma.lesson.delete({ where: { id: lesson.id } }).catch((e) => console.error("darsni o'chirib bo'lmadi:", e.message));
  }
  const base = `audit-${THEMES.join("-")}`;
  writeFileSync(path.join(REPORT_DIR, `${base}.json`), JSON.stringify(rows, null, 1));
  writeFileSync(path.join(REPORT_DIR, `${base}.md`), summarize(rows).replace("# Qism 10 — reliz auditi", "# Ustoz/admin auditi"));
  console.log(`\n${rows.length} o'lchov → ${path.relative(process.cwd(), REPORT_DIR)}/${base}.md`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    for (const id of userIds) await prisma.user.delete({ where: { id } }).catch((e) => console.error("foydalanuvchini o'chirib bo'lmadi:", e.message));
    await prisma.$disconnect();
  });
