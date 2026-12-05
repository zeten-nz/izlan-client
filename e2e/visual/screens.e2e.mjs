// Izlan 2.0 vizual suratlari: asosiy sahifalar × (mobil 402×874, desktop 1440×900).
// Qism 0.7 — "oldin" suratlari; Qism 10.1 — "keyin" va taqqoslash shu skript bilan.
//
// Ishga tushirish (client/ ichida, dev serverlar ishlab turganda):
//   node e2e/visual/screens.e2e.mjs before        → docs/izlan-2.0/screens/before/
//   node e2e/visual/screens.e2e.mjs after         → docs/izlan-2.0/screens/after/
// O'zgaruvchilar: BASE (standart http://localhost:3000), SERVER_DIR (standart ../server; dist/ build qilingan bo'lishi kerak),
// CHROME (Chromium yo'li; standart — Playwright keshidagi eng yangi chromium-*).
// Vaqtinchalik o'quvchi bazada yaratiladi va oxirida o'chiriladi (email yuborilmaydi).
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";

const SET = process.argv[2] ?? "before";
// 3-argument: faqat shu nomli suratlar (vergul bilan), masalan `dev-ui`
const ONLY = process.argv[3]?.split(",");
const BASE = process.env.BASE ?? "http://localhost:3000";
const SERVER_DIR = path.resolve(process.env.SERVER_DIR ?? "../server");
const OUT = path.resolve("../docs/izlan-2.0/screens", SET);
const require = createRequire(path.join(SERVER_DIR, "package.json"));
const { PrismaClient } = require("@prisma/client");
const { hashPassword } = require(path.join(SERVER_DIR, "dist/auth/crypto.util.js"));
const prisma = new PrismaClient();

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const root = path.join(os.homedir(), "AppData/Local/ms-playwright");
  const dir = existsSync(root) ? readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().pop() : null;
  const exe = dir && path.join(root, dir, "chrome-win64/chrome.exe");
  if (!exe || !existsSync(exe)) throw new Error("Chromium topilmadi: CHROME=<yo'l> bering yoki `npx playwright install chromium`.");
  return exe;
}

const PUBLIC = [
  ["landing", "/"],
  ["login", "/login"],
  ["register", "/register"],
  ["grammar", "/grammar"],
  // Izlan 2.0 komponentlar namunasi (faqat dev) — to'liq sahifa
  ["dev-ui", "/dev/ui", true],
  // Qism 7 — mehmon rejimi (UI_V2): landing o'rniga ilova
  ["guest-home", "/", true],
  ["guest-learn", "/kurslar", true],
  ["guest-board", "/reyting"],
  ["guest-test-pick", "/daraja-testi"],
  ["guest-test", "/daraja-testi?yonalish=english"],
  ["guest-about", "/haqida", true],
  ["guest-more", "/kurslar", false, "Yana"],
  ["guest-gate", "/kurslar", false, "Mashq"],
  ["auth-login", "/login"],
  ["auth-register", "/register", true],
];
const STUDENT = [
  ["student-home", "/student"],
  ["student-directions", "/student/directions"],
  ["student-progress", "/student/progress"],
  ["student-rewards", "/student/rewards"],
  ["student-account", "/student/account", true],
  ["student-account-edit", "/student/account", false, "Profilni tahrirlash"],
  ["student-balance", "/student/balance", true],
  ["student-notebook", "/student/notebook"],
  ["student-classes", "/student/classes"],
  ["student-grammar", "/grammar"],
  ["student-practice", "/student/practice"],
  ["student-compete", "/student/compete"],
  // 4-element: suratdan oldin bosiladigan tugma (aria-label/matn) — masalan mobil "Yana" varag'i
  ["student-more", "/student/practice", false, "Yana"],
];
// Yo'nalish tanlangandan keyingi holat (Qism 3: Asosiy "davom etish" kartasi). Foydalanuvchi birinchi faol
// yo'nalishga "noldan boshlash" bilan yoziladi, keyin shu ro'yxat suratga olinadi.
const STUDENT_ACTIVE = [
  ["student-home-active", "/student"],
  ["student-directions-active", "/student/directions", true],
  ["student-leaderboard", "/student/compete/reyting", true],
];
const VIEWPORTS = [
  ["mobile", { width: 402, height: 874 }, true],
  ["desktop", { width: 1440, height: 900 }, false],
];

const tag = `vis${Date.now().toString(36)}`;
const PASS = `Vs${randomBytes(9).toString("base64url")}9a`;
let userId = null;
const extraIds = [];

/** Reyting suratlari uchun: shu haftaga XP yozilgan vaqtincha o'quvchilar (+ asosiy foydalanuvchi). Oxirida o'chiriladi. */
async function seedLeaderboard(mainId) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const people = [
    ["Madina", "Yusupova", 1240],
    ["Jasur", "Toshmatov", 980],
    ["Dilnoza", "Rahimova", 860],
    ["Sardor", "Aliyev", 610],
    ["Nodira", "Qodirova", 455],
  ];
  const grant = async (uid, xp, i) => {
    await prisma.wallet.upsert({ where: { userId: uid }, create: { userId: uid, totalXpEarned: xp, xpBalance: xp }, update: { totalXpEarned: xp, xpBalance: xp } });
    await prisma.xpLedger.create({
      data: { userId: uid, eventType: "LESSON_COMPLETE", sourceId: `vis${i}`, baseXp: xp, multiplierBp: 10000, grantedXp: xp, dedupeKey: `${tag}:lb:${i}`, policyVersion: "vis", dayKey: day, balanceAfter: xp, totalAfter: xp },
    });
  };
  for (const [i, [first, last, xp]] of people.entries()) {
    const u = await prisma.user.create({
      data: { username: `${tag}r${i}`, email: `${tag}r${i}@test.invalid`, firstName: first, lastName: last, birthYear: 2009, role: "STUDENT", emailVerifiedAt: new Date(), passwordHash: "x" },
    });
    extraIds.push(u.id);
    await grant(u.id, xp, i);
  }
  await grant(mainId, 720, 99);
}

