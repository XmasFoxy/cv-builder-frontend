"use client";

import { createContext, useContext, useEffect, type ComponentProps, type ReactNode } from "react";

import { defaultLocale, type Locale } from "@/lib/i18n/locales";
import { translate, type MessageValues } from "@/lib/i18n/messages";

const LanguageContext = createContext<Locale>(defaultLocale);

export function LanguageProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <LanguageContext.Provider value={locale}>
      <div className="contents" lang={locale}>{children}</div>
    </LanguageContext.Provider>
  );
}

export function useLocale() {
  return useContext(LanguageContext);
}

export function useTranslation() {
  const locale = useLocale();
  return (message: string, values?: MessageValues) => translate(locale, message, values);
}

export function LocalizedText({ message, values }: { message: string; values?: MessageValues }) {
  return useTranslation()(message, values);
}

export function LocalizedNav({ label, ...props }: ComponentProps<"nav"> & { label: string }) {
  const t = useTranslation();
  return <nav {...props} aria-label={t(label)} />;
}
