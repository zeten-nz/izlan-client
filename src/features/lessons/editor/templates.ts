import { DOC_SCHEMA_VERSION, type Block, type LessonDoc, type Page } from "../types";
import { uid } from "./ops";

/**
 * Tayyor shablonlar. Har chaqiriqda YANGI id'lar bilan yaratiladi (bir darsga bir shablon bir necha marta qo'shilsa
 * ham id takrorlanmaydi). Har sahifaning `notes` maydonida ustoz uchun g'oyalar bor — o'quvchi ularni ko'rmaydi,
 * "Sinfda ko'rsatish" rejimida ustozga chiqadi. Matnlar namunaviy: ustoz o'z mavzusiga almashtiradi.
 */

type PageTemplate = { id: string; label: string; hint: string; build: () => Page };

const heading = (text: string, y = 70): Block => ({ id: uid("b"), type: "heading", x: 100, y, w: 1400, h: 110, z: 0, text, level: 1, align: "left", caps: false });
const text = (t: string, y: number, h = 200, w = 1100): Block => ({ id: uid("b"), type: "text", x: 100, y, w, h, z: 1, text: t, align: "left" });
const callout = (t: string, tone: "rule" | "example" | "tip" | "warning" | "info" | "success", y: number, h = 260, x = 100, w = 1400, title = ""): Block => ({
  id: uid("b"),
  type: "callout",
  x,
  y,
  w,
  h,
  z: 1,
  text: t,
  tone,
  title,
});
const choice = (q: string, right: string, wrong: string[], y = 220, explanation = ""): Block => {
  const a = uid("o");
  return {
    id: uid("b"),
    type: "choice",
    x: 100,
    y,
    w: 1100,
    h: 420,
    z: 1,
    question: q,
    options: [{ id: a, text: right }, ...wrong.map((w) => ({ id: uid("o"), text: w }))],
    correctIds: [a],
    multiple: false,
    explanation,
  };
};
const fill = (template: string, answers: string[][], y = 220, explanation = ""): Block => ({
  id: uid("b"),
  type: "fillblank",
  x: 100,
  y,
  w: 1300,
  h: 260,
  z: 1,
  template,
  blanks: answers.map((a, i) => ({ id: String(i + 1), answers: a, caseSensitive: false })),
  explanation,
});
const page = (title: string, blocks: Block[], notes: string, gate: Page["gate"] = "free"): Page => ({ id: uid("p"), title, gate, notes, blocks });

export const PAGE_TEMPLATES: PageTemplate[] = [
  {
    id: "title",
    label: "Mavzu sarlavhasi",
    hint: "Dars boshi: mavzu va bugungi maqsad",
    build: () =>
      page(
        "Mavzu",
        [heading("Mavzu nomi", 220), text("Bugun nimani o'rganamiz:\n- birinchi maqsad\n- ikkinchi maqsad", 380, 260)],
        "Darsni maqsad bilan boshlang: o'quvchilar dars oxirida nimani qila olishini bir gapda ayting.",
      ),
  },
  {
    id: "warmup",
    label: "Isinish (warm-up)",
    hint: "2–3 daqiqa: oldingi darsni eslash",
    build: () =>
      page(
        "Isinish",
        [heading("Isinish"), callout("Oldingi darsdan eslaysizmi?\n- Savol 1\n- Savol 2\n- Savol 3", "info", 230, 330, 100, 1100, "SAVOLLAR")],
        "G'oyalar: oldingi darsdan 3 ta tez savol; rasm ko'rsatib \"bu nima?\" deb so'rang; 1 daqiqada juftlikda so'zlarni eslash. Javoblarni doskaga yozing (Doska tugmasi).",
      ),
  },
  {
    id: "rule",
    label: "Qoida + misol",
    hint: "Asosiy tushuntirish sahifasi",
    build: () =>
      page(
        "Qoida",
        [
          heading("Qoida"),
          callout("Qoidani 1–3 qatorda yozing.\n**Muhim qism** qalin bo'lsin.", "rule", 220, 280, 100, 680),
          callout("Misol 1\nMisol 2\nMisol 3", "example", 220, 280, 820, 680),
        ],
        "Avval misollarni o'qing, keyin qoidani o'quvchilarning o'zidan so'rang. Doskada strelka bilan qoidani misolga bog'lang. Qiyin joy: …",
      ),
  },
  {
    id: "mistakes",
    label: "Ko'p uchraydigan xato",
    hint: "Xato va to'g'ri variant yonma-yon",
    build: () =>
      page(
        "Diqqat: xato",
        [
          heading("Ko'p uchraydigan xato"),
          callout("Noto'g'ri: …", "warning", 230, 220, 100, 680),
          callout("To'g'ri: …", "success", 230, 220, 820, 680),
          text("Nega? Qisqa izoh yozing.", 500, 160, 1400),
        ],
        "O'quvchilardan avval xatoni o'zi topishini so'rang. O'tgan yili ko'p xato qilingan joylarni shu yerga yozib boring.",
      ),
  },
  {
    id: "vocab",
    label: "Lug'at",
    hint: "Yangi so'zlar ro'yxati",
    build: () =>
      page(
        "Yangi so'zlar",
        [heading("Yangi so'zlar"), text("- so'z — ma'nosi\n- so'z — ma'nosi\n- so'z — ma'nosi\n- so'z — ma'nosi", 220, 420, 1300)],
        "Har so'zni xor bilan takrorlating. O'quvchilar so'zni Daftar → Lug'atga saqlashi mumkin.",
      ),
  },
  {
    id: "choice",
    label: "Test savoli",
    hint: "Bitta to'g'ri javobli savol",
    build: () =>
      page(
        "Mashq",
        [heading("Mashq"), choice("Savol matni?", "To'g'ri javob", ["Noto'g'ri javob 1", "Noto'g'ri javob 2"], 220, "Nega to'g'ri ekanini qisqa tushuntiring.")],
        "Javob berishdan oldin 10 soniya o'ylashga vaqt bering. Sinfda: qo'l ko'tarib ovoz berish.",
        "answered",
      ),
  },
  {
    id: "fill",
    label: "Bo'sh joy mashqi",
    hint: "Gapdagi bo'sh joyni to'ldirish",
    build: () =>
      page(
        "Mashq: bo'sh joy",
        [heading("Bo'sh joyni to'ldiring"), fill("She [[1]] a student. They [[2]] friends.", [["is"], ["are"]], 220, "she → is, they → are")],
        "Avval og'zaki bajarib ko'ring, keyin o'quvchilar o'zi yozadi.",
        "answered",
      ),
  },
  {
    id: "exit",
    label: "Dars yakuni (exit ticket)",
    hint: "Tushunganini tekshirish",
    build: () =>
      page(
        "Yakun",
        [heading("Bugun nimani o'rgandik?"), choice("Darsning asosiy savoli?", "To'g'ri javob", ["Noto'g'ri javob"], 220)],
        "Tushunmagan o'quvchilar \"Ustozga savol\" tugmasi bilan aynan qaysi sahifani tushunmaganini yozishini eslating.",
        "answered",
      ),
  },
  {
    id: "summary",
    label: "Xulosa",
    hint: "Darsning qisqa xulosasi",
    build: () =>
      page(
        "Xulosa",
        [heading("Xulosa"), callout("- Asosiy fikr 1\n- Asosiy fikr 2\n- Uy vazifasi: …", "success", 220, 320, 100, 1200, "ESLAB QOLING")],
        "Uy vazifasini aniq ayting. Keyingi darsning mavzusini e'lon qiling.",
      ),
  },
];

