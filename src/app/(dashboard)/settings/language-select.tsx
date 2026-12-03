"use client";

import { useState, useTransition } from "react";

import { useLocale, useTranslation } from "@/components/providers/language-provider";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { locales } from "@/lib/i18n/locales";

import { changeLanguage } from "./language-action";

export function LanguageSelect() {
  const locale = useLocale();
  const t = useTranslation();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  return (
    <div className="mx-auto mt-5 w-full max-w-[852px]">
      <label htmlFor="interface-language" className="block px-3 text-xs text-(--dashboard-muted)">
        {t("Language")}
      </label>
      <NativeSelect
        id="interface-language"
        value={locale}
        disabled={pending}
        aria-busy={pending}
        aria-describedby={failed ? "interface-language-error" : undefined}
        onChange={(event) => {
          const value = event.currentTarget.value;
          setFailed(false);
          startTransition(async () => {
            try {
              setFailed(!await changeLanguage(value));
            } catch {
              setFailed(true);
            }
          });
        }}
        className="w-full [&>select]:h-12 [&>select]:rounded-none [&>select]:border-(--dashboard-muted)/70 [&>select]:px-3 [&>select]:text-base"
      >
        {Object.entries(locales).map(([code, name]) => (
          <NativeSelectOption key={code} value={code} lang={code}>{name}</NativeSelectOption>
        ))}
      </NativeSelect>
      {failed && <p id="interface-language-error" role="alert" className="mt-2 text-sm text-destructive">
        {t("Could not save the language. Please try again.")}
      </p>}
    </div>
  );
}
