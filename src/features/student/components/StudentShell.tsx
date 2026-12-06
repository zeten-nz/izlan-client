import type { ReactNode } from "react";
import { ShellV2 } from "../shell-v2/ShellV2";

/** Talaba qobig'i (Izlan 2.0, shell-v2). (app) va ichki ulashilgan sahifalar (grammatika) ishlatadi. */
export function StudentShell({ children }: { children: ReactNode }) {
  return <ShellV2>{children}</ShellV2>;
}
