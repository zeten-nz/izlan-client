// O'zbek lotin → kirill transliteratsiyasi (docs/izlan-2.0/09-QISM-8 §8.3).
//   node scripts/translit.mjs          → messages/uz.json dan messages/uz-Cyrl.json yaratadi
//   node scripts/translit.mjs --check  → uz-Cyrl.json eskirgan bo'lsa xato (CI/test uchun)
// Qoidalar: sh→ш, ch→ч, o‘→ў, g‘→ғ, yo/yu/ya/ye→ё/ю/я/е (yo‘→йў), so'z boshida va unlidan keyin e→э,
// tutuq belgisi (’) → ъ, h→ҳ, q→қ, x→х. ICU sintaksisi ({n}, plural, #) o'zgarmaydi. Kichik qisqartmalar
// (KEEP ro'yxati: XP, IZL...) , raqamli daraja kodlari (A1, C2) va "Izlan" brendi lotinda qoladi.
// Istisnolar (ruscha o'zlashmalar: компьютер, сентябрь...) — scripts/translit-exceptions.json.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const EXCEPTIONS = JSON.parse(readFileSync(path.join(HERE, "translit-exceptions.json"), "utf8"));
/** Lotinda qoladi: brend va qisqartmalar (butun so'z, aynan shu yozilishda). */
const KEEP = new Set(["Izlan", "XP", "IZL", "UZS", "SMS", "PDF", "FAQ", "CEFR", "IELTS", "TOEFL", "QR", "ID", "OK"]);

const APOS = "‘'ʻ’`ʼ";
const VOWELS = "aeiouAEIOUаеиоуэюяёўАЕИОУЭЮЯЁЎ";
const SINGLE = {
  a: "а", b: "б", d: "д", f: "ф", g: "г", h: "ҳ", i: "и", j: "ж", k: "к", l: "л", m: "м", n: "н", o: "о",
  p: "п", q: "қ", r: "р", s: "с", t: "т", u: "у", v: "в", x: "х", y: "й", z: "з", c: "к", w: "в",
};
const Y_PAIRS = { o: "ё", u: "ю", a: "я", e: "е" };

const isUpper = (ch) => ch !== ch.toLowerCase();
const caseLike = (src, out, wholeUpper) => (wholeUpper ? out.toUpperCase() : isUpper(src[0]) ? out[0].toUpperCase() + out.slice(1) : out);

/** Bitta so'z (faqat harflar va tutuq belgilari). */
function word(w) {
  if (KEEP.has(w)) return w;
  const ex = EXCEPTIONS[w.toLowerCase()];
  if (ex) return caseLike(w, ex, w.length > 1 && w === w.toUpperCase());
  const wholeUpper = w.length > 1 && w === w.toUpperCase();
  let out = "";
  for (let i = 0; i < w.length; i++) {
    const c = w[i];
    const l = c.toLowerCase();
    const n = w[i + 1]?.toLowerCase();
    const n2 = w[i + 2];
    const emit = (s) => (out += isUpper(c) || wholeUpper ? s.toUpperCase() : s);
    if ((l === "o" || l === "g") && n !== undefined && APOS.includes(w[i + 1])) {
      emit(l === "o" ? "ў" : "ғ");
      i++;
      continue;
    }
    if (l === "s" && n === "h") {
      emit("ш");
      i++;
      continue;
    }
    if (l === "c" && n === "h") {
      emit("ч");
      i++;
      continue;
    }
    if (l === "y" && n && Y_PAIRS[n]) {
      // yo‘ → йў (yo‘l → йўл), aks holda yo → ё
      if (n === "o" && n2 !== undefined && APOS.includes(n2)) {
        emit("й");
        continue;
      }
      emit(Y_PAIRS[n]);
      i++;
      continue;
    }
    if (l === "e") {
      const prev = w[i - 1];
      emit(i === 0 || (prev && VOWELS.includes(prev)) ? "э" : "е");
      continue;
    }
    if (APOS.includes(c)) {
      // o‘/g‘ yuqorida; qolgani — tutuq belgisi (ma’no → маъно)
      if (i > 0) out += "ъ";
      continue;
    }
    if (SINGLE[l]) {
      emit(SINGLE[l]);
      continue;
    }
    out += c;
  }
  return out;
}

