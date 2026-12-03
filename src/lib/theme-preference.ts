export const themeStorageKey = "cv_theme";

export const themeLabels = {
  system: "Device settings",
  light: "Light",
  dark: "Dark",
} as const;

export type ThemePreference = keyof typeof themeLabels;

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === "string" && Object.hasOwn(themeLabels, value);
}

// Apply a stored preference before the page paints. CSS handles the system preference.
export const initializeTheme = `try {
  const preference = localStorage.getItem(${JSON.stringify(themeStorageKey)});
  if (${JSON.stringify(Object.keys(themeLabels))}.includes(preference)) {
    document.documentElement.dataset.theme = preference;
  }
} catch {}`;
