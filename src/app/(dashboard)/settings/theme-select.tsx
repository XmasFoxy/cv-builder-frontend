"use client";

import { useTranslation } from "@/components/providers/language-provider";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { isThemePreference, themeLabels } from "@/lib/theme-preference";
import { useThemeStore } from "@/store/use-theme-store";

export function ThemeSelect() {
  const t = useTranslation();
  const preference = useThemeStore((state) => state.preference);
  const setPreference = useThemeStore((state) => state.setPreference);

  return (
    <div className="mx-auto mt-4 w-full max-w-[852px]">
      <label htmlFor="interface-theme" className="block px-3 text-xs text-(--dashboard-muted)">
        {t("Theme")}
      </label>
      <NativeSelect
        id="interface-theme"
        value={preference}
        onChange={(event) => {
          const value = event.currentTarget.value;
          if (isThemePreference(value)) setPreference(value);
        }}
        className="w-full [&>select]:h-12 [&>select]:rounded-none [&>select]:border-(--dashboard-muted)/70 [&>select]:px-3 [&>select]:text-base"
      >
        {Object.entries(themeLabels).map(([value, label]) => (
          <NativeSelectOption key={value} value={value}>{t(label)}</NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
}
