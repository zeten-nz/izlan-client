"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons/Icon";
import { Button } from "@/components/ui-v2";
import { apiPost } from "@/lib/api";
import { cn } from "@/lib/cn";
import { ONBOARDING_EVENT, type OnboardingRequest } from "../components/OnboardingHost";
import type { CatalogDirection, Overview, UserDirection } from "../types";

/**
 * "Nimani o'rganamiz?" oynasi — Izlan 2.0 uslubida (mobilda pastdan chiqadigan varaq, desktopda markazda).
 * Mantiq eski OnboardingHost bilan bir xil (o'sha endpoint'lar, o'sha qadamlar, o'sha `ONBOARDING_EVENT`),
 * farqi: faol bo'lmagan ("Tez orada") yo'nalishlar umuman ko'rsatilmaydi.
 */

type Step = { t: "pick" } | { t: "mode"; dirId: string } | { t: "level"; dirId: string } | { t: "unknown"; dirId: string } | { t: "roadmap"; dirId: string };
type Props = { catalog: CatalogDirection[]; directions: UserDirection[]; autoOpen: boolean };

const MAX = 2;

function Alert({ children }: { children: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="mt-4 flex items-start gap-2 rounded-chip bg-danger/10 px-3 py-2.5 text-small text-danger-700">
      <Icon name="info" size={18} className="mt-px shrink-0" />
      {children}
    </p>
  );
}

function Heading({ eyebrow, title, lead }: { eyebrow?: string; title: ReactNode; lead?: ReactNode }) {
  return (
    <header className="pr-10">
      {eyebrow && <p className="text-small font-semibold text-brand-700">{eyebrow}</p>}
      <h2 className="mt-1 text-h1">{title}</h2>
      {lead && <p className="mt-2 text-body text-fg-muted">{lead}</p>}
    </header>
  );
}

function BackLink({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" onClick={onClick} iconLeft="chevron-left">
      Orqaga
    </Button>
  );
}

export function OnboardingV2({ catalog, directions, autoOpen }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<Step | null>(autoOpen ? { t: "pick" } : null);
  const [dirs, setDirs] = useState(directions);
  const [prevDirections, setPrevDirections] = useState(directions);
  const [prevAutoOpen, setPrevAutoOpen] = useState(autoOpen);
  if (directions !== prevDirections) {
    setPrevDirections(directions);
    setDirs(directions);
  }
  if (autoOpen !== prevAutoOpen) {
    setPrevAutoOpen(autoOpen);
    if (autoOpen) setStep({ t: "pick" });
  }
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const d = (e as CustomEvent<OnboardingRequest>).detail;
      setError("");
      setStep(d.step === "pick" ? { t: "pick" } : { t: "mode", dirId: d.directionId });
    };
    window.addEventListener(ONBOARDING_EVENT, onOpen);
    return () => window.removeEventListener(ONBOARDING_EVENT, onOpen);
  }, []);

  const close = useCallback(
    async (dismissPrompt = false) => {
      setStep(null);
      setError("");
      if (dismissPrompt) await apiPost("/learning/directions/dismiss-prompt", {});
      router.refresh();
    },
    [router],
  );

  useEffect(() => {
    if (!step) return;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && void close(dirs.length === 0);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [step, close, dirs.length]);

  if (!step) return null;

  const catOf = (id: string) => catalog.find((d) => d.id === id)!;
  const nextPending = (exceptId?: string) => dirs.find((d) => d.currentLevelOrd === null && d.directionId !== exceptId);
  const goNextOrClose = (doneId: string) => {
    const next = nextPending(doneId);
    if (next) setStep({ t: "mode", dirId: next.directionId });
    else void close();
  };

  const startPlacement = async (dirId: string, body: object) => {
    setBusy(true);
    setError("");
    const res = await apiPost<{ id: string }>(`/learning/directions/${dirId}/placement`, body);
    if (!res.ok) {
      setBusy(false);
      return setError(res.message);
    }
    router.push(`/student/test/${res.data.id}`);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-fg/50 backdrop-blur-[2px] sm:items-center sm:p-6" role="presentation">
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Yo'nalish va daraja"
        data-testid="onboarding-v2"
        className="v2-root relative max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-sheet bg-surface p-5 pb-[calc(20px+env(safe-area-inset-bottom))] font-v2 text-fg shadow-raised outline-none focus-visible:outline-none sm:rounded-sheet sm:p-8"
      >
        <span aria-hidden className="mx-auto -mt-1 mb-4 block h-1.5 w-10 rounded-full bg-line-strong sm:hidden" />
        <button
          type="button"
          onClick={() => void close(dirs.length === 0)}
          aria-label="Yopish"
          className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-surface-2 text-fg-muted transition-colors hover:text-fg sm:right-5 sm:top-5"
        >
          <Icon name="close" size={20} />
        </button>

        {step.t === "pick" && (
          <PickStep
            catalog={catalog}
            existing={dirs.map((d) => d.directionId)}
            busy={busy}
            setBusy={setBusy}
            error={error}
            setError={setError}
            onSaved={(o: Overview) => {
              setDirs(o.directions);
              const next = o.directions.find((d) => d.currentLevelOrd === null);
              if (next) setStep({ t: "mode", dirId: next.directionId });
              else void close();
            }}
            onLater={() => void close(true)}
            canLater={dirs.length === 0}
          />
        )}
        {step.t === "mode" && (
          <ModeStep
            direction={catOf(step.dirId)}
            busy={busy}
            error={error}
            onZero={async () => {
              setBusy(true);
              setError("");
              const res = await apiPost(`/learning/directions/${step.dirId}/start-from-zero`, {});
              setBusy(false);
              if (!res.ok) return setError(res.message);
              setDirs((ds) => ds.map((d) => (d.directionId === step.dirId ? { ...d, currentLevelOrd: 1 } : d)));
              setStep({ t: "roadmap", dirId: step.dirId });
            }}
            onClaim={() => setStep({ t: "level", dirId: step.dirId })}
            onUnknown={() => setStep({ t: "unknown", dirId: step.dirId })}
            onBack={() => setStep({ t: "pick" })}
          />
        )}
        {step.t === "level" && (
          <LevelStep
            direction={catOf(step.dirId)}
            busy={busy}
            error={error}
            onBack={() => setStep({ t: "mode", dirId: step.dirId })}
            onStart={(levelOrd) => void startPlacement(step.dirId, { mode: "CLAIMED", levelOrd })}
          />
        )}
        {step.t === "unknown" && (
          <UnknownStep
            title={catOf(step.dirId).title}
            busy={busy}
            error={error}
            onBack={() => setStep({ t: "mode", dirId: step.dirId })}
            onStart={() => void startPlacement(step.dirId, { mode: "UNKNOWN" })}
          />
        )}
        {step.t === "roadmap" && <RoadmapStep direction={catOf(step.dirId)} hasNext={!!nextPending(step.dirId)} onDone={() => goNextOrClose(step.dirId)} />}
      </div>
    </div>
  );
}