async function shoot(browser, cookie, all) {
  const pages = ONLY ? all.filter(([n]) => ONLY.includes(n)) : all;
  if (!pages.length) return;
  for (const [vp, size, mobile] of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, locale: "uz-UZ" });
    if (cookie) await ctx.addCookies([{ ...cookie, url: BASE }]);
    // Preloader (src/components/loader/Preloader.tsx) faqat sessiyadagi birinchi tashrifda — suratni yopmasin
    await ctx.addInitScript(() => {
      try {
        sessionStorage.setItem("izlan:preloaded", "1");
      } catch {}
    });
    const page = await ctx.newPage();
    // Sahifadagi xatolar (Next dev "Issue" belgisi ortidagi sabab) — konsolga
    const first = (t) => t.split("\n")[0].slice(0, 300);
    page.on("pageerror", (e) => console.log(`  ! pageerror [${vp}] ${page.url()}: ${first(e.message)}`));
    page.on("console", (m) => m.type() === "error" && console.log(`  ! console [${vp}] ${page.url()}: ${first(m.text())}`));
    for (const [name, url, full, click] of pages) {
      await page.goto(BASE + url, { waitUntil: "networkidle" }).catch(() => {});
      await page.waitForTimeout(800);
      if (click) {
        const btn = page.getByRole("button", { name: click, exact: true });
        if (!(await btn.isVisible().catch(() => false))) continue; // masalan desktop'da "Yana" yo'q
        await btn.click();
        await page.waitForTimeout(600);
      }
      const file = path.join(OUT, `${name}--${vp}.png`);
      await page.screenshot({ path: file, fullPage: !!full });
      console.log("✓", path.relative(process.cwd(), file));
    }
    await ctx.close();
  }
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const u = await prisma.user.create({
    data: { username: tag, email: `${tag}@test.invalid`, firstName: "Zahriddin", lastName: "Test", birthYear: 2004, role: "STUDENT", emailVerifiedAt: new Date(), passwordHash: await hashPassword(PASS) },
  });
  userId = u.id;
  const res = await fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ identifier: tag, password: PASS }) });
  if (res.status !== 200) throw new Error(`login ${res.status}`);
  const set = res.headers.get("set-cookie") ?? "";
  const [name, value] = set.split(";")[0].split("=");
  const browser = await chromium.launch({ executablePath: findChrome() });
  try {
    await shoot(browser, null, PUBLIC);
    await shoot(browser, { name, value }, STUDENT);
    if (!ONLY || [...STUDENT_ACTIVE.map(([n]) => n), "student-test", "student-test-result", "student-leaderboard-full", "student-home-top", "student-topup"].some((n) => ONLY.includes(n))) {
      const api = (p, body) =>
        fetch(`${BASE}/api${p}`, {
          method: body ? "POST" : "GET",
          headers: { cookie: `${name}=${value}`, ...(body ? { "content-type": "application/json" } : {}) },
          body: body ? JSON.stringify(body) : undefined,
        }).then((r) => r.json());
      const dir = (await api("/learning/catalog")).find((d) => d.active);
      if (dir) {
        await api("/learning/directions", { directionIds: [dir.id] });
        await api(`/learning/directions/${dir.id}/start-from-zero`, {});
        // Daraja testi (UNKNOWN) — savol ekrani
        const pl = dir.placementReady ? await api(`/learning/directions/${dir.id}/placement`, { mode: "UNKNOWN" }) : null;
        const extra = pl?.id ? [["student-test", `/student/test/${pl.id}`]] : [];
        await shoot(browser, { name, value }, [...STUDENT_ACTIVE, ...extra]);
        // To'lov kutilayotgan holat (P2P): so'rov ochiladi — foydalanuvchi bilan birga o'chadi
        if (!ONLY || ONLY.includes("student-topup")) {
          const t = await api("/wallet/topups", { amount: 50000 });
          if (t?.id) await shoot(browser, { name, value }, [["student-topup", "/student/balance", true]]);
          else console.log("topup o'tkazib yuborildi:", t?.code ?? t?.message);
        }
        if (!ONLY || ["student-leaderboard-full", "student-home-top"].some((n) => ONLY.includes(n))) {
          await seedLeaderboard(userId);
          // server reytingni 60s keshlaydi — "umumiy" kesimi bilan yangi kalit
          await shoot(browser, { name, value }, [
            ["student-leaderboard-full", "/student/compete/reyting?davr=umumiy", true],
            ["student-home-top", "/student", true],
          ]);
        }
        // Testni API orqali oxirigacha yechib (doim 1-variant), natija ekranini suratga olamiz
        if (pl?.id && (!ONLY || ONLY.includes("student-test-result"))) {
          let v = await api(`/learning/placements/${pl.id}`);
          for (let i = 0; i < 120 && v?.status === "IN_PROGRESS"; i++) v = await api(`/learning/placements/${pl.id}/answer`, { questionId: v.question.id, choice: 0 });
          if (v?.status === "DONE") await shoot(browser, { name, value }, [["student-test-result", `/student/test/${pl.id}`, true]]);
        }
      }
    }
  } finally {
    await browser.close();
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (extraIds.length) await prisma.user.deleteMany({ where: { id: { in: extraIds } } }).catch((e) => console.error(e.message));
    if (userId) await prisma.user.delete({ where: { id: userId } }).catch((e) => console.error("foydalanuvchini o'chirib bo'lmadi:", e.message));
    await prisma.$disconnect();
  });
