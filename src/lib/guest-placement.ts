/**
 * Mehmon daraja testi natijasi brauzerda (localStorage) — ro'yxatdan/kirishdan keyin qobiq uni serverga biriktiradi
 * (POST /learning/guest-placement/claim). Token server imzosi bilan; bu yerda faqat ko'rsatish uchun qisqa ma'lumot.
 */
const KEY = "izlan:guest-placement";

export type SavedGuestResult = { token: string; directionTitle: string; resultCode: string | null; scorePct: number; at: number };

export function saveGuestResult(r: SavedGuestResult) {
  try {
    localStorage.setItem(KEY, JSON.stringify(r));
  } catch {
    // maxfiy rejim / to'lgan xotira — natija faqat shu sahifada qoladi
  }
}

export function readGuestResult(): SavedGuestResult | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const r = JSON.parse(raw) as SavedGuestResult;
    // Server 7 kun qabul qiladi
    if (!r?.token || Date.now() - r.at > 7 * 86_400_000) {
      localStorage.removeItem(KEY);
      return null;
    }
    return r;
  } catch {
    return null;
  }
}

export function clearGuestResult() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* yo'q */
  }
}
