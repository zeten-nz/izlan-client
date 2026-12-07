// U7.2 — ustoz/admin E2E oqimlari (brauzerda, haqiqiy dev serverlarga qarshi; docs/ustoz-admin/08-U7-SIFAT-VA-RELIZ.md):
//   T1. Ustoz: sinf yaratish → kutubxonadan dars nusxasi → sinfga biriktirish → (o'quvchi kod bilan qo'shiladi,
//       "Tushunmadim" yozadi — API orqali) → ustoz Savollar'da javob beradi → o'quvchi «Savollarim»da javobni ko'radi.
//   T2. Ustoz: yangi dars (shablon) → muharrirda tahrirlash → nashr → «Sinfda ko'rsatish» ochiladi.
//   A.  Admin: kirim (mos keladi / mos kelmaydi → «Ko'rib chiqish»), katalog: mavzu qo'shish va o'chirish +
//       bloklangan o'chirish, ustoz qo'shish.
// Har oqim THEMES dagi har terida (std, max) — izlan_ui cookie.
//
// Ishga tushirish (client/ ichida, dev serverlar ishlab turganda; server dist/ build qilingan bo'lishi kerak):
//   node e2e/staff/flows.e2e.mjs
//   THEMES=std ONLY=T1 node e2e/staff/flows.e2e.mjs
// O'zgaruvchilar: BASE (http://localhost:3000), SERVER_DIR (../server), CHROME, THEMES (std,max), ONLY (T1,T2,A), HEADED=1.
// Login cheklovi: 10/daqiqa — bitta ishga tushirish 2 teri × 3 foydalanuvchi = 6 login.
// Vaqtinchalik foydalanuvchilar, sinflar, darslar, katalog yo'nalishi va kirimlar oxirida o'chiriladi.
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { chromium, request } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:3000";
const SERVER_DIR = path.resolve(process.env.SERVER_DIR ?? "../server");
const THEMES = (process.env.THEMES ?? "std,max").split(",");
const ONLY = process.env.ONLY?.split(",");
const SHOT_DIR = path.resolve("../docs/ustoz-admin/audit/e2e-fail");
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

let pass = 0;
let fail = 0;
function check(ok, name, detail = "") {
  if (ok) pass++;
  else fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `  — ${detail}`}`);
  return ok;
}
const seen = (loc, timeout = 15000) =>
  loc
    .first()
    .waitFor({ timeout })
    .then(() => true)
    .catch(() => false);

const tag = `stf${Date.now().toString(36)}`;
const PASS = `St${randomBytes(9).toString("base64url")}9a`;
const userIds = [];
const extraUsernames = [];
const directionIds = [];
const incomeIds = [];
const startedAt = new Date();

async function makeUser(role, suffix) {
  const username = `${tag}${suffix}`;
  const u = await prisma.user.create({
    data: { username, email: `${username}@test.invalid`, firstName: role === "STUDENT" ? "Oquvchi" : "Sinov", lastName: suffix, birthYear: 1995, role, emailVerifiedAt: new Date(), passwordHash: await hashPassword(PASS) },
  });
  userIds.push(u.id);
  return u;
}

/** Server login cheklovi 10/daqiqa: 60 s ichida 9 tadan oshsa kutadi. */
const logins = [];
async function login(req, user) {
  const now = Date.now();
  while (logins.length && now - logins[0] > 60_000) logins.shift();
  if (logins.length >= 9) {
    const wait = 61_000 - (now - logins[0]);
    console.log(`  … login cheklovi: ${Math.ceil(wait / 1000)} s kutilmoqda`);
    await new Promise((r) => setTimeout(r, wait));
    logins.shift();
  }
  logins.push(Date.now());
  let res = await req.post(`${BASE}/api/auth/login`, { data: { identifier: user.username, password: PASS } });
  // Oldingi ishga tushirishlar ham hisobga kiradi: 429 bo'lsa Retry-After (yoki 61 s) kutib qayta urinadi
  for (let i = 0; i < 2 && res.status() === 429; i++) {
    const wait = (Number(res.headers()["retry-after"]) || 61) * 1000;
    console.log(`  … login 429: ${Math.ceil(wait / 1000)} s kutilmoqda`);
    await new Promise((r) => setTimeout(r, wait));
    res = await req.post(`${BASE}/api/auth/login`, { data: { identifier: user.username, password: PASS } });
  }
  if (res.status() !== 200) throw new Error(`login ${user.username}: ${res.status()}`);
}

/** Brauzer konteksti (desktop 1440) + login. */
async function session(browser, user, theme, errors) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "uz-UZ" });
  await ctx.addCookies([
    { name: "izlan_locale", value: "uz", url: BASE },
    { name: "izlan_ui", value: theme, url: BASE },
  ]);
  await ctx.addInitScript(() => {
    try {
      sessionStorage.setItem("izlan:preloaded", "1");
    } catch {}
  });
  await login(ctx.request, user);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${new URL(page.url()).pathname}: ${e.message.split("\n")[0]}`));
  if (process.env.DEBUG) {
    page.on("console", (m) => m.type() === "error" && console.log("  [console]", m.text().slice(0, 300)));
    page.on("response", async (r) => r.status() >= 300 && console.log("  [http]", r.status(), r.request().method(), r.url().replace(BASE, ""), r.status() >= 400 ? (await r.text().catch(() => "")).slice(0, 300) : ""));
    page.on("framenavigated", (fr) => fr === page.mainFrame() && console.log("  [nav]", fr.url().replace(BASE, "")));
  }
  const api = async (p, body, method) => {
    const r = await ctx.request.fetch(`${BASE}/api${p}`, { method: method ?? (body ? "POST" : "GET"), data: body });
    const text = await r.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch {}
    return { status: r.status(), data };
  };
  return { ctx, page, api };
}

