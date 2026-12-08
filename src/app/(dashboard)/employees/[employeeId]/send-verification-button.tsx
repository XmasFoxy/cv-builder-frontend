"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { sendVerificationEmail } from "@/app/verify-email/actions";
import { useTranslation } from "@/components/providers/language-provider";
import { profileVerificationPath } from "@/lib/sign-in-destination";
import { useVerificationNotice } from "@/store/use-verification-notice";

export function SendVerificationButton() {
  const t = useTranslation();
  const router = useRouter();
  const errorId = useId();
  const sending = useRef(false);
  const [pending, setPending] = useState(false);
  const [navigating, startNavigation] = useTransition();
  const [error, setError] = useState("");

  async function send() {
    if (sending.current || navigating) return;
    sending.current = true;
    setPending(true);
    setError("");

    const result = await sendVerificationEmail().catch(() => "unavailable" as const);
    sending.current = false;
    setPending(false);
    if (result === "sent") {
      useVerificationNotice.setState({ sent: true });
      startNavigation(() => router.push(profileVerificationPath));
      return;
    }

    switch (result) {
      case "already-verified":
        router.refresh();
        break;
      case "expired":
        setError("Sign in again to verify your email.");
        break;
      default:
        setError("Failed to send verification email. Please try again.");
    }
  }

  return (
    <div className="flex min-w-0 flex-col items-end gap-2">
      <Button type="button" variant="outline" disabled={pending || navigating} onClick={send}
        aria-describedby={error ? errorId : undefined}
        className="h-12 min-w-40 rounded-full border-(--dashboard-muted) bg-transparent text-(--dashboard-muted) uppercase hover:bg-(--dashboard-active)">
        {t(pending ? "Sending…" : "Verify email")}
      </Button>
      {error && <p id={errorId} role="alert" className="max-w-48 text-right text-sm text-(--dashboard-accent)">{t(error)}</p>}
    </div>
  );
}
