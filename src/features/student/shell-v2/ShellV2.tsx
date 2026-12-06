"use client";

import { MotionConfig } from "motion/react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Toaster } from "@/components/ui-v2";
import { cn } from "@/lib/cn";
import { BottomNavV2 } from "./BottomNavV2";
import { GuestLoginButtons, GuestProvider, GuestResultClaim } from "./guest";
import { HeaderV2, UserStats } from "./HeaderV2";
import { isFocusMode } from "./nav";
import { RightRail } from "./RightRail";
import { SideNav } from "./SideNav";

/**
 * Izlan 2.0 talaba qobig'i (UI_V2 bayrog'i yoqilganda). docs/izlan-2.0/03-QISM-2-NAVIGATSIYA.md
 *  - mobil/planshet: sarlavha (logo + streak/tanga/avatar) + pastki menyu (5) + "Yana" varag'i;
 *  - desktop (lg+): chap yon menyu + kontent; xl+ — o'ng ustun (Premium, daraja testi).
 * Dars/test (fokus rejimi) — yon ustunlar va pastki menyu yo'q, kontent to'liq kenglikda.
 */
export function ShellV2({ children, guest = false }: { children: ReactNode; guest?: boolean }) {
  const pathname = usePathname();
  const focus = isFocusMode(pathname);
  return (
    <MotionConfig reducedMotion="user">
      <GuestProvider guest={guest}>
      <div className="v2-root min-h-dvh bg-canvas font-v2 text-fg lg:flex">
        {!focus && <SideNav guest={guest} />}
        <div className="min-w-0 flex-1">
          {!focus && <HeaderV2 guest={guest} />}
          {!focus && (
            <div className="sticky top-0 z-30 hidden h-16 items-center justify-end border-b border-line bg-canvas/90 px-8 backdrop-blur lg:flex">
              {guest ? <GuestLoginButtons /> : <UserStats showCoinsAlways />}
            </div>
          )}
          <main
            id="main"
            className={cn(!focus && "pb-[calc(84px+env(safe-area-inset-bottom))] lg:pb-10")}
          >
            {children}
          </main>
        </div>
        {!focus && <RightRail guest={guest} />}
        <BottomNavV2 guest={guest} />
        <Toaster />
        {!guest && <GuestResultClaim />}
      </div>
      </GuestProvider>
    </MotionConfig>
  );
}
