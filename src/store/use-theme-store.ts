import { create } from "zustand";

import { themeStorageKey, type ThemePreference } from "@/lib/theme-preference";

export const useThemeStore = create<{
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
}>()((set) => ({
  preference: "system",
  setPreference(preference) {
    document.documentElement.dataset.theme = preference;
    set({ preference });

    try {
      localStorage.setItem(themeStorageKey, preference);
    } catch {
      // The selection still applies when browser storage is unavailable.
    }
  },
}));