// ───────────── 1. Yo'nalish tanlash ─────────────

function PickStep({
  catalog,
  existing,
  busy,
  setBusy,
  error,
  setError,
  onSaved,
  onLater,
  canLater,
}: {
  catalog: CatalogDirection[];
  existing: string[];
  busy: boolean;
  setBusy: (b: boolean) => void;
  error: string;
  setError: (s: string) => void;
  onSaved: (o: Overview) => void;
  onLater: () => void;
  canLater: boolean;
}) {
  // Faqat faol yo'nalishlar: "Tez orada" kartalari o'quvchini chalg'itadi
  const active = catalog.filter((d) => d.active);
  const kinds = (["LANGUAGE", "SUBJECT"] as const).filter((k) => active.some((d) => d.kind === k));
  const [kind, setKind] = useState<"LANGUAGE" | "SUBJECT">(kinds[0] ?? "LANGUAGE");
  const [picked, setPicked] = useState<string[]>(existing);
  const list = active.filter((d) => d.kind === kind);
  const fresh = picked.filter((id) => !existing.includes(id));

  function toggle(d: CatalogDirection) {
    if (existing.includes(d.id)) return;
    setError("");
    if (picked.includes(d.id)) return setPicked(picked.filter((id) => id !== d.id));
    if (picked.length >= MAX) return setError(`Ko‘pi bilan ${MAX} ta yo‘nalish tanlash mumkin`);
    setPicked([...picked, d.id]);
  }

  async function save() {
    setBusy(true);
    const res = await apiPost<Overview>("/learning/directions", { directionIds: picked });
    setBusy(false);
    if (!res.ok) return setError(res.message);
    onSaved(res.data);
  }

  return (
    <div>
      <Heading title="Nimani o‘rganamiz?" lead={`Ko‘pi bilan ${MAX} ta yo‘nalish tanlang. Keyin o‘zgartirish mumkin.`} />

      {kinds.length > 1 && (
        <div role="tablist" aria-label="Yo'nalish turi" className="mt-5 inline-flex rounded-full bg-surface-2 p-1">
          {kinds.map((k) => (
            <button
              key={k}
              role="tab"
              aria-selected={kind === k}
              type="button"
              onClick={() => setKind(k)}
              className={cn("h-9 rounded-full px-4 text-small font-semibold transition-colors", kind === k ? "bg-surface text-fg shadow-card" : "text-fg-muted")}
            >
              {k === "LANGUAGE" ? "Tillar" : "Fanlar"}
            </button>
          ))}
        </div>
      )}

      <ul className={cn("mt-5 grid gap-3", list.length > 1 && "sm:grid-cols-2")}>
        {list.map((d) => {
          const on = picked.includes(d.id);
          const locked = existing.includes(d.id);
          return (
            <li key={d.id}>
              <button
                type="button"
                aria-pressed={on}
                disabled={locked}
                onClick={() => toggle(d)}
                className={cn(
                  "flex h-full w-full items-start gap-3 rounded-card p-4 text-left ring-1 ring-inset transition-[box-shadow,background-color]",
                  on ? "bg-brand-50 ring-2 ring-brand-500" : "bg-surface ring-line hover:ring-line-strong",
                  locked && "opacity-70",
                )}
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-chip bg-brand-100 text-brand-800">
                  <Icon name={d.kind === "LANGUAGE" ? "language" : "lesson"} size={22} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-h3">{d.title}</span>
                  <span className="mt-0.5 block text-small text-fg-muted">{d.description}</span>
                </span>
                <span
                  aria-hidden
                  className={cn("mt-1 grid size-6 shrink-0 place-items-center rounded-full ring-2 ring-inset", on ? "bg-brand-500 text-white ring-brand-500" : "ring-line-strong")}
                >
                  {on && <Icon name="check" size={16} />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 text-small text-fg-muted" aria-live="polite">
        Tanlandi: {picked.length} / {MAX}
      </p>
      <Alert>{error}</Alert>

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
        {canLater && (
          <Button variant="ghost" onClick={onLater}>
            Keyinroq
          </Button>
        )}
        <Button size="lg" block className="sm:ml-auto sm:w-auto" onClick={save} loading={busy} disabled={fresh.length === 0} iconRight="arrow-right">
          Davom etish
        </Button>
      </div>
    </div>
  );
}

// ───────────── 2. Daraja usuli ─────────────

function ModeStep({
  direction,
  busy,
  error,
  onZero,
  onClaim,
  onUnknown,
  onBack,
}: {
  direction: CatalogDirection;
  busy: boolean;
  error: string;
  onZero: () => void;
  onClaim: () => void;
  onUnknown: () => void;
  onBack: () => void;
}) {
  const testsReady = direction.placementReady !== false;
  const codes = direction.levels.map((l) => l.code);
  const options = [
    {
      key: "unknown",
      icon: "test" as const,
      tint: "bg-tint-sky text-ink-sky",
      h: "Darajamni aniqlash",
      p: "3–5 daqiqalik test: savollar asta-sekin qiyinlashadi, darajangizni o‘zimiz topamiz.",
      on: onUnknown,
      off: !testsReady,
      rec: true,
    },
    {
      key: "zero",
      icon: "play" as const,
      tint: "bg-brand-100 text-brand-800",
      h: "Noldan boshlash",
      p: codes.length > 1 ? `Hech narsa bilmayman — ${codes[0]} dan boshlayman.` : "Hech narsa bilmayman — boshidan boshlayman.",
      on: onZero,
    },
    {
      key: "claim",
      icon: "goal" as const,
      tint: "bg-tint-lilac text-ink-lilac",
      h: "Darajamni bilaman",
      p: "Darajani tanlab, qisqa test bilan tasdiqlayman.",
      on: onClaim,
      off: !testsReady,
    },
  ];
  return (
    <div>
      <Heading eyebrow={direction.title} title="Qaysi darajadasiz?" lead="Darajangizga mos darslarni tanlaymiz." />
      <ul className="mt-5 space-y-3">
        {options
          .filter((o) => !o.off)
          .map((o) => (
            <li key={o.key}>
              <button
                type="button"
                disabled={busy}
                onClick={o.on}
                className="flex w-full items-center gap-4 rounded-card bg-surface p-4 text-left ring-1 ring-inset ring-line transition-[box-shadow] hover:ring-line-strong hover:shadow-card disabled:opacity-60"
              >
                <span className={cn("grid size-12 shrink-0 place-items-center rounded-[14px]", o.tint)}>
                  <Icon name={o.icon} size={24} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 text-h3">
                    {o.h}
                    {o.rec && <span className="rounded-full bg-brand-100 px-2 py-0.5 text-caption font-semibold text-brand-800">Tavsiya</span>}
                  </span>
                  <span className="mt-0.5 block text-small text-fg-muted">{o.p}</span>
                </span>
                <Icon name="chevron-right" size={20} className="text-fg-subtle" />
              </button>
            </li>
          ))}
      </ul>
      <Alert>{error}</Alert>
      <div className="mt-5">
        <BackLink onClick={onBack} />
      </div>
    </div>
  );
}

// ───────────── 3a. Darajani kiritish ─────────────

function LevelStep({
  direction,
  busy,
  error,
  onBack,
  onStart,
}: {
  direction: CatalogDirection;
  busy: boolean;
  error: string;
  onBack: () => void;
  onStart: (levelOrd: number) => void;
}) {
  const [ord, setOrd] = useState<number | null>(null);
  const level = direction.levels.find((l) => l.ord === ord);
  return (
    <div>
      <Heading eyebrow={direction.title} title="Darajangizni tanlang" lead="Shu daraja bo‘yicha qisqa test olinadi." />
      <div role="radiogroup" aria-label="Daraja" className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {direction.levels.map((l) => (
          <button
            key={l.ord}
            type="button"
            role="radio"
            aria-checked={ord === l.ord}
            onClick={() => setOrd(l.ord)}
            className={cn(
              "rounded-chip py-3 text-center ring-1 ring-inset transition-colors",
              ord === l.ord ? "bg-brand-50 ring-2 ring-brand-500" : "bg-surface ring-line hover:ring-line-strong",
            )}
          >
            <span className="block text-h3">{l.code}</span>
            <span className="block truncate px-1 text-caption text-fg-muted">{l.title}</span>
          </button>
        ))}
      </div>

      <div aria-live="polite" className="mt-4">
        {level ? (
          <div className="rounded-card bg-surface-2 p-4">
            <p className="text-small font-semibold">
              {level.code} · {level.title}
              {level.vocabHint ? <span className="font-normal text-fg-muted"> · {level.vocabHint}</span> : null}
            </p>
            <ul className="mt-3 space-y-2">
              {level.canDo.map((c) => (
                <li key={c} className="flex gap-2 text-small">
                  <Icon name="check" size={18} className="mt-px shrink-0 text-success" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-small text-fg-muted">Darajani tanlang — u nimalarni bilishni talab qilishini ko‘rasiz.</p>
        )}
      </div>
      <Alert>{error}</Alert>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
        <BackLink onClick={onBack} />
        <Button size="lg" block className="sm:ml-auto sm:w-auto" disabled={!level} loading={busy} onClick={() => level && onStart(level.ord)} iconRight="arrow-right">
          Testni boshlash
        </Button>
      </div>
    </div>
  );
}

// ───────────── 3b. Darajamni bilmayman ─────────────

function UnknownStep({ title, busy, error, onBack, onStart }: { title: string; busy: boolean; error: string; onBack: () => void; onStart: () => void }) {
  return (
    <div>
      <Heading eyebrow={title} title="Darajangizni aniqlaymiz" lead="Qisqa test — bir necha daqiqa." />
      <ol className="mt-5 space-y-3">
        {[
          "Savollar birinchi darajadan boshlanib, asta-sekin qiyinlashadi.",
          "Har bosqichda 8 ta savol (natija chegarada bo‘lsa yana 4 ta).",
          "Natija pasaygan bosqich — sizning darajangiz.",
          "O‘sha darajadan o‘rganishni boshlaysiz, oldingilari ochiq qoladi.",
        ].map((t, i) => (
          <li key={t} className="flex gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-100 text-small font-semibold text-brand-800">{i + 1}</span>
            <span className="pt-0.5 text-body">{t}</span>
          </li>
        ))}
      </ol>
      <Alert>{error}</Alert>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
        <BackLink onClick={onBack} />
        <Button size="lg" block className="sm:ml-auto sm:w-auto" loading={busy} onClick={onStart} iconRight="arrow-right">
          Testni boshlash
        </Button>
      </div>
    </div>
  );
}

// ───────────── 4. Yo'l xaritasi (noldan) ─────────────

function RoadmapStep({ direction, hasNext, onDone }: { direction: CatalogDirection; hasNext: boolean; onDone: () => void }) {
  return (
    <div>
      <Heading eyebrow={direction.title} title="Yo‘lingiz tayyor" lead="Har darajani tugatgach keyingisi ochiladi." />
      <ol className="mt-5 space-y-2">
        {direction.levels.map((l, i) => (
          <li key={l.ord} className={cn("flex items-center gap-3 rounded-card p-3", i === 0 ? "bg-brand-50 ring-2 ring-inset ring-brand-500" : "bg-surface-2")}>
            <span className={cn("grid size-10 shrink-0 place-items-center rounded-chip text-small font-semibold", i === 0 ? "bg-brand-500 text-white" : "bg-surface text-fg-muted")}>
              {l.code}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-small font-semibold">{l.title}</span>
              {l.summary && <span className="block truncate text-caption text-fg-muted">{l.summary}</span>}
            </span>
            {i === 0 ? <span className="text-caption font-semibold text-brand-700">Shu yerdan</span> : <Icon name="lock" size={16} className="text-fg-subtle" />}
          </li>
        ))}
      </ol>
      <Button size="lg" block className="mt-6" onClick={onDone} iconRight="arrow-right">
        {hasNext ? "Keyingi yo‘nalish" : "Boshladik"}
      </Button>
    </div>
  );
}
