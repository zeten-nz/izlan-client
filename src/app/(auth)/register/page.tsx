import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { RegisterForm } from "@/features/auth/forms/RegisterForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.register");
  return { title: t("metaTitle"), description: t("metaDesc"), robots: { index: false } };
}

export default function Page() {
  return <RegisterForm />;
}
