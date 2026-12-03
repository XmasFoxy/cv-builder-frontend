import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { LanguageProvider } from "@/components/providers/language-provider";
import { ThemePreferenceSync } from "@/components/providers/theme-preference-sync";
import { initializeTheme, themeStorageKey } from "@/lib/theme-preference";
import { useThemeStore } from "@/store/use-theme-store";

import { ThemeSelect } from "./theme-select";

function resetTheme() {
  delete document.documentElement.dataset.theme;
  useThemeStore.setState({ preference: "system" });
}

beforeEach(() => {
  resetTheme();
  localStorage.clear();
});

it("defaults to the device theme and applies all three settings", async () => {
  render(<ThemeSelect />);
  const select = screen.getByRole("combobox", { name: "Theme" });
  expect(select).toHaveValue("system");
  expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
    "Device settings", "Light", "Dark",
  ]);

  const user = userEvent.setup();
  for (const preference of ["dark", "light", "system"]) {
    await user.selectOptions(select, preference);
    expect(select).toHaveValue(preference);
    expect(document.documentElement).toHaveAttribute("data-theme", preference);
    expect(localStorage.getItem(themeStorageKey)).toBe(preference);
  }
});

it("applies the stored theme before the settings mount and restores the selected option", () => {
  localStorage.setItem(themeStorageKey, "dark");
  window.eval(initializeTheme);
  expect(document.documentElement).toHaveAttribute("data-theme", "dark");

  render(<LanguageProvider locale="ru">
    <ThemePreferenceSync />
    <ThemeSelect />
  </LanguageProvider>);

  expect(screen.getByRole("combobox", { name: "Тема" })).toHaveValue("dark");
  expect(screen.getByRole("option", { name: "Тёмная" })).toHaveProperty("selected", true);
});

it("uses the system default for an unsupported stored preference", () => {
  localStorage.setItem(themeStorageKey, "constructor");
  window.eval(initializeTheme);
  render(<><ThemePreferenceSync /><ThemeSelect /></>);

  expect(document.documentElement).not.toHaveAttribute("data-theme");
  expect(screen.getByRole("combobox", { name: "Theme" })).toHaveValue("system");
});

it("still applies the theme for the current page when storage is unavailable", async () => {
  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("Storage unavailable");
  });
  try {
    render(<ThemeSelect />);
    const select = screen.getByRole("combobox", { name: "Theme" });
    await userEvent.selectOptions(select, "dark");

    expect(select).toHaveValue("dark");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  } finally {
    setItem.mockRestore();
  }
});
