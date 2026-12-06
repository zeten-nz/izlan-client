import type { ReactNode } from "react";
import { ShellV2 } from "@/features/student/shell-v2/ShellV2";

/** Huquqiy hujjatlar: mehmon 2.0 qobig'i (U7.5 — eski SiteShell va brutalist shriftlar olib tashlandi), landing'ning canonical/JSON-LD sozlamalarisiz. */
export default function LegalLayout({ children }: { children: ReactNode }) {
  return <ShellV2 guest>{children}</ShellV2>;
}
