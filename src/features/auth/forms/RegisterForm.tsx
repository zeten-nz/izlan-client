"use client";

import { useTranslations } from "next-intl";
import { useState, type SyntheticEvent } from "react";
import { AuthFrame, TextLink } from "@/features/auth/components/AuthFrame";
import { Field, FieldError, FormAlert, PasswordField, SubmitButton } from "@/features/auth/components/fields";
import { OtpInput } from "@/features/auth/components/OtpInput";
import { ResendCode } from "@/features/auth/components/ResendCode";
import { StrengthMeter } from "@/features/auth/components/StrengthMeter";
import { AUTH_REDIRECT, BIRTH_YEAR_MAX, BIRTH_YEAR_MIN, EMAIL_RE, USERNAME_RE } from "@/config/auth";
import { ROUTES } from "@/config/routes";
import { apiPost, type FieldErrors } from "@/lib/api";
import { isPasswordValid } from "@/lib/password";

type Values = {
  firstName: string;
  lastName: string;
  username: string;
  birthYear: string;
  email: string;
  password: string;
  confirmPassword: string;
};
const EMPTY: Values = { firstName: "", lastName: "", username: "", birthYear: "", email: "", password: "", confirmPassword: "" };

type T = ReturnType<typeof useTranslations<"auth">>;

function validate(v: Values, t: T): FieldErrors {
  const e: FieldErrors = {};
  if (v.firstName.trim().length < 2) e.firstName = t("err.firstName");
  if (v.lastName.trim().length < 2) e.lastName = t("err.lastName");
  if (!USERNAME_RE.test(v.username.trim().toLowerCase()))
    e.username = t("err.username");
  const y = Number(v.birthYear);
  if (!Number.isInteger(y) || y < BIRTH_YEAR_MIN || y > BIRTH_YEAR_MAX)
    e.birthYear = t("err.birthYear", { min: BIRTH_YEAR_MIN, max: BIRTH_YEAR_MAX });
  if (!EMAIL_RE.test(v.email.trim())) e.email = t("err.email");
  if (!isPasswordValid(v.password)) e.password = t("err.weak");
  if (v.confirmPassword !== v.password || !v.confirmPassword) e.confirmPassword = t("err.mismatch");
  return e;
}

