"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui-v2";
import { apiGetJson, apiSend } from "@/lib/api";
import { cn } from "@/lib/cn";
import { LoadState, smallBtn } from "@/features/staff/kit";
import { BadgeArt } from "./badges";

type Row = {
  id: string;
  slug: string;
  name: string;
  description: string;
  active: boolean;
  holders: number;
  rule: { metric: string; target: number; requirement: string } | null;
};

const METRICS = new Set(["completedLessons", "completedTopics", "quiz90Topics", "activeDays"]);

/**
 * Admin: yutuqlar (docs/ustoz-admin U5.5) — kartalar to'ri: nishon, nom, shart (faqat ko'rish), egalari, faollik.
 * Qoidani admin tahrirlay olmaydi.
 */
export function AchievementsAdmin() {
  const t = useTranslations("staff.admin.achievements");
  const [rows, setRows] = useState<Row[]>([]);
  const [version, setVersion] = useState("");
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  function load() {
    return apiGetJson<{ ruleVersion: string; items: Row[] }>("/admin/achievements").then((r) => {
      if (r.ok) {
        setRows(r.data.items);
        setVersion(r.data.ruleVersion);
        setStatus("ready");
      } else {
        setError(r.message);
        setStatus("error");
      }
    });
  }

  useEffect(() => {
    void load();
  }, []);

  async function toggle(r: Row) {
    setBusy(r.id);
    const res = await apiSend("PATCH", `/admin/achievements/${r.id}`, { active: !r.active });
    setBusy(null);
    if (res.ok) {
      toast.success(r.active ? t("stopped", { name: r.name }) : t("enabled", { name: r.name }));
      await load();
    } else toast.error(res.message);
  }

  return (
    <div>
      <LoadState
        status={status}
        error={error}
        onRetry={() => {
          setStatus("loading");
          void load();
        }}
      />
      {status === "ready" && (
        <>
          <p className="flex flex-wrap items-center gap-2 text-small text-fg-muted">
            <Badge>{t("version", { v: version })}</Badge>
            <span>
              {t("activeOf", { a: rows.filter((r) => r.active).length, n: rows.length })}
            </span>
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="achievements-grid">
            {rows.map((r) => (
              <li
                key={r.id}
                className={cn(
                  "flex flex-col rounded-card p-4 ring-1 ring-inset max:border-[3px] max:border-fg max:ring-0",
                  r.active ? "bg-surface shadow-card ring-line/70" : "bg-surface-2 ring-line max:bg-surface-2",
                )}
              >
                <div className="flex items-start gap-3">
                  <BadgeArt slug={r.slug} locked={!r.active} className="size-14 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-body font-semibold [overflow-wrap:anywhere]">{r.name}</p>
                    <Badge tone={r.active ? "success" : "neutral"} className="mt-1">
                      {r.active ? t("active") : t("inactive")}
                    </Badge>
                  </div>
                </div>
                <p className="mt-3 text-small text-fg-muted [overflow-wrap:anywhere]">{r.description}</p>
                <p className="mt-2 text-small [overflow-wrap:anywhere]">
                  <span className="font-semibold">{t("rule")}</span>{" "}
                  {r.rule ? (
                    <>
                      {r.rule.requirement} · {METRICS.has(r.rule.metric) ? t(`metric.${r.rule.metric}`) : r.rule.metric} ≥ <span className="tabular-nums">{r.rule.target}</span>
                    </>
                  ) : (
                    t("noRule")
                  )}
                </p>
                <p className="mt-1 text-small text-fg-muted">
                  {t("holders")} <span className="font-semibold tabular-nums text-fg">{r.holders}</span>
                </p>
                <div className="mt-auto pt-3">
                  <button type="button" className={smallBtn} disabled={busy === r.id} onClick={() => toggle(r)}>
                    {r.active ? t("stop") : t("enable")}
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-small text-fg-muted">
            {t("note")}
          </p>
        </>
      )}
    </div>
  );
}
