"use client";

import { useEffect } from "react";

/** `<html lang>` ni joriy tilga moslash (ekran o'quvchilari, brauzer tarjimoni, kirill shrift tanlovi uchun). */
export function LangSync({ locale }: { locale: string }) {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return null;
}