export function RegisterForm() {
  const t = useTranslations("auth");
  const [step, setStep] = useState<"form" | "code">("form");
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(60);
  const [code, setCode] = useState("");
  // Rozilik oldindan belgilanmaydi (aniq, ixtiyoriy harakat) — server ham acceptTerms=true talab qiladi
  const [accepted, setAccepted] = useState(false);

  const set = (k: keyof Values) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: "" }));
  };

  async function onSubmitForm(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const next = validate(values, t);
    if (!accepted) next.acceptTerms = t("err.consent");
    setErrors(next);
    setFormError("");
    if (Object.keys(next).length) return;

    setPending(true);
    const res = await apiPost<{ email: string; resendInSeconds: number }>("/auth/register", {
      ...values,
      birthYear: Number(values.birthYear),
      acceptTerms: accepted,
    });
    setPending(false);
    if (res.ok) {
      setValues((v) => ({ ...v, email: res.data.email }));
      setResendSeconds(res.data.resendInSeconds);
      setCode("");
      setErrors({});
      setStep("code");
      return;
    }
    // Kod allaqachon yuborilgan bo'lsa (kutish vaqti), foydalanuvchini kod bosqichiga o'tkazamiz.
    if (res.status === 429 && res.retryAfterSeconds) {
      setResendSeconds(res.retryAfterSeconds);
      setStep("code");
      return;
    }
    setErrors(res.fieldErrors);
    setFormError(Object.keys(res.fieldErrors).length ? "" : res.message);
  }

  async function verify(finalCode: string) {
    if (pending) return;
    setPending(true);
    setFormError("");
    const res = await apiPost("/auth/register/verify", { email: values.email, code: finalCode });
    if (res.ok) {
      window.location.assign(AUTH_REDIRECT);
      return;
    }
    setPending(false);
    setErrors({ code: res.fieldErrors.code ?? "" });
    if (!res.fieldErrors.code) setFormError(res.message);
  }

  async function resend(): Promise<number | null> {
    setFormError("");
    const res = await apiPost<{ resendInSeconds: number }>("/auth/register/resend", { email: values.email });
    if (res.ok) {
      setCode("");
      setErrors({});
      return res.data.resendInSeconds;
    }
    setFormError(res.message);
    return res.retryAfterSeconds ?? null;
  }

  if (step === "code") {
    return (
      <AuthFrame
        sticker={t("register.codeSticker")}
        title={
          <>
            {t("register.codeT1")}
            <br />
            <span className="serif-i normal-case">{t("register.codeT2")}</span>
          </>
        }
        lead={
          <>{t.rich("register.codeLead", { email: values.email, b: (ch) => <b className="break-all">{ch}</b> })}</>
        }
        footer={
          <button
            type="button"
            onClick={() => {
              setStep("form");
              setErrors({});
              setFormError("");
            }}
            className="font-bold underline decoration-[3px] underline-offset-4 hover:bg-acid"
          >
            {t("register.change")}
          </button>
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (code.length === 6) void verify(code);
            else setErrors({ code: t("err.code") });
          }}
          className="space-y-6"
        >
          <FormAlert>{formError}</FormAlert>
          <div>
            <OtpInput
              value={code}
              onChange={(v) => {
                setCode(v);
                if (errors.code) setErrors({});
              }}
              onComplete={(v) => void verify(v)}
              error={!!errors.code}
              disabled={pending}
              autoFocus
            />
            <FieldError>{errors.code}</FieldError>
          </div>
          <SubmitButton pending={pending}>{t("register.verify")}</SubmitButton>
          <ResendCode initialSeconds={resendSeconds} onResend={resend} />
        </form>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame
      sticker={t("register.sticker")}
      title={
        <>
          {t("register.title")}
          <span className="text-tomato">.</span>
        </>
      }
      lead={t("register.lead")}
      footer={
        <p>
          {t("register.hasAccount")} <TextLink href={ROUTES.login}>{t("register.logIn")}</TextLink>
        </p>
      }
    >
      <form onSubmit={onSubmitForm} noValidate className="space-y-6">
        <FormAlert>{formError}</FormAlert>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label={t("register.firstName")} name="firstName" autoComplete="given-name" value={values.firstName} onChange={set("firstName")} error={errors.firstName} autoFocus />
          <Field label={t("register.lastName")} name="lastName" autoComplete="family-name" value={values.lastName} onChange={set("lastName")} error={errors.lastName} />
        </div>
        <div className="grid gap-6 sm:grid-cols-[1fr_150px]">
          <Field
            label={t("register.username")}
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={values.username}
            onChange={set("username")}
            error={errors.username}
            hint={t("register.usernameHint")}
          />
          <Field
            label={t("register.birthYear")}
            name="birthYear"
            type="number"
            inputMode="numeric"
            autoComplete="bday-year"
            min={BIRTH_YEAR_MIN}
            max={BIRTH_YEAR_MAX}
            placeholder="2008"
            value={values.birthYear}
            onChange={set("birthYear")}
            error={errors.birthYear}
          />
        </div>
        <Field label={t("register.email")} name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} value={values.email} onChange={set("email")} error={errors.email} />
        <div>
          <PasswordField label={t("register.password")} name="password" autoComplete="new-password" value={values.password} onChange={set("password")} error={errors.password} />
          <StrengthMeter password={values.password} />
        </div>
        <PasswordField label={t("register.confirm")} name="confirmPassword" autoComplete="new-password" value={values.confirmPassword} onChange={set("confirmPassword")} error={errors.confirmPassword} />
        <div>
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              name="acceptTerms"
              checked={accepted}
              onChange={(e) => {
                setAccepted(e.target.checked);
                if (errors.acceptTerms) setErrors((er) => ({ ...er, acceptTerms: "" }));
              }}
              aria-invalid={!!errors.acceptTerms}
              aria-describedby={errors.acceptTerms ? "acceptTerms-error" : undefined}
              className="mt-0.5 size-6 shrink-0 accent-ink"
            />
            <span className="leading-snug">
              {t("register.consentHead") && <>{t("register.consentHead")} </>}
              <a href="/oferta" target="_blank" rel="noopener" className="font-semibold underline decoration-[2px] underline-offset-2 hover:bg-acid">
                {t("register.offer")}
              </a>{" "}
              {t("register.and")}{" "}
              <a href="/maxfiylik" target="_blank" rel="noopener" className="font-semibold underline decoration-[2px] underline-offset-2 hover:bg-acid">
                {t("register.privacy")}
              </a>{" "}
              {t("register.consentTail")}
            </span>
          </label>
          <FieldError id="acceptTerms-error">{errors.acceptTerms}</FieldError>
        </div>
        <SubmitButton pending={pending}>{t("register.send")}</SubmitButton>
      </form>
    </AuthFrame>
  );
}
