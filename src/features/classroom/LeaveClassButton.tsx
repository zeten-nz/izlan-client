"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiSend } from "@/lib/api";

export function LeaveClassButton({ classId, name }: { classId: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        if (!window.confirm(`"${name}" sinfidan chiqasizmi? Ustoz darslari ro'yxatdan yo'qoladi (natijalaringiz saqlanadi).`)) return;
        setBusy(true);
        const r = await apiSend("DELETE", `/learning/classes/${classId}`);
        setBusy(false);
        if (r.ok) router.refresh();
        else window.alert(r.message);
      }}
      className="inline-flex min-h-10 items-center border-[3px] border-ink bg-white px-3 py-1.5 text-sm font-bold hover:bg-tomato disabled:opacity-50"
    >
      Sinfdan chiqish
    </button>
  );
}