async function shot(page, name) {
  mkdirSync(SHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`), fullPage: true }).catch(() => {});
}

/** T1: sinf → kutubxona → biriktirish → savol → javob. */
async function flowT1(browser, theme) {
  const P = `T1[${theme}]`;
  const errors = [];
  const teacher = await makeUser("TEACHER", `t1${theme}`);
  const student = await makeUser("STUDENT", `s1${theme}`);
  const t = await session(browser, teacher, theme, errors);
  const { page } = t;
  try {
    // 1. Sinf yaratish
    await page.goto(`${BASE}/teacher/classes`, { waitUntil: "networkidle" });
    await page.getByTestId("new-class").click();
    const className = `E2E 7-B ${theme}`;
    await page.getByLabel("Sinf nomi").fill(className);
    await page.getByLabel("Xona (ixtiyoriy)").fill("101");
    await page.getByRole("dialog").getByRole("button", { name: "Yaratish" }).click();
    await page.waitForURL(/\/teacher\/classes\/[0-9a-f-]{36}/, { timeout: 15000 }).catch(() => {});
    const classId = page.url().match(/classes\/([0-9a-f-]{36})/)?.[1];
    if (!check(!!classId, `${P} sinf yaratildi va sahifasi ochildi`, page.url())) return void (await shot(page, `${P}-class`));
    check(await seen(page.getByRole("heading", { name: className })), `${P} sinf nomi sarlavhada`);
    const cls = await prisma.classroom.findUnique({ where: { id: classId } });
    check(await seen(page.getByText(cls.joinCode)), `${P} qo'shilish kodi ko'rinadi`);

    // 2. Kutubxonadan nusxa. Kutubxona = nashr qilingan Izlan (CATALOG) darslari — dev bazada bo'lmasligi mumkin,
    //    shuning uchun vaqtinchalik admin bitta katalog darsini yaratib nashr qiladi.
    const author = await makeUser("ADMIN", `l${theme}`);
    const ar = await request.newContext({ baseURL: BASE });
    await login(ar, author);
    const topic = await prisma.topic.findFirst({ where: { level: { direction: { slug: "english" } } }, orderBy: [{ level: { ord: "asc" } }, { ord: "asc" }] });
    const libTitle = `E2E kutubxona ${theme} ${tag}`;
    // Bo'sh dars nashr qilinmaydi — ikki sahifali eng oddiy hujjat (sarlavha + matn)
    const pageDoc = (n) => ({ id: `p${n}`, title: `${n}-sahifa`, gate: "free", notes: "", blocks: [
      { id: `h${n}`, type: "heading", x: 80, y: 60, w: 800, h: 80, text: `E2E sahifa ${n}` },
      { id: `t${n}`, type: "text", x: 80, y: 180, w: 800, h: 160, text: "Present Simple: I work, she works." },
    ] });
    const libRes = await ar.post("/api/staff/lessons", { data: { topicId: topic.id, title: libTitle, scope: "CATALOG", doc: { schemaVersion: 1, pages: [pageDoc(1), pageDoc(2)] } } });
    const libLesson = await libRes.json().catch(() => ({}));
    const libPub = await ar.post(`/api/staff/lessons/${libLesson.id}/publish`, { data: {} });
    const libErr = libPub.status() === 200 ? "" : (await libPub.text().catch(() => "")).slice(0, 300);
    await ar.dispose();
    check(libRes.status() < 300 && libPub.status() === 200, `${P} kutubxona darsi tayyorlandi`, `${libRes.status()} ${libPub.status()} ${libErr}`);
    await page.goto(`${BASE}/teacher/library`, { waitUntil: "networkidle" });
    await page.getByLabel("Kutubxonadan qidirish").fill(libTitle);
    await page.locator("li").filter({ hasText: libTitle }).getByRole("button", { name: "Nusxa olish" }).click();
    const copied = await seen(page.getByRole("button", { name: "Nusxa olindi — ochish" }));
    const lesson = await prisma.lesson.findFirst({ where: { authorId: teacher.id, copiedFromId: { not: null } } });
    if (!check(copied && !!lesson, `${P} kutubxonadan nusxa olindi`)) return void (await shot(page, `${P}-library`));
    // Nusxa qoralama: o'quvchi ko'rishi uchun nashr qilinadi (muharrir oqimi T2 da)
    const pub = await t.api(`/staff/lessons/${lesson.id}/publish`, {});
    check(pub.status === 200, `${P} nusxa nashr qilindi`, `${pub.status} ${JSON.stringify(pub.data)?.slice(0, 160)}`);

    // 3. Sinfga biriktirish
    await page.goto(`${BASE}/teacher/classes/${classId}`, { waitUntil: "networkidle" });
    await page.getByLabel("Biriktiriladigan dars").selectOption(lesson.id);
    await page.getByRole("button", { name: "Biriktirish" }).click();
    check(await seen(page.getByText("Dars biriktirildi")), `${P} dars sinfga biriktirildi`);
    check(await seen(page.getByRole("heading", { name: lesson.title }).or(page.getByText(lesson.title))), `${P} dars sinf ro'yxatida`);

    // 4. O'quvchi: kod bilan qo'shiladi va savol beradi (API)
    const s = await session(browser, student, theme, errors);
    const st = s.ctx.request;
    const join = await st.post(`${BASE}/api/learning/classes/join`, { data: { code: cls.joinCode } });
    check(join.status() < 300, `${P} o'quvchi sinfga qo'shildi`, String(join.status()));
    const fresh = await prisma.lesson.findUnique({ where: { id: lesson.id }, include: { published: true } });
    const pageId = fresh.published?.doc?.pages?.[0]?.id;
    const qText = `Bu qoidani tushunmadim ${theme}`;
    const ask = await st.post(`${BASE}/api/learning/lessons/${lesson.id}/questions`, { data: { pageId, kind: "NOT_UNDERSTOOD", text: qText } });
    check(ask.status() < 300, `${P} o'quvchi "Tushunmadim" yubordi`, `${ask.status()} ${(await ask.text()).slice(0, 160)}`);

    // 5. Ustoz javob beradi
    await page.goto(`${BASE}/teacher/questions`, { waitUntil: "networkidle" });
    const item = page.getByTestId("teacher-question").filter({ hasText: lesson.title });
    if (!check(await seen(item), `${P} savol ustoz ro'yxatida`)) {
      await shot(page, `${P}-inbox`);
      await s.ctx.close();
      return;
    }
    await item.first().getByRole("button").first().click();
    const reply = `Ertaga darsdan keyin tushuntiraman (${theme})`;
    await page.getByLabel("Javob matni").fill(reply);
    await page.getByRole("button", { name: "Javob yuborish" }).click();
    check(await seen(page.getByText("Javob yuborildi")), `${P} javob yuborildi`);
    const q = await prisma.lessonQuestion.findFirst({ where: { studentId: student.id } });
    check(q?.status === "ANSWERED" && q?.replyText === reply, `${P} savol holati ANSWERED`, q?.status);

    // 6. O'quvchi javobni ko'radi (UI)
    await s.page.goto(`${BASE}/student/questions`, { waitUntil: "networkidle" });
    check(await seen(s.page.getByText(reply)), `${P} o'quvchi javobni «Savollarim»da ko'radi`);
    if (fail) await shot(s.page, `${P}-student`);
    await s.ctx.close();
  } catch (e) {
    check(false, `${P} kutilmagan xato`, e.message.split("\n")[0]);
    await shot(page, `${P}-error`);
  } finally {
    check(errors.length === 0, `${P} sahifa xatolari yo'q`, errors.join(" | ").slice(0, 300));
    await t.ctx.close();
  }
}

