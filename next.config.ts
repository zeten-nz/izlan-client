import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Ko'p tillilik (Qism 8): tilni src/i18n/request.ts aniqlaydi (cookie → Accept-Language → uz).
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const isDev = process.env.NODE_ENV !== "production";

/**
 * Majburiy (hech narsani buzmaydigan) CSP qismlari: iframe'ga joylash, <base> va <object> taqiqlanadi, formalar faqat o'z origin'iga.
 * HSTS bu yerda emas — HTTPS'ni Nginx beradi va HSTS ham o'sha yerda qo'yiladi.
 */
const CSP_ENFORCED = ["frame-ancestors 'none'", "base-uri 'self'", "object-src 'none'", "form-action 'self'"].join("; ");

/**
 * To'liq CSP — MAJBURIY (2026-11-24, Report-Only davrida buzilish kuzatilmadi). Faqat o'z origin'imizdan
 * skript/ulanish/media: tashqi skript yoki ma'lumot yuborish (XSS'dan keyin exfiltration) bloklanadi.
 * Inline preloader skripti (app/layout.tsx) va Next'ning inline skriptlari uchun 'unsafe-inline' hali kerak;
 * nonce'ga o'tkazish — alohida qaror (dinamik render talab qiladi). Dev'da HMR uchun 'unsafe-eval' va ws:.
 */
const CSP_FULL = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "frame-src 'none'",
  "worker-src 'self' blob:",
].join("; ");

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: `${CSP_FULL}; ${CSP_ENFORCED}` },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
];

const nextConfig: NextConfig = {
  /* config options here */
  // Izolyatsiyalangan E2E build uchun (NEXT_DIST_DIR); standart .next — foydalanuvchining dev/build'iga tegmaydi.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // proxy.ts request.url'i marshrutlash bilan bir xil origin'da bo'lsin (prod `-H 127.0.0.1` + Nginx https):
  // aks holda rewrite tashqi deb o'ziga https orqali proxy qilinadi → 500. Batafsil: src/proxy.ts.
  skipProxyUrlNormalize: true,
  // Dev'dagi sudraladigan "N" indikatori mobil pastki navigatsiya ustida turadi va Firefox touch-emulyatsiyasida
  // Next DevTools'ning o'z kodida "releasePointerCapture: Invalid pointer id" xatosini chiqaradi (ilova kodi emas).
  // Indikator yashiriladi; Next rasmiy hujjatiga ko'ra compile/runtime xatolari baribir ko'rsatiladi. Faqat dev'ga ta'sir qiladi.
  devIndicators: false,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  // Brauzer /api/* ga murojaat qiladi, Next uni backendga yo‘naltiradi: cookie bir origin'da qoladi.
  // /api/internal/* (pay-bot, grammatika ichki API'si) ataylab o'tkazilMAYDI: ularni faqat server tarmog'idan
  // to'g'ridan-to'g'ri backendga (API_URL, 127.0.0.1:4000) chaqirishadi; brauzerdan → Next 404.
  async rewrites() {
    return [
      {
        source: "/api/:path((?!internal(?:/|$)).*)",
        destination: `${process.env.API_URL ?? "http://127.0.0.1:4000"}/api/:path`,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
