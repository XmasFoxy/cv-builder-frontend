import { Suspense } from "react";

import { requireSession } from "@/lib/session";
import { settingsPath } from "@/lib/sign-in-destination";
import { LocalizedText } from "@/components/providers/language-provider";

import { ChangePasswordForm } from "./change-password-form";
import { LanguageSelect } from "./language-select";
import { ThemeSelect } from "./theme-select";

export default function SettingsPage() {
  return (
    <section data-settings-page>
      <h1 className="text-xl font-medium"><LocalizedText message="Settings" /></h1>
      <Suspense fallback={<LocalizedText message="Loading…" />}>
        <SettingsContent />
      </Suspense>
    </section>
  );
}

async function SettingsContent() {
  await requireSession(settingsPath);

  return (
    <>
      <ThemeSelect />
      <LanguageSelect />
      <ChangePasswordForm />
    </>
  );
}
