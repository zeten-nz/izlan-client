// Qism 10.3 — Lighthouse (mobil, standart throttling) production build'ga qarshi.
// Maqsad (docs/izlan-2.0/11-QISM-10): Performance ≥ 85, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95.
//
// Tayyorlash (client/ ichida):
//   NEXT_DIST_DIR=.next-v2check NEXT_PUBLIC_UI_V2=1 npx next build
//   NEXT_DIST_DIR=.next-v2check npx next start -p 3100      (API server 4000 da ishlab turishi kerak)
// Ishga tushirish:
//   BASE=http://localhost:3100 node e2e/release/lighthouse.mjs
// Lighthouse CLI: LIGHTHOUSE_CLI=<.../node_modules/lighthouse/cli/index.js> (masalan `npm i --prefix /tmp/lh lighthouse@13.7.0`).
// ONLY=student-home (vergul bilan) — faqat shu sahifalar; THROTTLING=devtools — Lantern simulyatsiyasi o'rniga haqiqiy sekinlashtirish.
// O'zgaruvchilar: BASE, CHROME (CHROME_PATH sifatida beriladi), SERVER_DIR (kirgan sahifalar uchun vaqtinchalik o'quvchi).
// Natija: docs/izlan-2.0/qism-10/lighthouse.md + lighthouse/<nom>.json
// ROLE=staff (U7.4) — ustoz/admin sahifalari, desktop profil, maqsad A11y ≥ 95 va BP 100; natija docs/ustoz-admin/lighthouse.md.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

const BASE = process.env.BASE ?? "http://localhost:3100";
const SERVER_DIR = path.resolve(process.env.SERVER_DIR ?? "../server");
const ROLE = process.env.ROLE ?? "student";
const OUT = path.resolve(ROLE === "staff" ? "../docs/ustoz-admin" : "../docs/izlan-2.0/qism-10");
const LH = "lighthouse 13.7.0";
const CLI = process.env.LIGHTHOUSE_CLI;
if (!CLI || !existsSync(CLI)) throw new Error("LIGHTHOUSE_CLI=<.../lighthouse/cli/index.js> bering");
const ONLY = process.env.ONLY?.split(",");
const THROTTLING = process.env.THROTTLING ?? "simulate";
const TARGET = ROLE === "staff" ? { performance: 0, accessibility: 95, "best-practices": 100, seo: 0 } : { performance: 85, accessibility: 95, "best-practices": 95, seo: 95 };
const require = createRequire(path.join(SERVER_DIR, "package.json"));
const { PrismaClient } = require("@prisma/client");
const { hashPassword } = require(path.join(SERVER_DIR, "dist/auth/crypto.util.js"));
const prisma = new PrismaClient();

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const root = path.join(os.homedir(), "AppData/Local/ms-playwright");
  const dir = existsSync(root) ? readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().pop() : null;
  const exe = dir && path.join(root, dir, "chrome-win64/chrome.exe");
  if (!exe || !existsSync(exe)) throw new Error("Chromium topilmadi: CHROME=<yo'l> bering.");
  return exe;
}

const GUEST = [
  ["guest-home", "/"],
  ["guest-learn", "/kurslar"],
  ["guest-test-pick", "/daraja-testi"],
  ["guest-about", "/haqida"],
  ["login", "/login"],
];
const STUDENT = [
  ["student-home", "/student"],
  ["student-directions", "/student/directions"],
  ["student-compete", "/student/compete"],
  ["student-balance", "/student/balance"],
];

const tag = `lh${Date.now().toString(36)}`;
const PASS = `Lh${randomBytes(9).toString("base64url")}9a`;
let userId = null;

