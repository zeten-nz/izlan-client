// node --test scripts/translit.test.mjs  (npm run test:translit)
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { convertMessage, toCyrillic } from "./translit.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));

// [lotin, kirill] — 100+ so'z: harflar, digraflar, o‘/g‘, y-birikmalari, e qoidasi, tutuq belgisi, katta harflar
const WORDS = [
  ["olma", "олма"], ["bola", "бола"], ["daftar", "дафтар"], ["kitob", "китоб"], ["maktab", "мактаб"],
  ["shahar", "шаҳар"], ["choy", "чой"], ["qish", "қиш"], ["xona", "хона"], ["hayot", "ҳаёт"],
  ["o‘zbek", "ўзбек"], ["o‘qish", "ўқиш"], ["g‘alaba", "ғалаба"], ["tog‘", "тоғ"], ["bog‘", "боғ"],
  ["so‘z", "сўз"], ["to‘g‘ri", "тўғри"], ["ko‘p", "кўп"], ["yo‘l", "йўл"], ["yo‘nalish", "йўналиш"],
  ["yoz", "ёз"], ["yosh", "ёш"], ["yulduz", "юлдуз"], ["yuz", "юз"], ["yaxshi", "яхши"],
  ["yangi", "янги"], ["yer", "ер"], ["yetakchi", "етакчи"], ["yil", "йил"], ["yigit", "йигит"],
  ["eng", "энг"], ["emas", "эмас"], ["ertak", "эртак"], ["elak", "элак"], ["sher", "шер"],
  ["kecha", "кеча"], ["poeziya", "поэзия"], ["ma’no", "маъно"], ["e’tibor", "эътибор"], ["san’at", "санъат"],
  ["ta’lim", "таълим"], ["mas’uliyat", "масъулият"], ["qiziq", "қизиқ"], ["qalam", "қалам"], ["qo‘l", "қўл"],
  ["musobaqa", "мусобақа"], ["mashq", "машқ"], ["grammatika", "грамматика"], ["reyting", "рейтинг"], ["daraja", "даража"],
  ["mavzu", "мавзу"], ["dars", "дарс"], ["savol", "савол"], ["javob", "жавоб"], ["natija", "натижа"],
  ["xato", "хато"], ["lug‘at", "луғат"], ["hisob", "ҳисоб"], ["kirish", "кириш"], ["chiqish", "чиқиш"],
  ["ro‘yxat", "рўйхат"], ["ustoz", "устоз"], ["o‘quvchi", "ўқувчи"], ["sinf", "синф"], ["tanga", "танга"],
  ["mukofot", "мукофот"], ["do‘kon", "дўкон"], ["balans", "баланс"], ["narx", "нарх"], ["bepul", "бепул"],
  ["hafta", "ҳафта"], ["kun", "кун"], ["oy", "ой"], ["daqiqa", "дақиқа"], ["seriya", "серия"],
  ["ingliz", "инглиз"], ["tili", "тили"], ["boshlash", "бошлаш"], ["saqlash", "сақлаш"], ["tasdiqlash", "тасдиқлаш"],
  ["yakunlash", "якунлаш"], ["qo‘shimcha", "қўшимча"], ["sozlamalar", "созламалар"], ["profil", "профил"], ["maxfiylik", "махфийлик"],
  ["oferta", "оферта"], ["premium", "премиум"], ["test", "тест"], ["bosqich", "босқич"], ["bo‘lim", "бўлим"],
  ["o‘yin", "ўйин"], ["ishtirokchi", "иштирокчи"], ["taxallus", "тахаллус"], ["ommaviy", "оммавий"], ["shaxsiy", "шахсий"],
  ["reja", "режа"], ["tez", "тез"], ["orada", "орада"], ["vaqtincha", "вақтинча"], ["mavjud", "мавжуд"],
  ["dushanba", "душанба"], ["yangidan", "янгидан"], ["umumiy", "умумий"], ["oson", "осон"], ["qiyin", "қийин"],
  ["kompyuter", "компьютер"], ["sentabr", "сентябрь"], ["konsert", "концерт"], ["aksiya", "акция"], ["stansiya", "станция"],
  // katta harflar
  ["Shahar", "Шаҳар"], ["SHAHAR", "ШАҲАР"], ["O‘zbekiston", "Ўзбекистон"], ["G‘ayrat", "Ғайрат"], ["Yo‘nalishlar", "Йўналишлар"],
  ["Ya", "Я"], ["Eng", "Энг"], ["Choy", "Чой"], ["Kompyuter", "Компьютер"], ["Ha", "Ҳа"],
  // boshqa apostrof shakllari
  ["o'qish", "ўқиш"], ["g'alaba", "ғалаба"], ["oʻqish", "ўқиш"], ["gʻalaba", "ғалаба"], ["ma'no", "маъно"],
];

describe("lotin → kirill", () => {
  test(`${WORDS.length} ta so‘z`, () => {
    assert.ok(WORDS.length >= 100);
    for (const [lat, cyr] of WORDS) assert.equal(toCyrillic(lat), cyr, lat);
  });

  test("qisqartmalar, daraja kodlari, brend va raqamlar o‘zgarmaydi", () => {
    assert.equal(toCyrillic("1240 XP"), "1240 XP");
    assert.equal(toCyrillic("IZL tanga"), "IZL танга");
    assert.equal(toCyrillic("A1–C2 · B2"), "A1–C2 · B2");
    assert.equal(toCyrillic("Izlan haqida"), "Izlan ҳақида");
    assert.equal(toCyrillic("Top-10"), "Топ-10");
  });

  test("gap: tinish belgilari va tirnoqlar saqlanadi", () => {
    assert.equal(toCyrillic("Bepul · 5–10 daqiqa"), "Бепул · 5–10 дақиқа");
    assert.equal(toCyrillic("Ro‘yxatdan o‘tish bepul — 1 daqiqa"), "Рўйхатдан ўтиш бепул — 1 дақиқа");
    assert.equal(toCyrillic("«Salom» mavzusi"), "«Салом» мавзуси");
  });
});

describe("ICU xabarlari", () => {
  test("argumentlar o‘girilmaydi", () => {
    assert.equal(convertMessage("Darajangiz: {level}"), "Даражангиз: {level}");
    assert.equal(convertMessage("{direction} · darajani aniqlash"), "{direction} · даражани аниқлаш");
  });
  test("plural: kalit so‘zlar va # saqlanadi, matn o‘giriladi", () => {
    assert.equal(convertMessage("{n, plural, other {# kunlik seriya}}"), "{n, plural, other {# кунлик серия}}");
    assert.equal(
      convertMessage("{from}–{to} · {n, plural, one {# daraja} other {# daraja}}"),
      "{from}–{to} · {n, plural, one {# даража} other {# даража}}",
    );
  });
  test("number uslubi o‘zgarmaydi", () => {
    assert.equal(convertMessage("{n, number, integer} so‘m"), "{n, number, integer} сўм");
  });
});

describe("messages/uz-Cyrl.json", () => {
  test("uz.json bilan mos (dolzarb)", () => {
    execFileSync(process.execPath, [path.join(HERE, "translit.mjs"), "--check"], { stdio: "pipe" });
  });
});