/** T2: yangi dars (shablon) → tahrirlash → nashr → sinfda ko'rsatish. */
async function flowT2(browser, theme) {
  const P = `T2[${theme}]`;
  const errors = [];
  const teacher = await makeUser("TEACHER", `t2${theme}`);
  const t = await session(browser, teacher, theme, errors);
  const { page } = t;
  try {
    await page.goto(`${BASE}/teacher/lessons?new=1`, { waitUntil: "networkidle" });
    const dlg = page.getByRole("dialog");
    if (!check(await seen(dlg), `${P} "Yangi dars" oynasi ochildi`)) return void (await shot(page, `${P}-dialog`));
    // Yo'nalish/daraja/mavzu — birinchi mavjud qiymat
    for (const label of ["Yo‘nalish", "Daraja", "Mavzu"]) {
      const sel = dlg.getByLabel(label, { exact: true });
      if (!(await sel.count())) continue;
      const cur = await sel.inputValue();
      if (!cur) {
        const v = await sel.locator("option").evaluateAll((os) => os.map((o) => o.value).find(Boolean));
        if (v) await sel.selectOption(v);
      }
    }
    const title = `E2E dars ${theme} ${tag}`;
    await dlg.getByLabel("Dars nomi").fill(title);
    await dlg.getByRole("button", { name: "Yaratish" }).click();
    await page.waitForURL(/\/teacher\/lessons\/[0-9a-f-]{36}/, { timeout: 20000 }).catch(() => {});
    const lessonId = page.url().match(/lessons\/([0-9a-f-]{36})/)?.[1];
    if (!check(!!lessonId, `${P} dars yaratildi, muharrir ochildi`, page.url())) return void (await shot(page, `${P}-create`));

    // Tahrirlash: dars nomini o'zgartirish → avtosaqlash
    const nameInput = page.getByLabel("Dars nomi").first();
    await nameInput.waitFor({ timeout: 15000 });
    const edited = `${title} (tahrir)`;
    await nameInput.fill(edited);
    check(await seen(page.getByText("Saqlandi"), 20000), `${P} tahrir avtomatik saqlandi`);

    // Nashr
    await page.getByRole("button", { name: /^Nashr qilish/ }).first().click();
    const confirm = page.getByRole("alertdialog").or(page.getByRole("dialog")).getByRole("button", { name: /^Nashr qilish/ });
    if (await confirm.isVisible().catch(() => false)) await confirm.click();
    let published = false;
    for (let i = 0; i < 20 && !published; i++) {
      published = !!(await prisma.lesson.findUnique({ where: { id: lessonId } }))?.publishedVersionId;
      if (!published) await page.waitForTimeout(500);
    }
    if (!check(published, `${P} dars nashr qilindi`)) await shot(page, `${P}-publish`);

    // Sinfda ko'rsatish
    const link = page.getByRole("link", { name: /Sinfda ko‘rsatish/ }).first();
    if (await link.isVisible().catch(() => false)) await link.click();
    else await page.goto(`${BASE}/teacher/lessons/${lessonId}/present`);
    await page.waitForURL(/\/present/, { timeout: 15000 }).catch(() => {});
    check(/\/present/.test(page.url()), `${P} taqdimot sahifasi ochildi`, page.url());
    check(await seen(page.getByText(edited)), `${P} taqdimotda tahrirlangan nom`);
    if (fail) await shot(page, `${P}-present`);
  } catch (e) {
    check(false, `${P} kutilmagan xato`, e.message.split("\n")[0]);
    await shot(page, `${P}-error`);
  } finally {
    check(errors.length === 0, `${P} sahifa xatolari yo'q`, errors.join(" | ").slice(0, 300));
    await t.ctx.close();
  }
}

