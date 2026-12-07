import { NextResponse, type NextRequest } from "next/server";
import { ROUTES } from "@/config/routes";
import { getGrammar } from "@/lib/grammar/data";
import { decideGrammarRoute } from "@/lib/grammar/routing";

/** Next'ning ichki global 404 route'i (build'da 404 bilan prerender). */
const GRAMMAR_MISSING = "/_not-found";

/*
 * Rewrite origin'i: Next rewrite manzilini (redirect'dan farqli) o'zi nisbiy qilmaydi — marshrutlash uni server
 * initUrl origin'iga (`-H` dagi host, prod'da 127.0.0.1) solishtiradi. Normallashtirilgan request.url esa
 * `localhost` bo'lardi → rewrite tashqi deb o'ziga proxy qilinadi, Nginx ortida (X-Forwarded-Proto: https) TLS
 * xatosi → 500 (2026-12-07 prod). next.config `skipProxyUrlNormalize: true` request.url'ni initUrl qiladi.
 */
const COOKIE = process.env.SESSION_COOKIE_NAME ?? "izlan_session";

/**
 * Login talab qiladigan yo'llar (/student, /teacher, /admin, /u, /grammar): cookie yo'q → 307 /login.
 * Qo'shimcha /grammar/** mantiqi. Grammatika ichki (login talab qiladi) bo'lim:
 * - sessiya cookie'si yo'q → /login (xuddi requireUser/apiGet kabi), mavjudligi oshkor qilinmaydi;
 * - eski slug → 308 (query saqlanadi);
 * - noma'lum til/slug → haqiqiy 404: ichki /_not-found ga rewrite, global not-found (build'da 404 bilan
 *   prerender) grammatika ko'rinishini tanlaydi. Sahifadagi notFound() emas: ildiz
 *   loading.tsx Suspense'i tufayli prod'da sarlavha 200 bilan oldin ketib qoladi.
 * Cookie'ning haqiqiyligi bu yerda emas, layout'dagi requireUser() da tekshiriladi.
 */
/**
 * Mehmon sahifalari (Qism 7): kirmaganga ochiq; sessiya cookie'si bor bo'lsa — kirgan foydalanuvchining
 * shu bo'limiga (Asosiy → /student va h.k.). Cookie eskirgan bo'lsa /student layout'i /login ga yuboradi.
 */
const GUEST_TO_APP: Record<string, string> = {
  "/": ROUTES.student,
  "/kurslar": `${ROUTES.student}/directions`,
  "/daraja-testi": `${ROUTES.student}/directions`,
  "/reyting": `${ROUTES.student}/compete/reyting`,
};

export async function proxy(request: NextRequest) {
  const guestTarget = GUEST_TO_APP[request.nextUrl.pathname];
  if (guestTarget !== undefined) {
    if (request.cookies.get(COOKIE)?.value) return NextResponse.redirect(new URL(guestTarget, request.url));
    return NextResponse.next();
  }
  if (!request.cookies.get(COOKIE)?.value) {
    return NextResponse.redirect(new URL(ROUTES.login, request.url));
  }
  // Ilova/staff sahifalari: cookie bor — qolganini layout'dagi requireUser/requireRole tekshiradi.
  // Cookie'siz holat yuqorida haqiqiy 307 bilan qaytadi (avval sahifa 200 bilan stream bo'lib, ichida redirect bo'lardi — SEC-08).
  if (!request.nextUrl.pathname.startsWith(ROUTES.grammar)) return NextResponse.next();
  let store;
  try {
    store = await getGrammar();
  } catch {
    // Grammatika xizmati mavjud emas (fail-closed): sahifaning o'zi "vaqtincha mavjud emas" ko'rsatadi
    return NextResponse.next();
  }
  const decision = decideGrammarRoute(request.nextUrl.pathname, store);
  if (decision.kind === "redirect") {
    const target = new URL(decision.to, request.url);
    target.search = request.nextUrl.search;
    return NextResponse.redirect(target, 308);
  }
  if (decision.kind === "notFound") {
    return NextResponse.rewrite(new URL(GRAMMAR_MISSING, request.url), { status: 404 });
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/kurslar",
    "/daraja-testi",
    "/reyting",
    "/grammar",
    "/grammar/:path*",
    "/student",
    "/student/:path*",
    "/teacher",
    "/teacher/:path*",
    "/admin",
    "/admin/:path*",
    "/u/:path*",
  ],
};
