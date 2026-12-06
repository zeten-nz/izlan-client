/** Barcha ichki yo‘llar shu yerda. */
export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  grammar: "/grammar",
  student: "/student",
  teacher: "/teacher",
  admin: "/admin",
} as const;

/** Grammatika kutubxonasi: `lang` — o'rganilayotgan til (en, ru, ja), tushuntirish tili URL'da emas. */
export const grammarHref = (lang?: string, slug?: string) =>
  [ROUTES.grammar, lang, slug].filter(Boolean).join("/");

export type Role = "STUDENT" | "TEACHER" | "ADMIN";

/** Kirgandan keyin rolga qarab bosh sahifa. */
export const roleHome = (role: Role) => (role === "ADMIN" ? ROUTES.admin : role === "TEACHER" ? ROUTES.teacher : ROUTES.student);

/** Hali yaratilmagan, lekin havolasi mavjud yo‘llar (404 sahifa "tez orada" xabari uchun ishlatadi). */
export const UPCOMING_ROUTES: readonly string[] = [];

/** Landing sahifa ichidagi bo‘limlar (anchor). */
export const SECTIONS = {
  how: "qanday-ishlaydi",
  features: "imkoniyatlar",
  fit: "menga-mosmi",
  prices: "narxlar",
  faq: "savollar",
} as const;

/** UI_V2: landing bo'limlari /haqida da (Qism 7.4); aks holda "/" da. */
export const sectionHref = (id: (typeof SECTIONS)[keyof typeof SECTIONS]) => `${process.env.NEXT_PUBLIC_UI_V2 === "1" ? "/haqida" : "/"}#${id}`;
