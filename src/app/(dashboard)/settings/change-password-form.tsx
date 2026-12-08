"use client";

import { Eye, EyeOff } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { z } from "zod";

import { useTranslation } from "@/components/providers/language-provider";
import { ResetOnHide } from "@/components/reset-on-hide";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { changePassword } from "./change-password-action";
import {
  changePasswordSchema,
  isPasswordFieldError,
  passwordFieldErrors,
  type ChangePasswordResult,
  type ChangePasswordValues,
  type PasswordFieldName,
} from "./change-password-schema";

const emptyValues: ChangePasswordValues = { oldPassword: "", newPassword: "", confirmPassword: "" };
const fields = [
  { name: "oldPassword", label: "Password", autoComplete: "current-password" },
  { name: "newPassword", label: "New Password", autoComplete: "new-password" },
  { name: "confirmPassword", label: "Confirm Password", autoComplete: "new-password" },
] as const;

export function ChangePasswordForm() {
  return <ResetOnHide><PasswordForm /></ResetOnHide>;
}

function PasswordForm() {
  const t = useTranslation();
  const [values, setValues] = useState(emptyValues);
  const [interaction, setInteraction] = useState<Partial<Record<PasswordFieldName, "edited" | "validated">>>({});
  const [visible, setVisible] = useState<Partial<Record<PasswordFieldName, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<ChangePasswordResult | null>(null);
  const pending = useRef(false);

  const validation = changePasswordSchema.safeParse(values);
  const errors = validation.success ? {} : z.flattenError(validation.error).fieldErrors;
  const fieldError = result && isPasswordFieldError(result) ? passwordFieldErrors[result] : null;
  const status = result === "updated" ? "Password changed successfully." : null;
  const systemError = result === "expired" ? "Your session has expired. Sign in again to change your password."
    : result === "unavailable" || result === "invalid" ? "Could not change your password. Please try again." : null;

  function updateValue(name: PasswordFieldName, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    setInteraction((current) => current[name] ? current : { ...current, [name]: "edited" });
    if (!fieldError || fieldError.field === name ||
        (result === "oldPasswordSameNewPassword" && name === "oldPassword") ||
        (result === "confirmPasswordMismatch" && name === "newPassword")) {
      setResult(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || fieldError || !validation.success) return;

    pending.current = true;
    setSubmitting(true);
    setResult(null);
    try {
      const nextResult = await changePassword(validation.data);
      setResult(nextResult);
      if (nextResult === "updated") {
        setValues(emptyValues);
        setInteraction({});
        setVisible({});
      }
    } catch {
      setResult("unavailable");
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} aria-labelledby="change-password-heading"
      className="mx-auto mt-8 grid w-full max-w-[852px] gap-7 lg:mt-10">
      <h2 id="change-password-heading" className="text-base font-medium">{t("Change password")}</h2>

      {fields.map(({ name, label, autoComplete }) => {
        const id = `settings-${name}`;
        const error = fieldError?.field === name ? fieldError.message : interaction[name] === "validated" && errors[name]?.[0];
        const ToggleIcon = visible[name] ? EyeOff : Eye;

        return (
          <div key={name}>
            <label htmlFor={id} className="sr-only">{t(label)}</label>
            <div className="relative">
              <Input id={id} name={name} type={visible[name] ? "text" : "password"} autoComplete={autoComplete}
                value={values[name]} onChange={(event) => updateValue(name, event.target.value)}
                onBlur={() => setInteraction((current) => current[name] === "edited" ? { ...current, [name]: "validated" } : current)}
                required disabled={submitting} placeholder={t(label)} aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                className="h-12 rounded-none border-(--dashboard-muted)/70 px-3 pr-14 text-base placeholder:text-(--dashboard-muted) hover:border-(--dashboard-text) md:text-base" />
              <Button type="button" variant="ghost" size="icon-lg"
                aria-label={t(`Show ${label.toLowerCase()}`)} aria-controls={id} aria-pressed={Boolean(visible[name])}
                onClick={() => setVisible((current) => ({ ...current, [name]: !current[name] }))}
                className="absolute top-1/2 right-2 size-10 -translate-y-1/2 text-(--dashboard-muted) hover:bg-(--dashboard-hover) hover:text-(--dashboard-text)">
                <ToggleIcon aria-hidden="true" className="size-5" />
              </Button>
            </div>
            {error && <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-destructive">{t(error)}</p>}
          </div>
        );
      })}

      <div className="flex flex-wrap items-center justify-end gap-x-6 gap-y-3">
        {systemError && <p role="alert" className="mr-auto text-sm text-destructive">{t(systemError)}</p>}
        {status && <p role="status" className="mr-auto text-sm text-(--dashboard-text)">{t(status)}</p>}
        <Button type="submit" disabled={!validation.success || Boolean(fieldError) || submitting}
          className="ml-auto h-12 min-w-40 rounded-full bg-[#b51f24] px-8 text-white enabled:hover:bg-[#95191d] disabled:bg-(--dashboard-muted)">
          {t(submitting ? "CHANGING…" : "CHANGE")}
        </Button>
      </div>
    </form>
  );
}