/** A: kirimlar, katalog, ustoz qo'shish. */
async function flowA(browser, theme) {
  const P = `A[${theme}]`;
  const errors = [];
  const admin = await makeUser("ADMIN", `a${theme}`);
  const student = await makeUser("STUDENT", `sa${theme}`);
  const a = await session(browser, admin, theme, errors);
  const { page } = a;
  try {
    // 1. Kirim: mos keladi
    const st = await request.newContext({ baseURL: BASE });
    await login(st, student);
    const top = await st.post("/api/wallet/topups", { data: { amount: 10_000 } });
    const topup = await prisma.topupRequest.findFirst({ where: { userId: student.id, status: "PENDING" } });
    await st.dispose();
    await page.goto(`${BASE}/admin/incomes`, { waitUntil: "networkidle" });
    if (!topup) check(true, `${P} saytdan to'ldirish o'chirilgan (${top.status()}) — "mos keladi" qismi o'tkazib yuborildi`);
    else {
      await page.locator("#income-amount").fill(String(topup.amount));
      await page.getByRole("button", { name: "Kirimni kiritish" }).click();
      check(await seen(page.getByText(new RegExp(`@${student.username} balansiga \\+`))), `${P} kirim mos keldi → balansga yozildi`);
      const w = await prisma.wallet.findUnique({ where: { userId: student.id } });
      check(w?.balanceUzs === topup.baseAmount || w?.balanceUzs === topup.amount, `${P} o'quvchi balansi to'ldi`, String(w?.balanceUzs));
    }
    // 2. Kirim: mos kelmaydi → Ko'rib chiqish
    const odd = 90_000 + Math.floor(Math.random() * 9000) + 13;
    await page.locator("#income-amount").fill(String(odd));
    await page.getByRole("button", { name: "Kirimni kiritish" }).click();
    check(await seen(page.getByText(/Avtomatik mos kelmadi/)), `${P} mos kelmagan kirim → ogohlantirish`);
    await page.getByRole("tab", { name: /Ko‘rib chiqish/ }).click();
    const fmt = String(odd).replace(/\B(?=(\d{3})+(?!\d))/g, "\\s");
    check(await seen(page.getByText(new RegExp(fmt))), `${P} kirim «Ko'rib chiqish»da`);
    for (const r of await prisma.bankIncome.findMany({ where: { createdAt: { gte: startedAt }, amount: { in: [odd, topup?.amount ?? -1] } } })) incomeIds.push(r.id);

    // 3. Katalog: vaqtinchalik yo'nalish + daraja (API), mavzu qo'shish/o'chirish (UI)
    const dirTitle = `E2E yo'nalish ${theme} ${tag}`;
    const d = await a.api("/admin/catalog/directions", { title: dirTitle, kind: "SUBJECT" });
    const dirId = d.data?.id ?? (await prisma.direction.findFirst({ where: { title: dirTitle } }))?.id;
    if (dirId) directionIds.push(dirId);
    const lv = await a.api(`/admin/catalog/directions/${dirId}/levels`, { code: "E1", title: "E2E daraja" });
    check(d.status < 300 && lv.status < 300, `${P} vaqtinchalik yo'nalish va daraja`, `${d.status} ${lv.status} ${JSON.stringify(lv.data)?.slice(0, 120)}`);
    await page.goto(`${BASE}/admin/catalog`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: new RegExp(dirTitle) }).first().click();
    await page.getByRole("button", { name: /E1/ }).first().click();
    await page.getByRole("button", { name: "Mavzu", exact: true }).click();
    const topicTitle = `E2E mavzu ${theme}`;
    await page.getByLabel("Mavzu nomi *").fill(topicTitle);
    await page.getByRole("button", { name: "Mavzu qo‘shish" }).click();
    check(await seen(page.getByText("Mavzu qo‘shildi (oxiriga)")), `${P} mavzu qo'shildi`);
    await page.getByRole("button", { name: `${topicTitle}: amallar` }).click();
    await page.getByRole("menuitem", { name: "O‘chirish" }).click();
    await page.getByRole("alertdialog").or(page.getByRole("dialog")).getByRole("button", { name: "O‘chirish" }).click();
    check(await seen(page.getByText("Mavzu o‘chirildi")), `${P} mavzu o'chirildi`);
    // Bloklangan: darsi bor mavzu
    const level = await prisma.level.findFirst({ where: { directionId: dirId } });
    const busyTopic = await prisma.topic.create({ data: { levelId: level.id, ord: 1, title: `E2E band mavzu ${theme}` } });
    await prisma.lesson.create({ data: { topicId: busyTopic.id, authorId: admin.id, title: "E2E band dars" } });
    await page.reload({ waitUntil: "networkidle" });
    await page.getByRole("button", { name: new RegExp(dirTitle) }).first().click();
    await page.getByRole("button", { name: /E1/ }).first().click();
    await page.getByRole("button", { name: `${busyTopic.title}: amallar` }).click();
    await page.getByRole("menuitem", { name: "O‘chirish" }).click();
    check(await seen(page.getByText(`«${busyTopic.title}» mavzusini hozir o‘chirib bo‘lmaydi:`)), `${P} darsi bor mavzu — o'chirish bloklandi`);
    check(!!(await prisma.topic.findUnique({ where: { id: busyTopic.id } })), `${P} bloklangan mavzu bazada qoldi`);

    // 4. Ustoz qo'shish
    const uname = `${tag}n${theme}`;
    extraUsernames.push(uname);
    await page.goto(`${BASE}/admin/teachers?add=1`, { waitUntil: "networkidle" });
    const sheet = page.getByRole("dialog");
    await sheet.getByLabel("Ism", { exact: true }).fill("Yangi");
    await sheet.getByLabel("Familiya").fill("Ustoz");
    await sheet.getByLabel("Username").fill(uname);
    await sheet.getByLabel("Tug‘ilgan yil").fill("1990");
    await sheet.getByLabel("Email").fill(`${uname}@test.invalid`);
    await sheet.getByRole("button", { name: "Parol yaratish" }).click();
    await sheet.getByRole("button", { name: "Ustoz qo‘shish" }).click();
    check(await seen(page.getByTestId("teacher-created")), `${P} ustoz qo'shildi`);
    const created = await prisma.user.findUnique({ where: { username: uname } });
    check(created?.role === "TEACHER", `${P} yangi foydalanuvchi roli TEACHER`, created?.role);
    if (fail) await shot(page, `${P}-end`);
  } catch (e) {
    check(false, `${P} kutilmagan xato`, e.message.split("\n")[0]);
    await shot(page, `${P}-error`);
  } finally {
    check(errors.length === 0, `${P} sahifa xatolari yo'q`, errors.join(" | ").slice(0, 300));
    await a.ctx.close();
  }
}

