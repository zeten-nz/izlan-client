/**
 * Funksiya bayroqlari (build vaqtida o'qiladi — NEXT_PUBLIC_* qiymati klient bundle'iga yoziladi,
 * o'zgartirilgandan keyin qayta build kerak).
 *
 * UI_V2 — Izlan 2.0 yangi ko'rinishi (docs/izlan-2.0). Dev va staging'da `1`, production'da Qism 10 gacha o'chiq.
 * Bayroq o'chiq bo'lsa sayt avvalgidek ishlaydi: yangi qobiq faqat shu bayroq ortida ulanadi.
 */
export const UI_V2 = process.env.NEXT_PUBLIC_UI_V2 === "1";
