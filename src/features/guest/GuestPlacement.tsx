"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Button, Card, ProgressRing } from "@/components/ui-v2";
import { ROUTES } from "@/config/routes";
import { Alert, LevelPath, PerLevelCard, QuestionScreen, WrongList } from "@/features/learn-v2/placement-parts";
import { GUEST_ROUTES } from "@/features/student/shell-v2/nav";
import { track } from "@/lib/analytics";
import { apiPost } from "@/lib/api";
import { saveGuestResult } from "@/lib/guest-placement";
import type { GuestResultView, GuestView, PublicDirection } from "./types";

/**
 * Mehmon daraja testi (/daraja-testi): ro'yxatsiz, "Darajamni bilmayman" rejimi (A1 dan pog'onama-pog'ona).
 * `?yonalish=<slug>` bilan kelsa — darhol boshlanadi (Asosiydagi tugmadan 1 bosish). Natija brauzerda saqlanadi
 * va ro'yxatdan/kirishdan keyin qobiq uni akkauntga biriktiradi (GuestResultClaim).
 */
export function GuestPlacement({ directions, initialSlug }: { directions: PublicDirection[]; initialSlug?: string }) {
  const t = useTranslations("guest.test");
  const [view, setView] = useState<GuestView | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const auto = useRef(false);

  const start = useCallback(async (d: PublicDirection) => {
    setBusy(true);
    setError("");
    const res = await apiPost<GuestView>("/public/placement/start", { directionId: d.id });
    setBusy(false);
    if (!res.ok) return setError(res.message);
    track("placement_start", { direction: d.slug, guest: true });
    setView(res.data);
  }, []);

  useEffect(() => {
    if (auto.current) return;
    auto.current = true;
    const d = directions.find((x) => x.slug === initialSlug) ?? (directions.length === 1 ? directions[0] : undefined);
    // Avtomatik boshlash — 1 bosishda test (Asosiydagi tugma shu yerga ?yonalish bilan keladi)
    if (d) void Promise.resolve().then(() => start(d));
  }, [directions, initialSlug, start]);

  const answer = useCallback(
    async (choice: number) => {
      if (!view || view.status !== "IN_PROGRESS" || busy) return;
      setBusy(true);
      setError("");
      const res = await apiPost<GuestView>("/public/placement/answer", { token: view.token, questionId: view.question.id, choice });
      setBusy(false);
      if (!res.ok) return setError(res.message);
      if (res.data.status === "DONE") {
        const r = res.data;
        saveGuestResult({ token: r.token, directionTitle: r.directionTitle, resultCode: r.resultCode, scorePct: r.scorePct, at: Date.now() });
        track("placement_finish", { direction: r.directionSlug, result: r.resultCode, score: r.scorePct, guest: true });
      }
      setView(res.data);
      window.scrollTo({ top: 0 });
    },
    [view, busy],
  );

  if (view?.status === "IN_PROGRESS") {
    return (
      <QuestionScreen
        key={view.question.id}
        question={view.question}
        label={`${t("running", { direction: view.directionTitle })}${view.stage ? ` · ${view.stage.code}` : ""}`}
        counter={`${view.index}`}
        progress={view.stage ? Math.min(95, ((view.stage.ord - 1) / view.stage.of) * 100 + 4) : 4}
        closeHref={GUEST_ROUTES.learn}
        closeLabel={t("stop")}
        busy={busy}
        error={error}
        onSubmit={(c) => void answer(c)}
      />
    );
  }
  if (view?.status === "DONE") return <GuestResult view={view} />;

  // Yo'nalish tanlash (yoki avtomatik boshlanish kutilmoqda)
  const ready = directions.filter((d) => d.placementReady);
  return (
    <div className="mx-auto max-w-[640px] px-4 py-6" data-testid="guest-placement">
      <div className="flex items-center gap-2">
        <Link href={GUEST_ROUTES.home} aria-label={t("backHome")} className="-ml-2 grid size-11 place-items-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-fg">
          <Icon name="close" size={22} />
        </Link>
        <span className="text-small font-semibold text-fg-muted">{t("label")}</span>
      </div>
      <h1 className="mt-4 text-display">{t("title")}</h1>
      <p className="mt-2 text-body text-fg-muted">
        {t("lead")}
      </p>
      <div className="mt-4">
        <Alert>{error}</Alert>
      </div>
      {busy ? (
        <p className="mt-6 text-small text-fg-muted" aria-live="polite">
          {t("preparing")}
        </p>
      ) : ready.length === 0 ? (
        <Card className="mt-6">
          <p className="text-body">{t("noQuestions")}</p>
        </Card>
      ) : (
        <ul className="mt-6 grid gap-3">
          {ready.map((d) => (
            <li key={d.id}>
              <button
                type="button"
                onClick={() => void start(d)}
                className="flex w-full items-center gap-4 rounded-card bg-surface p-4 text-left shadow-card ring-1 ring-inset ring-line/70 transition-transform active:scale-[0.99]"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-tint-sky text-ink-sky">
                  <Icon name="language" size={24} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-h3">{d.title}</span>
                  <span className="block text-small text-fg-muted">
                    {t("levels", { from: d.levels[0]?.code ?? "", to: d.levels.at(-1)?.code ?? "", n: d.levels.length })}
                  </span>
                </span>
                <Icon name="arrow-right" size={22} className="text-fg-muted" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function GuestResult({ view }: { view: GuestResultView }) {
  const t = useTranslations("guest.test");
  const tp = useTranslations("placement");
  return (
    <div className="mx-auto max-w-[640px] space-y-6 px-4 py-6 pb-12" data-testid="guest-placement-result">
      <section className="rounded-card bg-brand-300 p-5 text-center sm:p-6">
        <ProgressRing value={view.scorePct} label={tp("score", { n: view.scorePct })} size={120} stroke={10} className="mx-auto">
          <span className="text-h1 tabular-nums">{view.scorePct}%</span>
        </ProgressRing>
        <p className="mt-2 text-small font-semibold text-fg/75">
          {tp("correctOf", { correct: view.correct, total: view.total })} · {view.directionTitle}
        </p>
        <h1 className="mt-3 text-h1">{t("result", { level: view.resultCode ?? "" })}</h1>
        <p className="mx-auto mt-2 max-w-md text-body text-fg/80">
          {t("resultText", { title: view.resultTitle ?? "" })}
        </p>
        <div className="mt-5 grid gap-2">
          <Link
            href={ROUTES.register}
            onClick={() => track("signup_prompt_shown", { source: "placement_result" })}
            className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-btn bg-fg text-body font-semibold text-fg-inverse transition-transform active:scale-[0.98]"
          >
            {t("save")}
            <Icon name="arrow-right" size={20} />
          </Link>
          <Button asChild variant="secondary" size="lg" block>
            <Link href={ROUTES.login}>{t("haveAccount")}</Link>
          </Button>
        </div>
        <p className="mt-3 text-caption text-fg/70">{t("kept")}</p>
      </section>

      <PerLevelCard perLevel={view.perLevel} />
      <LevelPath levels={view.levels} resultOrd={view.resultOrd} />
      <WrongList wrong={view.wrong} hint={t("wrongHint")} />
    </div>
  );
}
