"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Button, Sheet } from "@/components/ui-v2";
import type { Privacy } from "@/features/profile/types";
import { apiSend } from "@/lib/api";
import { cn } from "@/lib/cn";

/** label/hint — `profile.edit.rows.*` kalitlari. */
const ROWS: { key: keyof Privacy; hint: string; needsPublic?: boolean }[] = [
  { key: "isPublic", hint: "isPublicHint" },
  { key: "showFullName", hint: "showFullNameHint", needsPublic: true },
  { key: "showAchievements", hint: "onPublic", needsPublic: true },
  { key: "showStats", hint: "onPublic", needsPublic: true },
];

function Switch({ checked, disabled, onChange, labelId }: { checked: boolean; disabled?: boolean; onChange: (v: boolean) => void; labelId: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelId}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-40", checked ? "bg-brand-500" : "bg-line-strong")}
    >
      <span className={cn("absolute top-0.5 size-6 rounded-full bg-white shadow-card transition-[left]", checked ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}

/** "Profilni tahrirlash" — bio va maxfiylik (PATCH /profile/me), pastdan chiqadigan varaqda. */
export function EditProfile({ bio: initialBio, privacy: initialPrivacy }: { bio: string; privacy: Privacy }) {
  const router = useRouter();
  const t = useTranslations("profile.edit");
  const [open, setOpen] = useState(false);
  const [bio, setBio] = useState(initialBio);
  const [priv, setPriv] = useState(initialPrivacy);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function save() {
    setBusy(true);
    setErr("");
    const r = await apiSend("PATCH", "/profile/me", { bio, ...priv });
    setBusy(false);
    if (!r.ok) return setErr(r.message);
    setOpen(false);
    router.refresh();
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          setBio(initialBio);
          setPriv(initialPrivacy);
          setErr("");
        }
      }}
      title={t("title")}
      trigger={
        <Button variant="secondary" block className="mt-4" iconLeft="settings">
          {t("title")}
        </Button>
      }
    >
      <label className="block">
        <span className="flex items-center justify-between text-small font-semibold">
          {t("about")}
          <span className="font-normal text-fg-muted">{bio.length}/160</span>
        </span>
        <textarea
          value={bio}
          maxLength={160}
          onChange={(e) => setBio(e.target.value)}
          className="mt-1.5 min-h-24 w-full rounded-card bg-surface-2 p-3 text-body outline-none ring-inset focus:ring-2 focus:ring-accent"
          placeholder={t("aboutPh")}
        />
      </label>
      <fieldset className="mt-4">
        <legend className="text-small font-semibold">{t("privacy")}</legend>
        <ul className="mt-2 divide-y divide-line rounded-card bg-surface-2">
          {ROWS.map((r) => {
            const disabled = r.needsPublic && !priv.isPublic;
            const id = `priv-${r.key}`;
            return (
              <li key={r.key} className="flex items-center gap-3 p-3">
                <span className="min-w-0 flex-1">
                  <span id={id} className={cn("block text-small font-semibold", disabled && "text-fg-muted")}>
                    {t(`rows.${r.key}`)}
                  </span>
                  <span className="block text-caption text-fg-muted">{t(`rows.${r.hint}`)}</span>
                </span>
                <Switch checked={priv[r.key]} disabled={disabled} labelId={id} onChange={(v) => setPriv({ ...priv, [r.key]: v })} />
              </li>
            );
          })}
        </ul>
      </fieldset>
      {err && (
        <p role="alert" className="mt-3 flex items-start gap-2 rounded-chip bg-danger/10 px-3 py-2.5 text-small text-danger-700">
          <Icon name="info" size={18} className="mt-px shrink-0" />
          {err}
        </p>
      )}
      <Button size="lg" block className="mt-5" onClick={save} loading={busy}>
        {t("save")}
      </Button>
    </Sheet>
  );
}