async function cleanup() {
  const users = [...userIds, ...(await prisma.user.findMany({ where: { username: { in: extraUsernames } }, select: { id: true } })).map((u) => u.id)];
  if (incomeIds.length) await prisma.bankIncome.deleteMany({ where: { id: { in: incomeIds } } }).catch((e) => console.error("kirim:", e.message));
  // Dars muallifi Restrict — avval darslar
  await prisma.lesson.deleteMany({ where: { authorId: { in: users } } }).catch((e) => console.error("darslar:", e.message));
  for (const id of directionIds) {
    await prisma.topic.deleteMany({ where: { level: { directionId: id } } }).catch(() => {});
    await prisma.level.deleteMany({ where: { directionId: id } }).catch(() => {});
    await prisma.direction.delete({ where: { id } }).catch((e) => console.error("yo'nalish:", e.message));
  }
  await prisma.user.deleteMany({ where: { id: { in: users } } }).catch((e) => console.error("foydalanuvchilar:", e.message));
}

async function main() {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: !process.env.HEADED });
  try {
    for (const theme of THEMES) {
      if (!ONLY || ONLY.includes("T1")) await flowT1(browser, theme);
      if (!ONLY || ONLY.includes("T2")) await flowT2(browser, theme);
      if (!ONLY || ONLY.includes("A")) await flowA(browser, theme);
    }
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
    await cleanup();
    await prisma.$disconnect();
    console.log(`\n${pass} PASS, ${fail} FAIL`);
    process.exit(fail ? 1 : 0);
  });