/** Oddiy matn: so'zlarga bo'lib o'giradi; raqam/belgilar o'zgarmaydi; raqamli kodlar (A1, B2) lotinda qoladi. */
export function toCyrillic(text) {
  return text.replace(/[A-Za-z][A-Za-z‘'ʻ’`ʼ]*\d*/g, (m, offset, all) => {
    if (/\d$/.test(m)) return m; // A1, C2, B1
    // So'z oxiridagi tirnoq — so'z qismi emas (‘so‘z’ kabi qo'shtirnoqlar)
    const trail = m.match(/[‘'ʻ’`ʼ]+$/)?.[0] ?? "";
    const core = trail && !/[oOgG]$/.test(m.slice(0, -trail.length)) ? m.slice(0, -trail.length) : m;
    const rest = m.slice(core.length);
    const prevCh = all[offset - 1];
    if (prevCh && /[A-Za-z0-9]/.test(prevCh)) return m;
    // next-intl rich-text teglari (<b>…</b>) — teg nomi lotinda qoladi, aks holda t.rich buziladi
    if ((prevCh === "<" || (prevCh === "/" && all[offset - 2] === "<")) && all[offset + m.length] === ">") return m;
    return word(core) + rest;
  });
}

/** ICU xabari: faqat matn qismlari o'giriladi; {arg}, {n, plural, one {...} other {...}}, # o'zgarmaydi. */
export function convertMessage(msg) {
  let i = 0;
  function parse(depth) {
    let out = "";
    let text = "";
    const flush = () => {
      out += toCyrillic(text);
      text = "";
    };
    while (i < msg.length) {
      const ch = msg[i];
      if (ch === "}" && depth > 0) {
        flush();
        return out;
      }
      if (ch === "{") {
        flush();
        out += argument();
        continue;
      }
      text += ch;
      i++;
    }
    flush();
    return out;
  }
  function argument() {
    // msg[i] === "{"
    let head = "";
    i++;
    while (i < msg.length && msg[i] !== "}" && msg[i] !== ",") head += msg[i++];
    if (msg[i] === "}") {
      i++;
      return `{${head}}`;
    }
    i++; // ","
    let type = "";
    while (i < msg.length && msg[i] !== "}" && msg[i] !== ",") type += msg[i++];
    const t = type.trim();
    if (msg[i] === "}") {
      i++;
      return `{${head},${type}}`;
    }
    i++; // ","
    if (!["plural", "select", "selectordinal"].includes(t)) {
      // number/date uslubi — o'zgarishsiz yopilish qavsigacha
      let style = "";
      while (i < msg.length && msg[i] !== "}") style += msg[i++];
      i++;
      return `{${head},${type},${style}}`;
    }
    let out = `{${head},${type},`;
    while (i < msg.length && msg[i] !== "}") {
      if (msg[i] === "{") {
        i++;
        out += `{${parse(1)}}`;
        i++; // sub-xabarning "}"
        continue;
      }
      out += msg[i++]; // selektorlar: one, few, other, =0, offset:1, bo'shliqlar
    }
    i++;
    return `${out}}`;
  }
  return parse(0);
}

export function convertTree(node) {
  if (typeof node === "string") return convertMessage(node);
  if (Array.isArray(node)) return node.map(convertTree);
  if (node && typeof node === "object") return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, convertTree(v)]));
  return node;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const src = path.join(HERE, "../messages/uz.json");
  const dst = path.join(HERE, "../messages/uz-Cyrl.json");
  const next = `${JSON.stringify(convertTree(JSON.parse(readFileSync(src, "utf8"))), null, 2)}\n`;
  if (process.argv.includes("--check")) {
    const cur = readFileSync(dst, "utf8").replace(/\r\n/g, "\n");
    if (cur !== next) {
      console.error("messages/uz-Cyrl.json eskirgan: `npm run i18n:cyrl` ni ishga tushiring.");
      process.exit(1);
    }
    console.log("uz-Cyrl.json dolzarb.");
  } else {
    writeFileSync(dst, next);
    console.log("✓ messages/uz-Cyrl.json yaratildi");
  }
}
