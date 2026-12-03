"use client";

import { useEffect } from "react";

import { isThemePreference } from "@/lib/theme-preference";
import { useThemeStore } from "@/store/use-theme-store";

export function ThemePreferenceSync() {
  useEffect(() => {
    const preference = document.documentElement.dataset.theme;
    if (isThemePreference(preference)) useThemeStore.setState({ preference });
  }, []);

  return null;
}
