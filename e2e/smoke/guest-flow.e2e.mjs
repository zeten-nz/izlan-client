// Qism 7 mehmon rejimi e2e (UI_V2=1 bilan ishlayotgan dev serverlarda, client/ ichidan):
//   node e2e/smoke/guest-flow.e2e.mjs
// Tekshiradi:
//  1. Kirmagan "/" — mehmon Asosiy (landing emas), "Kirish" tugmasi bor; "/student" → /login.
//  2. Asosiydagi tugma 1 bosishda testni boshlaydi; test oxirigacha (har doim A) → natija, localStorage'da token.
//  3. Kirgach (yangi o'quvchi) qobiq natijani biriktiradi: bazada PlacementAttempt + daraja yozilgan, localStorage tozalangan.
//  4. Kirgan foydalanuvchi "/" va "/kurslar" ga kirsa — /student ichidagi juftiga yo'naltiriladi.
//  5. Mehmon "Mashq" ni bossa — "Davom etish uchun kiring" varag'i (sahifadan chiqmaydi).
// Vaqtinchalik o'quvchi oxirida o'chiriladi.
import { randomBytes } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:3000";
const SERVER_DIR = path.resolve(process.env.SERVER_DIR ?? "../server");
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

let pass = 0;
let fail = 0;
const check = (ok, name, extra = "") => {
  if (ok) pass++;
  else fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && extra ? ` — ${extra}` : ""}`);
};

const tag = `gfl${Date.now().toString(36)}`;
const PASS = `Gf${randomBytes(9).toString("base64url")}9a`;
let userId = null;

async function main() {
  const browser = await chromium.launch({ executablePath: findChrome() });
  const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, isMobile: true, hasTouch: true, locale: "uz-UZ" });
  // Maksimalizm M8.3: UI_THEME=max — shu oqim Maksimalizm terisida (izlan_ui cookie → <html data-theme>)
  if (process.env.UI_THEME) await ctx.addCookies([{ name: "izlan_ui", value: process.env.UI_THEME, url: BASE }]);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    // 1
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    check(await page.getByTestId("guest-home").isVisible(), "mehmon Asosiy ko'rinadi");
    check(await page.getByRole("link", { name: "Kirish", exact: true }).first().isVisible(), "sarlavhada Kirish");
    const r = await page.request.get(`${BASE}/student`, { maxRedirects: 0 });
    check(r.status() === 307 && (r.headers().location ?? "").includes("/login"), "/student cookie'siz → /login", `${r.status()} ${r.headers().location}`);

    // 5
    await page.goto(`${BASE}/kurslar`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Mashq" }).click();
    check(await page.getByRole("heading", { name: "Davom etish uchun kiring" }).isVisible(), "Mashq → kirish varag'i");
    check(new URL(page.url()).pathname === "/kurslar", "sahifadan chiqmadi");
    await page.keyboard.press("Escape");

    // 2
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page.getByTestId("guest-start-test").click();
    await page.getByRole("radiogroup").waitFor({ timeout: 15000 });
    check(true, "1 bosishda test boshlandi");
    for (let i = 0; i < 80; i++) {
      if (await page.getByTestId("guest-placement-result").isVisible().catch(() => false)) break;
      const qText = await page.locator("#q").textContent();
      await page.getByRole("radio").first().click();
      await page.getByRole("button", { name: /Tasdiqlash|Yakunlash/ }).click();
      await page.waitForFunction((t) => document.querySelector("#q")?.textContent !== t || !!document.querySelector('[data-testid="guest-placement-result"]'), qText, { timeout: 15000 });
    }
    check(await page.getByTestId("guest-placement-result").isVisible(), "natija ekrani");
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("izlan:guest-placement") ?? "null"));
    check(!!saved?.token && !!saved?.resultCode, "natija brauzerda saqlandi", JSON.stringify(saved)?.slice(0, 80));
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    check(await page.getByTestId("guest-saved-result").isVisible(), "Asosiyda saqlangan natija kartasi");

    // 3 — "ro'yxatdan o'tgan" o'quvchi (OTP'siz: bazada yaratib, login API orqali)
    const u = await prisma.user.create({
      data: { username: tag, email: `${tag}@test.invalid`, firstName: "Mehmon", lastName: "Sinov", birthYear: 2008, role: "STUDENT", emailVerifiedAt: new Date(), passwordHash: await hashPassword(PASS) },
    });
    userId = u.id;
    const login = await page.request.post(`${BASE}/api/auth/login`, { data: { identifier: tag, password: PASS } });
    check(login.status() === 200, "login", String(login.status()));
    await page.goto(`${BASE}/student`, { waitUntil: "networkidle" });
    let attempt = null;
    for (let i = 0; i < 20 && !attempt; i++) {
      attempt = await prisma.placementAttempt.findFirst({ where: { userId: u.id, done: true } });
      if (!attempt) await page.waitForTimeout(500);
    }
    check(!!attempt, "natija akkauntga biriktirildi (PlacementAttempt)");
    const ud = await prisma.userDirection.findFirst({ where: { userId: u.id } });
    const level = attempt && (await prisma.level.findFirst({ where: { directionId: attempt.directionId, ord: ud?.currentLevelOrd ?? -1 } }));
    check(level?.code === saved?.resultCode, "daraja yozildi", `${level?.code} vs ${saved?.resultCode}`);
    const left = await page.evaluate(() => localStorage.getItem("izlan:guest-placement"));
    check(left === null, "localStorage tozalandi");

    // 4
    for (const [from, to] of [
      ["/", "/student"],
      ["/kurslar", "/student/directions"],
      ["/reyting", "/student/compete/reyting"],
    ]) {
      const res = await page.request.get(`${BASE}${from}`, { maxRedirects: 0 });
      check(res.status() === 307 && new URL(res.headers().location ?? "", BASE).pathname === to, `kirgan: ${from} → ${to}`, `${res.status()} ${res.headers().location}`);
    }
    check(errors.length === 0, "sahifa xatolari yo'q", errors.join(" | ").slice(0, 300));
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
    if (userId) await prisma.user.delete({ where: { id: userId } }).catch(() => {});
    await prisma.$disconnect();
    console.log(`\n${pass} PASS, ${fail} FAIL`);
    process.exit(fail ? 1 : 0);
  });
