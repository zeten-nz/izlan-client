import localFont from "next/font/local";

/**
 * Barcha shriftlar loyiha ichida (src/assets/fonts) saqlanadi, tashqi CDN yo‘q.
 * Litsenziyalar: src/assets/fonts/LICENSES.md
 * U7.5: eski brutalist shriftlar (Archivo, Space Grotesk, Space Mono) olib tashlandi — hamma sahifa .v2-root ichida (Onest / Exo 2 / IBM Plex Mono).
 */
export const instrumentSerif = localFont({
  src: [
    { path: "../assets/fonts/instrument-serif-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/instrument-serif-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-instrument-serif",
  display: "swap",
  // Faqat landing va auth sahifalaridagi aksent matnda ishlatiladi: har sahifada 2 ta faylni oldindan yuklamaslik (PERF-01)
  preload: false,
});

export const fontVariables = [instrumentSerif.variable].join(" ");
