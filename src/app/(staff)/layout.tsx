import { Suspense, type ReactNode } from "react";
import { RouteLoading } from "@/components/loader/RouteLoading";
import { StaffShell } from "@/features/staff/shell/StaffShell";
import { requireUser } from "@/server/session";

/** Ustoz va admin qismi: umumiy qobiq (docs/ustoz-admin/02-U1-QOBIQ.md). Rol tekshiruvi — sahifalardagi requireRole(). */
async function Shell({ children }: { children: ReactNode }) {
  const user = await requireUser();
  if (user.role === "STUDENT") return <>{children}</>;
  return <StaffShell user={{ role: user.role, username: user.username, firstName: user.firstName }}>{children}</StaffShell>;
}

export default function StaffLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
