"use client";

import { LocalizedText, useTranslation } from "@/components/providers/language-provider";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { saveEmployeeProfile } from "./employee-profile-actions";
import type { EmployeeProfile, ProfileOptions } from "./employee-profile-data";
import { employeeProfileSchema, type EmployeeProfileFields } from "./employee-profile-schema";
import { SendVerificationButton } from "./send-verification-button";

const nameFields = [
  { name: "first_name", label: "First Name" },
  { name: "last_name", label: "Last Name" },
] as const;

const noticeDuration = 5_000;

export function EmployeeProfileForm({ employee, options, canVerifyEmail }: {
  employee: EmployeeProfile;
  options: ProfileOptions;
  canVerifyEmail: boolean;
}) {
  const fieldPrefix = useId();
  const t = useTranslation();
  const [error, setError] = useState("");
  const [savedUntil, setSavedUntil] = useState<number | null>(null);
  const { formState: { errors, isDirty, isSubmitting, isValid }, handleSubmit, register, reset } = useForm<EmployeeProfileFields>({
    defaultValues: {
      first_name: employee.profile.first_name ?? "",
      last_name: employee.profile.last_name ?? "",
      departmentId: employee.department?.id ?? "",
      positionId: employee.position?.id ?? "",
    },
    resolver: zodResolver(employeeProfileSchema),
    mode: "all",
  });

  const assignments = [
    { name: "departmentId", label: "Department", choices: options.departments },
    { name: "positionId", label: "Position", choices: options.positions },
  ] as const;

  useEffect(() => {
    if (savedUntil === null) return;
    const timeout = window.setTimeout(() => setSavedUntil(null), Math.max(0, savedUntil - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [savedUntil]);

  async function save(values: EmployeeProfileFields) {
    setError("");
    setSavedUntil(null);
    const result = await saveEmployeeProfile(employee.id, values).catch(() => "unavailable");
    if (result === "updated") {
      reset(values);
      setSavedUntil(Date.now() + noticeDuration);
    } else if (result === "partial") {
      setError("Department and position were saved. Try again to save your name.");
    } else {
      setError(result === "expired" ? "Sign in again to update your profile." : "Failed to update profile. Please try again.");
    }
  }

  return (
    <form className="mt-12" noValidate onSubmit={(event) => void handleSubmit(save)(event)} aria-busy={isSubmitting}>
      <fieldset disabled={isSubmitting} className="grid gap-x-8 gap-y-5 @md:grid-cols-2">
        <legend className="sr-only"><LocalizedText message="Profile information" /></legend>
        {nameFields.map(({ name, label }) => {
          const id = `${fieldPrefix}-${name}`;
          const error = errors[name]?.message;
          return (
            <div key={name} className="min-w-0">
              <label htmlFor={id} className="block px-4 text-xs text-(--dashboard-muted)">{t(label)}</label>
              <Input {...register(name)} id={id} required aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined} className="h-12 rounded-none border-(--dashboard-divider) px-3" />
              {error && <p id={`${id}-error`} className="mt-1 text-xs text-(--dashboard-accent)">{t(error)}</p>}
            </div>
          );
        })}
        {assignments.map(({ name, label, choices }) => {
          const id = `${fieldPrefix}-${name}`;
          const error = errors[name]?.message;
          return (
            <div key={name} className="min-w-0">
              <label htmlFor={id} className="block px-4 text-xs text-(--dashboard-muted)">{t(label)}</label>
              <NativeSelect {...register(name)} id={id} required aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                className="w-full [&>select]:h-12 [&>select]:rounded-none [&>select]:border-(--dashboard-divider) [&>select]:pl-3">
                <NativeSelectOption value="">{t(name === "departmentId" ? "Select department" : "Select position")}</NativeSelectOption>
                {choices.map((item) => <NativeSelectOption key={item.id} value={item.id}>{item.name}</NativeSelectOption>)}
              </NativeSelect>
              {error && <p id={`${id}-error`} className="mt-1 text-xs text-(--dashboard-accent)">{t(error)}</p>}
            </div>
          );
        })}
      </fieldset>
      <div role="status" className="fixed inset-e-5 top-5 z-50 w-80 max-w-[calc(100vw-2.5rem)]">
        {savedUntil !== null && (
          <div className="flex min-h-14 items-center justify-between gap-3 rounded-lg border border-green-600 bg-green-100 px-4 py-2 font-semibold text-green-950 shadow-sm dark:border-green-500 dark:bg-green-950 dark:text-green-100">
            <LocalizedText message="Profile updated" />
            <Button type="button" size="icon" variant="ghost" aria-label={t("Close")} onClick={() => setSavedUntil(null)}
              className="size-8 shrink-0 hover:bg-green-200 dark:hover:bg-green-900">
              <X aria-hidden="true" className="size-4" />
            </Button>
          </div>
        )}
      </div>
      <div className="mt-8 flex flex-wrap items-start justify-end gap-x-6 gap-y-3">
        {error && <p role="alert" className="text-sm text-(--dashboard-accent)">{t(error)}</p>}
        {canVerifyEmail && <SendVerificationButton />}
        <Button type="submit" disabled={!isDirty || !isValid || isSubmitting}
          className="h-12 min-w-40 rounded-full bg-[#b51f24] text-white uppercase hover:bg-[#95191d]">
          {t(isSubmitting ? "Updating…" : "Update")}
        </Button>
      </div>
    </form>
  );
}
