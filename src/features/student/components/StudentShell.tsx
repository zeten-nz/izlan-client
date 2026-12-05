import type { ReactNode } from "react";
import { UI_V2 } from "@/config/flags";
import { ShellV2 } from "../shell-v2/ShellV2";
import { AppHeader } from "./AppHeader";
import { BottomNav } from "./BottomNav";

/**
 * Talaba qobig'i: yuqori panel + mobilda pastki navigatsiya. (app) va ichki ulashilgan sahifalar (grammatika) ishlatadi.
 * NEXT_PUBLIC_UI_V2=1 bo'lsa — Izlan 2.0 qobig'i (shell-v2), aks holda avvalgi ko'rinish.
 */
export function StudentShell({ children }: { children: ReactNode }) {
  if (UI_V2) return <ShellV2>{children}</ShellV2>;
  return (
    <div className="min-h-screen bg-paper">
      <AppHeader />
      <main className="pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0">{children}</main>
      <BottomNav />
    </div>
  );
}
