import type { IconName } from "@/components/icons/Icon";
import { ROUTES } from "@/config/routes";

export type StaffRole = "TEACHER" | "ADMIN";

export type StaffNavItem = {
  /** Tarjima kaliti: `staff.nav.<id>` */
  id: string;
  href: string;
  icon: IconName;
  match: (pathname: string) => boolean;
  /** Nishon (javobsiz savollar soni va h.k.) qaysi hisoblagichdan olinadi */
  badge?: "questions";
};

const starts = (...prefixes: string[]) => (p: string) => prefixes.some((x) => p === x || p.startsWith(`${x}/`));
const T = ROUTES.teacher;
const A = ROUTES.admin;

/**
 * Ustoz/admin navigatsiyasining yagona manbasi (docs/ustoz-admin/02-U1-QOBIQ.md).
 * Desktop: yon menyu = `main` + `tools`. Mobil: pastki menyu = `bottom` + "Yana" (qolganlari varaqda).
 */
const TEACHER_MAIN: StaffNavItem[] = [
  { id: "home", href: T, icon: "home", match: (p) => p === T },
  { id: "lessons", href: `${T}/lessons`, icon: "lesson", match: starts(`${T}/lessons`, `${T}/quiz`) },
  { id: "classes", href: `${T}/classes`, icon: "classes", match: starts(`${T}/classes`) },
  { id: "questions", href: `${T}/questions`, icon: "questions", match: starts(`${T}/questions`), badge: "questions" },
  { id: "library", href: `${T}/library`, icon: "library", match: starts(`${T}/library`) },
  { id: "grammarRules", href: `${T}/grammar`, icon: "test", match: starts(`${T}/grammar`) },
];

/** Admin (U5): bosh sahifa — kutayotgan ishlar va raqamlar; ustozlar — alohida bo'lim. */
const ADMIN_MAIN: StaffNavItem[] = [
  { id: "home", href: A, icon: "home", match: (p) => p === A },
  { id: "incomes", href: `${A}/incomes`, icon: "wallet", match: starts(`${A}/incomes`) },
  { id: "teachers", href: `${A}/teachers`, icon: "teacher", match: starts(`${A}/teachers`) },
  { id: "catalog", href: `${A}/catalog`, icon: "tree", match: starts(`${A}/catalog`) },
  { id: "cosmetics", href: `${A}/cosmetics`, icon: "palette", match: starts(`${A}/cosmetics`) },
  { id: "achievements", href: `${A}/achievements`, icon: "medal", match: starts(`${A}/achievements`) },
  { id: "grammarAdmin", href: `${A}/grammar`, icon: "test", match: starts(`${A}/grammar`) },
];

/** Ikkala rol uchun: o'quvchilar ko'radigan grammatika qo'llanmasi. */
const TOOLS: StaffNavItem[] = [{ id: "grammar", href: ROUTES.grammar, icon: "grammar", match: starts(ROUTES.grammar) }];

export function staffNav(role: StaffRole) {
  const main = role === "ADMIN" ? ADMIN_MAIN : TEACHER_MAIN;
  const bottomCount = role === "ADMIN" ? 3 : 4;
  return {
    main,
    tools: TOOLS,
    home: main[0].href,
    bottom: main.slice(0, bottomCount),
    more: [...main.slice(bottomCount), ...TOOLS],
  };
}

/** Qobiqsiz (to'liq ekran) sahifalar: dars muharriri va "Sinfda ko'rsatish" (U4). */
export const isStaffFocus = (pathname: string) => /^\/teacher\/lessons\/[^/]+(\/present)?$/.test(pathname);
