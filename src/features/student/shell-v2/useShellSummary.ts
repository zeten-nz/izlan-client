"use client";

import { useEffect, useState } from "react";
import { apiGetJson } from "@/lib/api";

/** Qobiq (sarlavha, yon menyu) uchun qisqa ma'lumot: ism, bosh harflar, XP, IZL tangalar, streak. */
export type ShellSummary = {
  name: string;
  initials: string;
  xp: number;
  coins: number;
  level: number | null;
  streak: number | null;
};

type ProfileMe = {
  username: string;
  firstName: string;
  lastName: string;
  wallet: { xpBalance: number; izlBalance: number };
  xp: { level: { level: number } | null };
};
type Progress = { activity?: { streak: number } };

// Qobiq layout'da yashaydi (sahifalar orasida qayta yaratilmaydi); shunga qaramay bir nechta komponent (sarlavha,
// yon menyu) bir vaqtda so'rasa — bitta so'rov. Oyna fokusga qaytganda yangilanadi (dars tugagach XP o'zgaradi).
let inflight: Promise<ShellSummary | null> | null = null;
let cached: ShellSummary | null = null;

async function load(): Promise<ShellSummary | null> {
  const [me, progress] = await Promise.all([apiGetJson<ProfileMe>("/profile/me"), apiGetJson<Progress>("/learning/progress")]);
  if (!me.ok) return null;
  const d = me.data;
  return {
    name: [d.firstName, d.lastName].filter(Boolean).join(" ") || d.username,
    initials: d.firstName || d.username,
    xp: d.wallet?.xpBalance ?? 0,
    coins: d.wallet?.izlBalance ?? 0,
    level: d.xp?.level?.level ?? null,
    streak: progress.ok ? (progress.data.activity?.streak ?? null) : null,
  };
}

function refresh() {
  inflight ??= load().finally(() => {
    inflight = null;
  });
  return inflight.then((s) => {
    if (s) cached = s;
    return cached;
  });
}

export function useShellSummary() {
  const [data, setData] = useState<ShellSummary | null>(cached);
  useEffect(() => {
    let alive = true;
    const run = () => void refresh().then((s) => alive && setData(s));
    run();
    window.addEventListener("focus", run);
    return () => {
      alive = false;
      window.removeEventListener("focus", run);
    };
  }, []);
  return data;
}

/** "1240" → "1 240" (o'zbekcha guruhlash) */
export const fmt = (n: number) => new Intl.NumberFormat("uz-UZ").format(n).replace(/[ ,]/g, " ");
