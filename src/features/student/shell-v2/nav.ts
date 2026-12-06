import type { IconName } from "@/components/icons/Icon";
import { ROUTES } from "@/config/routes";

const S = ROUTES.student;

export type NavItemV2 = {
  id: string;
  label: string;
  href: string;
  icon: IconName;
  match: (pathname: string) => boolean;
  /** Mehmon rejimi: havola o'rniga "Davom etish uchun kiring" varag'i (matn — nima uchun kirish kerak). */
  gate?: string;
};

const starts = (...prefixes: string[]) => (p: string) => prefixes.some((x) => p === x || p.startsWith(`${x}/`));

/**
 * Izlan 2.0 navigatsiyasining YAGONA manbasi (docs/izlan-2.0/03-QISM-2-NAVIGATSIYA.md).
 * Mobil: pastki menyu = PRIMARY (markazda `practice` ajratilgan) + "Yana" tugmasi (MORE varag'i).
 * Desktop: chap yon menyu = PRIMARY + MORE bir ro'yxatda.
 */
export const HOME: NavItemV2 = { id: "home", label: "Asosiy", href: S, icon: "home", match: (p) => p === S };
export const LEARN: NavItemV2 = {
  id: "learn",
  label: "O'rganish",
  href: `${S}/directions`,
  icon: "learn",
  match: starts(`${S}/directions`, `${S}/topic`, `${S}/lesson`, `${S}/test`),
};
/** Markaziy tugma — kunlik mashq (xatolar, lug'at, davom ettirish). */
export const PRACTICE: NavItemV2 = { id: "practice", label: "Mashq", href: `${S}/practice`, icon: "practice", match: starts(`${S}/practice`) };
export const COMPETE: NavItemV2 = { id: "compete", label: "Musobaqa", href: `${S}/compete`, icon: "compete", match: starts(`${S}/compete`) };

/** Pastki menyu tartibi: Asosiy · O'rganish · (Mashq) · Musobaqa · [Yana] */
export const BOTTOM_NAV = [HOME, LEARN, PRACTICE, COMPETE] as const;

/** "Yana" varag'i, 1-guruh: o'quv vositalari va mukofotlar */
export const MORE_MAIN: NavItemV2[] = [
  { id: "notebook", label: "Daftar", href: `${S}/notebook`, icon: "notebook", match: starts(`${S}/notebook`) },
  { id: "grammar", label: "Grammatika", href: ROUTES.grammar, icon: "grammar", match: starts(ROUTES.grammar) },
  { id: "progress", label: "Jarayon", href: `${S}/progress`, icon: "stats", match: starts(`${S}/progress`) },
  { id: "rewards", label: "Mukofotlar va do'kon", href: `${S}/rewards`, icon: "rewards", match: starts(`${S}/rewards`) },
  { id: "classes", label: "Sinflarim", href: `${S}/classes`, icon: "classes", match: starts(`${S}/classes`) },
  { id: "questions", label: "Savollarim", href: `${S}/questions`, icon: "questions", match: starts(`${S}/questions`) },
  { id: "premium", label: "Premium va balans", href: `${S}/balance`, icon: "premium", match: starts(`${S}/balance`) },
];

/** "Yana" varag'i, 2-guruh: hisob */
export const MORE_ACCOUNT: NavItemV2[] = [
  { id: "profile", label: "Profilim", href: `${S}/account`, icon: "profile", match: (p) => starts(`${S}/account`)(p) || p.startsWith("/u/") },
];

export const MORE_ALL = [...MORE_MAIN, ...MORE_ACCOUNT];

/** "Yana" tugmasi faol: joriy sahifa varaqdagi bo'limlardan biri bo'lsa. */
export const isMoreActive = (pathname: string) => MORE_ALL.some((i) => i.match(pathname));

/** Dars/test — fokus rejimi: pastki menyu yashiriladi. Mehmon daraja testi ham. */
export const isFocusMode = (pathname: string) =>
  pathname.startsWith(`${S}/lesson/`) || pathname.startsWith(`${S}/test/`) || pathname === GUEST_ROUTES.test;

/* ------------------------------------------------------------------ Mehmon rejimi (Qism 7) */

/** Kirmagan foydalanuvchi uchun ochiq sahifalar (proxy kirgan foydalanuvchini /student ichidagi juftiga yuboradi). */
export const GUEST_ROUTES = { home: "/", learn: "/kurslar", compete: "/reyting", test: "/daraja-testi", about: "/haqida" } as const;

const G = GUEST_ROUTES;
export const GUEST_BOTTOM_NAV: readonly NavItemV2[] = [
  { ...HOME, href: G.home, match: (p) => p === G.home },
  { ...LEARN, href: G.learn, match: starts(G.learn, G.test) },
  { ...PRACTICE, href: ROUTES.register, gate: "Kunlik mashq xatolaringiz va lug'atingizdan tuziladi — buning uchun hisob kerak." },
  { ...COMPETE, href: G.compete, match: starts(G.compete) },
];
export const GUEST_MORE_MAIN: NavItemV2[] = [
  { id: "test", label: "Daraja testi", href: G.test, icon: "test", match: starts(G.test) },
  { id: "notebook", label: "Daftar", href: ROUTES.register, icon: "notebook", match: () => false, gate: "Daftarga so'z va xatolaringiz saqlanadi — buning uchun hisob kerak." },
  { id: "grammar", label: "Grammatika", href: ROUTES.register, icon: "grammar", match: () => false, gate: "Grammatika qo'llanmasi bepul — faqat ro'yxatdan o'ting." },
  { id: "about", label: "Izlan haqida", href: G.about, icon: "info", match: starts(G.about) },
];
export const GUEST_MORE_ACCOUNT: NavItemV2[] = [
  { id: "login", label: "Kirish", href: ROUTES.login, icon: "profile", match: () => false },
  { id: "register", label: "Ro'yxatdan o'tish", href: ROUTES.register, icon: "star", match: () => false },
];

/** Qobiq uchun to'plam: kirgan yoki mehmon. */
export const navSet = (guest: boolean) =>
  guest
    ? { bottom: GUEST_BOTTOM_NAV, main: GUEST_MORE_MAIN, account: GUEST_MORE_ACCOUNT }
    : { bottom: BOTTOM_NAV as readonly NavItemV2[], main: MORE_MAIN, account: MORE_ACCOUNT };
