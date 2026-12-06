// Qism 10.2 — reliz oldidan E2E oqimlar (brauzerda, haqiqiy dev serverlarga qarshi):
//   A. Til almashtirish (mehmon, desktop): O‘zbekcha → Русский → O‘zbekcha; <html lang>, cookie, menyu matni.
//   B. To'lov: balans → summa → karta qadamlari → soxta bank xabari (/internal/incomes, to'lov kuzatuvchisi kabi)
//      → "+N so'm" ekrani → balans → kursni sotib olish (Premium) → kurs faol.
//   C. Reyting: XP yozilgan o'quvchi umumiy reytingda o'zini ko'radi.
//   D. O'rganish: yo'nalish tanlangan o'quvchi Asosiy → birinchi mavzu sahifasi ochiladi.
// (Mehmon → test → ro'yxat → natija oqimi: e2e/smoke/guest-flow.e2e.mjs.)
//
// Ishga tushirish (client/ ichida, dev serverlar ishlab turganda; server dist/ build qilingan bo'lishi kerak):
//   node e2e/release/flows.e2e.mjs
// O'zgaruvchilar: BASE (http://localhost:3000), API (server to'g'ridan, /api prefiksisiz: http://127.0.0.1:4000), SERVER_DIR (../server), CHROME.
// To'lov qismi uchun server/.env da BOT_INTERNAL_TOKEN bo'lishi kerak (qiymati chiqarilmaydi).
// Vaqtinchalik o'quvchi, kirim va XP yozuvlari oxirida o'chiriladi.
import { randomBytes } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:3000";
const API = process.env.API ?? "http://127.0.0.1:4000";
const SERVER_DIR = path.resolve(process.env.SERVER_DIR ?? "../server");
const require = createRequire(path.join(SERVER_DIR, "package.json"));
const { PrismaClient } = require("@prisma/client");
const { hashPassword } = require(path.join(SERVER_DIR, "dist/auth/crypto.util.js"));
const prisma = new PrismaClient();

