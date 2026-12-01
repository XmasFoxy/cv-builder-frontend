import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { LanguageProvider, LocalizedText } from "@/components/providers/language-provider";
import { getRequestLocale } from "@/lib/i18n/request-locale";

import { changeLanguage } from "./language-action";
import { LanguageSelect } from "./language-select";

const { cookies, get, set } = vi.hoisted(() => ({
  cookies: vi.fn(), get: vi.fn(), set: vi.fn(),
}));
vi.mock("next/headers", () => ({ cookies }));

beforeEach(() => {
  vi.resetAllMocks();
  cookies.mockResolvedValue({ get, set });
});

it("shows all nine languages and saves a selected language with a site-wide cookie", async () => {
  render(<LanguageProvider locale="en"><LanguageSelect /></LanguageProvider>);

  const select = screen.getByRole("combobox", { name: "Language" });
  expect(select).toHaveValue("en");
  expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
    "English", "Français", "Deutsch", "Italiano", "Polski", "Português", "Русский", "Español", "Українська",
  ]);

  await userEvent.selectOptions(select, "uk");
  expect(set).toHaveBeenCalledOnce();
  expect(set).toHaveBeenCalledWith("cv_locale", "uk", expect.objectContaining({
    path: "/", httpOnly: true, sameSite: "lax", maxAge: 365 * 24 * 60 * 60,
  }));
});

it("renders in the saved language, even when the selector is mounted again", async () => {
  get.mockReturnValue({ value: "uk" });
  const locale = await getRequestLocale();
  render(<LanguageProvider locale={locale}>
    <LocalizedText message="Employees" />
    <LanguageSelect />
  </LanguageProvider>);

  expect(screen.getByRole("combobox", { name: "Мова" })).toHaveValue("uk");
  expect(screen.getByText("Співробітники")).toBeVisible();
  expect(document.documentElement.lang).toBe("uk");
});

it("falls back to English and rejects unknown language codes", async () => {
  get.mockReturnValue({ value: "constructor" });
  expect(await getRequestLocale()).toBe("en");
  expect(await changeLanguage("constructor")).toBe(false);
  expect(set).not.toHaveBeenCalled();
});

it("keeps the current language and reports when saving fails", async () => {
  set.mockImplementation(() => { throw new Error("Cookie unavailable"); });
  render(<LanguageProvider locale="es"><LanguageSelect /></LanguageProvider>);

  const select = screen.getByRole("combobox", { name: "Idioma" });
  await userEvent.selectOptions(select, "de");

  expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo guardar el idioma.");
  expect(select).toHaveValue("es");
});
