import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export const metadata: Metadata = { title: "Ustoz paneli", robots: { index: false } };

function Card({ href, title, text, badge, tone = "bg-white" }: { href: string; title: string; text: string; badge?: string; tone?: string }) {
  return (
    <Link href={href} className={`group block border-[3px] border-ink p-5 shadow-[6px_6px_0_0_var(--color-ink)] transition-transform hover:-translate-y-1 ${tone}`}>
      <span className="flex items-start justify-between gap-3">
        <span className="display-cond text-2xl sm:text-3xl">{title}</span>
        {badge ? <span className="shrink-0 border-[3px] border-ink bg-tomato px-2 py-0.5 text-sm font-black">{badge}</span> : null}
      </span>
      <span className="mt-2 block leading-snug">{text}</span>
      <span className="label mt-3 inline-block group-hover:underline">Ochish →</span>
    </Link>
  );
}

async function Teacher() {
  const user = await requireRole("TEACHER");
  const [{ open }, { classes }] = await Promise.all([
    apiGet<{ open: number }>("/staff/questions/count"),
    apiGet<{ classes: { id: string; archived: boolean }[] }>("/staff/classes"),
  ]);
  const activeClasses = classes.filter((c) => !c.archived).length;
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-8 sm:py-14">
      <p className="label">Ustoz paneli</p>
      <h1 className="display mt-2 break-words text-[clamp(36px,7vw,88px)]">
        Salom, {user.firstName}
        <span className="text-tomato">.</span>
      </h1>
      <p className="mt-3 max-w-2xl text-lg leading-snug">
        Darsni bir marta tayyorlang — sinfda doska bilan tushuntiring, o&apos;quvchilar uyda o&apos;zi takrorlaydi va tushunmagan joyini sizga yozadi.
      </p>
      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <Card href="/teacher/lessons" title="Darslarim" text="Dars yaratish (shablonlar bilan), tahrirlash va sinfda ko'rsatish." tone="bg-acid" />
        <Card href="/teacher/classes" title="Sinflarim" text={activeClasses ? `${activeClasses} ta faol sinf. Kod, o'quvchilar va darslar.` : "Sinf yarating va o'quvchilarga kod bering."} />
        <Card href="/teacher/questions" title="Savollar" text="O'quvchilar qaysi sahifada tushunmagani va javoblaringiz." badge={open ? `${open} javobsiz` : undefined} />
        <Card href="/teacher/library" title="Izlan kutubxonasi" text="Tayyor darslardan nusxa olib, o'zingizga moslang." tone="bg-sky" />
        <Card href="/teacher/grammar" title="Grammatika qoidalarim" text="Grammatika qoidalari va havolalar." />
      </div>
    </div>
  );
}

export default function TeacherPage() {
  return (
    <Suspense fallback={<div className="label grid min-h-[50vh] place-items-center">Yuklanmoqda...</div>}>
      <Teacher />
    </Suspense>
  );
}
