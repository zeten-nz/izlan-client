"use client";

import { useTranslations } from "next-intl";
import { useState, type SyntheticEvent } from "react";
import { Field, FormAlert, PasswordField, SubmitButton } from "@/features/auth/components/fields";
import { StrengthMeter } from "@/features/auth/components/StrengthMeter";
import { EMAIL_RE, USERNAME_RE } from "@/config/auth";
import { SITE } from "@/config/site";
import { apiPost, type FieldErrors } from "@/lib/api";
import { isPasswordValid } from "@/lib/password";
import { Icon } from "@/components/icons/Icon";
import { smallBtn } from "@/features/staff/kit";
import { cn } from "@/lib/cn";

const EMPTY = { firstName: "", lastName: "", username: "", birthYear: "", email: "", password: "", confirmPassword: "" };
const MAX_YEAR = SITE.year - 18;

const rnd = (n: number) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const pick = (set: string, n: number) => Array.from({ length: n }, () => set[rnd(set.length)]);

/** Tasodifiy, parol siyosatiga mos parol (kriptografik tasodifiy, Fisher-Yates bilan aralashtirilgan). */
function generatePassword(): string {
  const chars = [...pick("ABCDEFGHJKLMNPQRSTUVWXYZ", 3), ...pick("abcdefghijkmnpqrstuvwxyz", 6), ...pick("23456789", 3)];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

/** Ustoz qo'shish (U5.2): `/admin/teachers` dagi oynada. `onCreated` — ro'yxatni yangilash uchun. */
export function AddTeacherForm({ onCreated }: { onCreated?: () => void }) {
  const t = useTranslations("staff.admin.teachers.form");
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const [created, setCreated] = useState<{ username: string; email: string; password: string } | null>(null);

  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => {
    setV((s) => ({ ...s, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: "" }));
  };

  async function submit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");
    setCreated(null);
    const next: FieldErrors = {};
    if (v.firstName.trim().length < 2) next.firstName = t("errFirstName");
    if (v.lastName.trim().length < 2) next.lastName = t("errLastName");
    if (!USERNAME_RE.test(v.username.trim().toLowerCase())) next.username = t("errUsername");
    const y = Number(v.birthYear);
    if (!Number.isInteger(y) || y < 1940 || y > MAX_YEAR) next.birthYear = t("errBirthYear", { max: MAX_YEAR });
    if (!EMAIL_RE.test(v.email.trim())) next.email = t("errEmail");
    if (!isPasswordValid(v.password)) next.password = t("errPassword");
    if (!v.confirmPassword || v.confirmPassword !== v.password) next.confirmPassword = t("errConfirm");
    setErrors(next);
    if (Object.keys(next).length) return;

    setPending(true);
    const res = await apiPost<{ teacher: { username: string; email: string } }>("/admin/teachers", { ...v, birthYear: y });
    setPending(false);
    if (res.ok) {
      setCreated({ username: res.data.teacher.username, email: res.data.teacher.email, password: v.password });
      setV(EMPTY);
      onCreated?.();
      return;
    }
    setErrors(res.fieldErrors);
    // Formada maydoni yo'q xato (masalan server yangi talab qo'shsa) jim yo'qolmasin — umumiy xabar sifatida
    const orphan = Object.entries(res.fieldErrors).find(([k]) => !(k in EMPTY));
    setFormError(orphan ? orphan[1] : Object.keys(res.fieldErrors).length ? "" : res.message);
  }

  return (
    <div className="space-y-6">
      {created && (
        <div role="status" className="rounded-card bg-tint-mint p-5 max:rounded-none max:border-[3px] max:border-fg max:shadow-card" data-testid="teacher-created">
          <p className="flex items-center gap-2 text-h2 text-ink-mint">
            <Icon name="check" size={22} />
            {t("created")}
          </p>
          <dl className="mt-3 grid gap-1 font-mono text-small">
            <div>
              <dt className="inline font-bold">{t("username")}: </dt>
              <dd className="inline">{created.username}</dd>
            </div>
            <div>
              <dt className="inline font-bold">{t("email")}: </dt>
              <dd className="inline">{created.email}</dd>
            </div>
            <div>
              <dt className="inline font-bold">{t("createdPassword")}: </dt>
              <dd className="inline">{created.password}</dd>
            </div>
          </dl>
          <p className="mt-3 text-small">
            {t("createdNote")}
          </p>
        </div>
      )}

      <form onSubmit={submit} noValidate className="space-y-5">
        <FormAlert>{formError}</FormAlert>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label={t("firstName")} name="firstName" value={v.firstName} onChange={set("firstName")} error={errors.firstName} autoComplete="off" />
          <Field label={t("lastName")} name="lastName" value={v.lastName} onChange={set("lastName")} error={errors.lastName} autoComplete="off" />
        </div>
        <div className="grid gap-6 sm:grid-cols-[1fr_150px]">
          <Field label={t("username")} name="username" value={v.username} onChange={set("username")} error={errors.username} autoCapitalize="none" spellCheck={false} autoComplete="off" />
          <Field label={t("birthYear")} name="birthYear" type="number" inputMode="numeric" min={1940} max={MAX_YEAR} value={v.birthYear} onChange={set("birthYear")} error={errors.birthYear} autoComplete="off" />
        </div>
        <Field label={t("email")} name="email" type="email" value={v.email} onChange={set("email")} error={errors.email} autoCapitalize="none" spellCheck={false} autoComplete="off" />
        <div>
          <PasswordField label={t("password")} name="password" value={v.password} onChange={set("password")} error={errors.password} autoComplete="new-password" />
          <StrengthMeter password={v.password} />
          <button
            type="button"
            onClick={() => {
              const p = generatePassword();
              setV((s) => ({ ...s, password: p, confirmPassword: p }));
              setErrors((er) => ({ ...er, password: "", confirmPassword: "" }));
            }}
            className={cn(smallBtn, "mt-3")}
          >
            <Icon name="refresh" size={18} />
            {t("generate")}
          </button>
        </div>
        <PasswordField label={t("confirm")} name="confirmPassword" value={v.confirmPassword} onChange={set("confirmPassword")} error={errors.confirmPassword} autoComplete="new-password" />
        <SubmitButton pending={pending}>{t("submit")}</SubmitButton>
      </form>
    </div>
  );
}
