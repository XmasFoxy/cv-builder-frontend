export const locales = {
  en: "English",
  fr: "Français",
  de: "Deutsch",
  it: "Italiano",
  pl: "Polski",
  pt: "Português",
  ru: "Русский",
  es: "Español",
  uk: "Українська",
} as const;

export type Locale = keyof typeof locales;
export type MessageTranslations = Readonly<Record<Exclude<Locale, "en">, string>>;
export const defaultLocale: Locale = "en";
export const localeCookie = "cv_locale";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && Object.hasOwn(locales, value);
}

export function resolveLocale(value: unknown): Locale {
  return isLocale(value) ? value : defaultLocale;
}