function run(name, url, cookie) {
  const file = path.join(OUT, "lighthouse", `${name}${THROTTLING === "simulate" ? "" : `.${THROTTLING}`}.json`);
  const args = [
    CLI,
    BASE + url,
    "--output=json",
    `--output-path=${file}`,
    "--only-categories=performance,accessibility,best-practices,seo",
    "--chrome-flags=--headless=new --no-first-run",
    "--quiet",
    "--disable-full-page-screenshot",
    `--throttling-method=${THROTTLING}`,
  ];
  if (ROLE === "staff") args.push("--preset=desktop");
  // Preloader faqat sessiyadagi birinchi tashrifda; Lighthouse har safar toza profil — haqiqiy birinchi tashrif o'lchanadi
  // UI_THEME=max — Maksimalizm terisi (M8.2)
  const headers = { Cookie: ["izlan_locale=uz", process.env.UI_THEME && `izlan_ui=${process.env.UI_THEME}`, cookie].filter(Boolean).join("; ") };
  args.push(`--extra-headers=${JSON.stringify(headers)}`);
  // Shell'siz (Windows'da shell argumentlardagi JSON/bo'shliqlarni buzadi)
  execFileSync(process.execPath, args, { stdio: "inherit", env: { ...process.env, CHROME_PATH: findChrome() } });
  const r = JSON.parse(readFileSync(file, "utf8"));
  const score = Object.fromEntries(Object.entries(r.categories).map(([k, v]) => [k, Math.round((v.score ?? 0) * 100)]));
  const failing = Object.values(r.categories)
    .flatMap((c) => c.auditRefs.filter((a) => a.weight > 0).map((a) => r.audits[a.id]))
    .filter((a) => a && a.score !== null && a.score < 0.9)
    .map((a) => a.id);
  const m = (id) => r.audits[id]?.displayValue ?? "—";
  return { name, url, score, lcp: m("largest-contentful-paint"), tbt: m("total-blocking-time"), cls: m("cumulative-layout-shift"), failing: [...new Set(failing)] };
}

const STAFF_TEACHER = [
  ["teacher-home", "/teacher"],
  ["teacher-lessons", "/teacher/lessons"],
  ["teacher-questions", "/teacher/questions"],
];
const STAFF_ADMIN = [["admin-incomes", "/admin/incomes"]];
const staffIds = [];

async function staffLogin(role, suffix) {
  const username = `${tag}${suffix}`;
  const u = await prisma.user.create({
    data: { username, email: `${username}@test.invalid`, firstName: "Lighthouse", lastName: "Staff", birthYear: 1990, role, emailVerifiedAt: new Date(), passwordHash: await hashPassword(PASS) },
  });
  staffIds.push(u.id);
  const res = await fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ identifier: username, password: PASS }) });
  if (res.status !== 200) throw new Error(`login ${res.status}`);
  return (res.headers.get("set-cookie") ?? "").split(";")[0];
}

async function mainStaff() {
  mkdirSync(path.join(OUT, "lighthouse"), { recursive: true });
  const rows = [];
  const pick = (l) => (ONLY ? l.filter(([n]) => ONLY.includes(n)) : l);
  const teacher = await staffLogin("TEACHER", "t");
  for (const [n, u] of pick(STAFF_TEACHER)) rows.push(run(n, u, teacher));
  const admin = await staffLogin("ADMIN", "a");
  for (const [n, u] of pick(STAFF_ADMIN)) rows.push(run(n, u, admin));
  const cell = (k, v) => (v >= TARGET[k] ? `${v}` : `**${v}** ✗`);
  const md = [
    "# U7.4 — Lighthouse (ustoz/admin, desktop)",
    "",
    `Sana: ${new Date().toISOString().slice(0, 16).replace("T", " ")} · ${LH} · production build, lokal server, desktop profil (--preset=desktop)${process.env.UI_THEME ? ` · teri: ${process.env.UI_THEME}` : ""}.`,
    "Maqsad: Accessibility ≥ 95, Best Practices 100. Performance va SEO ma'lumot uchun (kirgan sahifalar, noindex).",
    "",
    "| Sahifa | Perf | A11y | BP | SEO | LCP | TBT | CLS | 0.9 dan past auditlar |",
    "|---|---|---|---|---|---|---|---|---|",
    ...rows.map((r) => `| ${r.name} | ${r.score.performance} | ${cell("accessibility", r.score.accessibility)} | ${cell("best-practices", r.score["best-practices"])} | ${r.score.seo} | ${r.lcp} | ${r.tbt} | ${r.cls} | ${r.failing.join(", ") || "—"} |`),
    "",
  ].join("\n");
  if (!ONLY) writeFileSync(path.join(OUT, process.env.UI_THEME ? `lighthouse-${process.env.UI_THEME}.md` : "lighthouse.md"), md);
  console.log(md);
}