const byId = (id: string) => PAGE_TEMPLATES.find((t) => t.id === id)!.build();

export type LessonTemplate = { id: string; label: string; hint: string; build: () => LessonDoc | null };

/** Butun dars shablonlari (yangi dars yaratishda). `null` — bo'sh dars (server o'zi yaratadi). */
export const LESSON_TEMPLATES: LessonTemplate[] = [
  { id: "empty", label: "Bo'sh dars", hint: "Noldan", build: () => null },
  {
    id: "new-topic",
    label: "Yangi mavzu",
    hint: "Isinish → qoida → xato → mashqlar → yakun (7 sahifa)",
    build: () => ({ schemaVersion: DOC_SCHEMA_VERSION, pages: ["title", "warmup", "rule", "mistakes", "choice", "fill", "exit"].map(byId) }),
  },
  {
    id: "review",
    label: "Takrorlash darsi",
    hint: "Isinish → qoidani eslash → mashqlar → xulosa (6 sahifa)",
    build: () => ({ schemaVersion: DOC_SCHEMA_VERSION, pages: ["warmup", "rule", "choice", "fill", "choice", "summary"].map(byId) }),
  },
  {
    id: "quiz",
    label: "Nazorat ishi",
    hint: "Ko'rsatma → 5 ta savol → xulosa",
    build: () => ({
      schemaVersion: DOC_SCHEMA_VERSION,
      pages: [
        page("Ko'rsatma", [heading("Nazorat ishi"), text("Har savolga javob bering. Keyingi savol javobdan keyin ochiladi.", 220, 200)], "Vaqtni ayting (masalan, 15 daqiqa)."),
        ...Array.from({ length: 5 }, (_, i) => {
          const p = byId("choice");
          p.title = `${i + 1}-savol`;
          return p;
        }),
        byId("summary"),
      ],
    }),
  },
];

/** Ustoz uchun dars g'oyalari (muharrirdagi "G'oyalar" bo'limi). */
export const TEACHING_IDEAS: { title: string; text: string }[] = [
  { title: "Bir sahifa — bir fikr", text: "Har sahifada bitta yangi narsa bo'lsin. Ko'p matn bo'lsa, ikkiga bo'ling." },
  { title: "Avval misol, keyin qoida", text: "Misollarni ko'rsatib, qoidani o'quvchilarning o'zi topsin — keyin qoida qutisini oching." },
  { title: "Ustoz eslatmasi", text: "Sahifa sozlamalarida nimani aytishni yozing. Sinfda ko'rsatganda faqat sizga chiqadi — har yili qayta tayyorlanish shart emas." },
  { title: "Doskadan foydalaning", text: "Sinfda \"Doska\" bilan strelka chizing, muhim so'zni belgilang. Yozuvlar saqlanadi, keyingi safar ham turadi." },
  { title: "Har 3–4 sahifada mashq", text: "Tushuntirishdan keyin darhol kichik savol: o'quvchi tushunganini o'zi tekshiradi." },
  { title: "O'tish sharti", text: "Mashq sahifasiga \"javob berilishi shart\" qo'ying — o'quvchi uyda sahifalarni shunchaki varaqlab o'tib ketmaydi." },
  { title: "Xatolar sahifasi", text: "O'quvchilar ko'p savol bergan sahifalarni (Savollar bo'limi) keyingi yil uchun aniqroq qiling." },
  { title: "Yakunda savol", text: "Dars oxirida 1–2 savol: kim tushunmaganini darhol ko'rasiz." },
];
