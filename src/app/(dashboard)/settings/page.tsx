import { requireSession } from "@/lib/session";
import { settingsPath } from "@/lib/sign-in-destination";

import { ChangePasswordForm } from "./change-password-form";

export default async function SettingsPage() {
  await requireSession(settingsPath);

  return (
    <section data-settings-page>
      <h1 className="text-xl font-medium">Settings</h1>
      <ChangePasswordForm />
    </section>
  );
}