async function main() {
  if (ROLE === "staff") return mainStaff();
  mkdirSync(path.join(OUT, "lighthouse"), { recursive: true });
  const rows = [];
  const pick = (l) => (ONLY ? l.filter(([n]) => ONLY.includes(n)) : l);
  for (const [n, u] of pick(GUEST)) rows.push(run(n, u));
  const user = await prisma.user.create({
    data: { username: tag, email: `${tag}@test.invalid`, firstName: "Lighthouse", lastName: "Test", birthYear: 2004, role: "STUDENT", emailVerifiedAt: new Date(), passwordHash: await hashPassword(PASS) },
  });
  userId = user.id;
  const res = await fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ identifier: tag, password: PASS }) });
  if (res.status !== 200) throw new Error(`login ${res.status}`);
  const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0];
  const api = (p, body) => fetch(`${BASE}/api${p}`, { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify(body) });
  const cat = await (await fetch(`${BASE}/api/learning/catalog`, { headers: { cookie } })).json();
  const dir = cat.find((d) => d.active);
  if (dir) {
    await api("/learning/directions", { directionIds: [dir.id] });
    await api(`/learning/directions/${dir.id}/start-from-zero`, {});
  }
  for (const [n, u] of pick(STUDENT)) rows.push(run(n, u, cookie));

  const cell = (k, v) => (v >= TARGET[k] ? `${v}` : `**${v}** ✗`);
  const md = [
    "# Qism 10.3 — Lighthouse (mobil)",
    "",
    `Sana: ${new Date().toISOString().slice(0, 16).replace("T", " ")} · ${LH} · production build (UI_V2=1), lokal server — tarmoq/CPU Lighthouse simulyatsiyasi (Moto G Power, sekin 4G).`,
    `Maqsad: Performance ≥ ${TARGET.performance}, Accessibility ≥ ${TARGET.accessibility}, Best Practices ≥ ${TARGET["best-practices"]}, SEO ≥ ${TARGET.seo}. Kirgan sahifalarda SEO ahamiyatsiz (noindex).`,
    "",
    "| Sahifa | Perf | A11y | BP | SEO | LCP | TBT | CLS | 0.9 dan past auditlar |",
    "|---|---|---|---|---|---|---|---|---|",
    ...rows.map((r) => `| ${r.name} | ${cell("performance", r.score.performance)} | ${cell("accessibility", r.score.accessibility)} | ${cell("best-practices", r.score["best-practices"])} | ${cell("seo", r.score.seo)} | ${r.lcp} | ${r.tbt} | ${r.cls} | ${r.failing.join(", ") || "—"} |`),
    "",
  ].join("\n");
  // To'liq ishga tushirishgina asosiy hisobotni yangilaydi
  if (!ONLY && THROTTLING === "simulate") writeFileSync(path.join(OUT, process.env.UI_THEME ? `lighthouse-${process.env.UI_THEME}.md` : "lighthouse.md"), md);
  console.log(md);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (userId) await prisma.user.delete({ where: { id: userId } }).catch(() => {});
    if (staffIds.length) await prisma.user.deleteMany({ where: { id: { in: staffIds } } }).catch(() => {});
    await prisma.$disconnect();
  });