function botToken() {
  if (process.env.BOT_INTERNAL_TOKEN) return process.env.BOT_INTERNAL_TOKEN;
  const env = path.join(SERVER_DIR, ".env");
  if (!existsSync(env)) return "";
  const m = readFileSync(env, "utf8").match(/^BOT_INTERNAL_TOKEN=["']?([^"'\r\n]+)/m);
  return m?.[1] ?? "";
}

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const root = path.join(os.homedir(), "AppData/Local/ms-playwright");
  const dir = existsSync(root) ? readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().pop() : null;
  const exe = dir && path.join(root, dir, "chrome-win64/chrome.exe");
  if (!exe || !existsSync(exe)) throw new Error("Chromium topilmadi: CHROME=<yo'l> bering yoki `npx playwright install chromium`.");
  return exe;
}

let pass = 0;
let fail = 0;
function check(ok, name, detail = "") {
  if (ok) pass++;
  else fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `  — ${detail}`}`);
}

const tag = `flw${Date.now().toString(36)}`;
const PASS = `Fl${randomBytes(9).toString("base64url")}9a`;
let userId = null;
const incomeIds = [];

async function localeSwitch(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "uz-UZ" });
  // Maksimalizm M8.3: UI_THEME=max — shu oqim Maksimalizm terisida (izlan_ui cookie → <html data-theme>)
  if (process.env.UI_THEME) await ctx.addCookies([{ name: "izlan_ui", value: process.env.UI_THEME, url: BASE }]);
  const page = await ctx.newPage();
  try {
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    check((await page.getAttribute("html", "lang")) === "uz", "A: boshlang'ich til uz");
    await page.getByRole("radio", { name: "Русский" }).click();
    await page.waitForFunction(() => document.documentElement.lang === "ru", null, { timeout: 15000 });
    check(true, "A: <html lang=ru>");
    check(await page.getByRole("link", { name: "Рейтинг" }).first().isVisible(), "A: menyu ruscha (Рейтинг)");
    const cookie = (await ctx.cookies()).find((c) => c.name === "izlan_locale");
    check(cookie?.value === "ru", "A: izlan_locale cookie = ru", cookie?.value);
    await page.reload({ waitUntil: "networkidle" });
    check((await page.getAttribute("html", "lang")) === "ru", "A: yangilashdan keyin ham ru");
    await page.getByRole("radio", { name: "O‘zbekcha" }).click();
    await page.waitForFunction(() => document.documentElement.lang === "uz", null, { timeout: 15000 });
    check(await page.getByRole("link", { name: "Musobaqa" }).first().isVisible(), "A: o'zbekchaga qaytdi");
  } finally {
    await ctx.close();
  }
}

async function main() {
  const browser = await chromium.launch({ executablePath: findChrome() });
  const errors = [];
  try {
    await localeSwitch(browser);

    // O'quvchi (OTP'siz: bazada yaratib, login API orqali)
    const u = await prisma.user.create({
      data: { username: tag, email: `${tag}@test.invalid`, firstName: "Oqim", lastName: "Sinov", birthYear: 2006, role: "STUDENT", emailVerifiedAt: new Date(), passwordHash: await hashPassword(PASS) },
    });
    userId = u.id;
    const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, isMobile: true, hasTouch: true, locale: "uz-UZ" });
    // Maksimalizm M8.3: UI_THEME=max — shu oqim Maksimalizm terisida (izlan_ui cookie → <html data-theme>)
    if (process.env.UI_THEME) await ctx.addCookies([{ name: "izlan_ui", value: process.env.UI_THEME, url: BASE }]);
    await ctx.addCookies([{ name: "izlan_locale", value: "uz", url: BASE }]);
    await ctx.addInitScript(() => {
      try {
        sessionStorage.setItem("izlan:preloaded", "1");
      } catch {}
    });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(`${new URL(page.url()).pathname}: ${e.message.split("\n")[0]}`));
    // Hydration farqi: React konsolga qaysi matn farq qilganini yozadi — tashxis uchun chiqaramiz
    page.on("console", (m) => {
      if (m.type() === "error" && /hydrat/i.test(m.text())) console.log("  [hydration]", new URL(page.url()).pathname, m.text().slice(0, 1200));
    });
    const login = await page.request.post(`${BASE}/api/auth/login`, { data: { identifier: tag, password: PASS } });
    check(login.status() === 200, "login", String(login.status()));
    const api = async (p, body) => {
      const r = body ? await page.request.post(`${BASE}/api${p}`, { data: body }) : await page.request.get(`${BASE}/api${p}`);
      return r.json();
    };

    // D. O'rganish — yo'nalish tanlash va birinchi mavzu
    const dir = (await api("/learning/catalog")).find((d) => d.active);
    check(!!dir, "D: faol yo'nalish bor");
    await api("/learning/directions", { directionIds: [dir.id] });
    await api(`/learning/directions/${dir.id}/start-from-zero`, {});
    await page.goto(`${BASE}/student`, { waitUntil: "networkidle" });
    check(await page.getByRole("heading", { level: 1 }).first().isVisible(), "D: Asosiy ochildi");
    const ov = await api("/learning/overview");
    const topic = ov.directions?.[0]?.levels?.flatMap((l) => l.topics).find((t) => t.state === "current" || t.state === "open");
    check(!!topic, "D: ochiq mavzu bor");
    if (topic) {
      const r = await page.goto(`${BASE}/student/topic/${topic.id}`, { waitUntil: "networkidle" });
      check(r?.status() === 200 && (await page.getByText(topic.title).first().isVisible()), "D: mavzu sahifasi ochildi", `${r?.status()}`);
    }

    // B. To'lov oqimi
    const token = botToken();
    const courses = await api("/courses");
    const paid = (Array.isArray(courses) ? courses : courses.courses ?? []).find((c) => (c.monthlyPriceUzs ?? 0) > 0);
    if (token.length < 32) check(false, "B: BOT_INTERNAL_TOKEN topilmadi — to'lov oqimi o'tkazib yuborildi");
    else {
      const preset = [10_000, 30_000, 50_000, 100_000].find((p) => !paid || p >= paid.monthlyPriceUzs) ?? 100_000;
      await page.goto(`${BASE}/student/balance`, { waitUntil: "networkidle" });
      const presetRe = new RegExp(`^${String(preset).replace(/\B(?=(\d{3})+(?!\d))/g, "\\s")}`);
      const radio = page.getByRole("radio", { name: presetRe });
      if (!(await radio.isVisible().catch(() => false))) await page.getByRole("button", { name: "Balansni to‘ldirish" }).first().click();
      await radio.click();
      await page.getByRole("button", { name: /davom etish/ }).click();
      await page.getByRole("heading", { name: "Kartaga o‘tkazing" }).waitFor({ timeout: 15000 });
      check(true, "B: karta qadamlari ko'rsatildi");
      const pending = (await api("/wallet")).topup?.pending;
      check(!!pending?.amount && pending.amount >= preset && pending.amount < preset + 100, "B: noyob summa ajratildi", JSON.stringify(pending)?.slice(0, 120));
      const res = await fetch(`${API}/api/internal/incomes`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-bot-token": token },
        body: JSON.stringify({ source: "e2e", externalId: `e2e:${tag}`, amount: pending.amount, receivedAt: new Date().toISOString(), rawText: "E2E soxta bank xabari" }),
      });
      const inc = await res.json();
      if (inc?.id) incomeIds.push(inc.id);
      const incRow = await prisma.bankIncome.findFirst({ where: { externalId: `e2e:${tag}` } });
      if (incRow && !incomeIds.includes(incRow.id)) incomeIds.push(incRow.id);
      check(res.status === 200 && incRow?.status === "MATCHED", "B: soxta bank xabari mos keldi (MATCHED)", `${res.status} ${incRow?.status}`);
      const check1 = page.getByRole("button", { name: "Tekshirish" });
      if (await check1.isVisible().catch(() => false)) await check1.click();
      const plus = page.getByRole("heading", { name: new RegExp(`^\\+${String(preset).replace(/\B(?=(\d{3})+(?!\d))/g, "\\s")}`) });
      await plus.waitFor({ timeout: 20000 }).catch(() => {});
      check(await plus.isVisible(), "B: \"+N so'm\" ekrani");
      const w = await api("/wallet");
      check(w.balanceUzs === preset, "B: balansga asosiy summa tushdi", String(w.balanceUzs));
      if (paid) {
        await page.goto(`${BASE}/student/balance`, { waitUntil: "networkidle" });
        const card = page.locator("li, article").filter({ hasText: paid.title }).first();
        await card.getByRole("button", { name: /Ochish|Uzaytirish/ }).click();
        await page.getByRole("button", { name: "Tasdiqlash" }).click();
        await page.getByText(/gacha ochildi/).first().waitFor({ timeout: 15000 }).catch(() => {});
        check(await page.getByText(/gacha ochildi/).first().isVisible(), "B: kurs sotib olindi (xabar)");
        const after = await api("/courses");
        const c2 = (Array.isArray(after) ? after : after.courses ?? []).find((c) => c.directionId === paid.directionId);
        check(!!c2?.active, "B: kurs faol");
        check((await api("/wallet")).balanceUzs === preset - paid.monthlyPriceUzs, "B: balansdan narx yechildi");
      } else check(true, "B: pullik kurs yo'q — xarid qismi o'tkazib yuborildi");
    }

    // C. Reyting — XP yozib, umumiy reytingda o'zini ko'rish
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    await prisma.wallet.upsert({ where: { userId }, create: { userId, totalXpEarned: 999_999, xpBalance: 0 }, update: { totalXpEarned: 999_999 } });
    await prisma.xpLedger.create({
      data: { userId, eventType: "LESSON_COMPLETE", sourceId: "e2e", baseXp: 50, multiplierBp: 10000, grantedXp: 50, dedupeKey: `${tag}:lb`, policyVersion: "e2e", dayKey: day, balanceAfter: 50, totalAfter: 999_999 },
    });
    // Server reytingni 60 s keshlaydi — ketma-ket ishga tushirilganda yangi yozuv kechroq ko'rinadi
    let seen = false;
    for (let i = 0; i < 8 && !seen; i++) {
      if (i) await page.waitForTimeout(10_000);
      await page.goto(`${BASE}/student/compete/reyting?davr=umumiy`, { waitUntil: "networkidle" });
      seen = await page.getByText("Oqim S", { exact: false }).first().isVisible();
    }
    check(seen, "C: o'quvchi umumiy reytingda ko'rinadi");

    check(errors.length === 0, "sahifa xatolari yo'q", errors.join(" | ").slice(0, 300));
    await ctx.close();
  } finally {
    await browser.close();
  }
}

main()
  .catch((e) => {
    fail++;
    console.error(e);
  })
  .finally(async () => {
    if (incomeIds.length) await prisma.bankIncome.deleteMany({ where: { id: { in: incomeIds } } }).catch((e) => console.error("kirim:", e.message));
    if (userId) await prisma.user.delete({ where: { id: userId } }).catch((e) => console.error("foydalanuvchi:", e.message));
    await prisma.$disconnect();
    console.log(`\n${pass} PASS, ${fail} FAIL`);
    process.exit(fail ? 1 : 0);
  });
