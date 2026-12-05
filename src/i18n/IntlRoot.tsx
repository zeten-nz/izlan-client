import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import type { ReactNode } from "react";
import { LangSync } from "./LangSync";

/** Butun ilova uchun tarjima konteksti (server + client). `<html lang>` statik — LangSync uni brauzerda moslaydi. */
export async function IntlRoot({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  return (
    <NextIntlClientProvider>
      <LangSync locale={locale} />
      {children}
    </NextIntlClientProvider>
  );
}
