import type { Metadata } from "next";
import { Suspense } from "react";

import { requireSession, verificationPath } from "@/lib/session";
import { VerificationForm } from "./verification-form";

export const metadata: Metadata = { title: "Email verification | CV Builder" };

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<p role="status" className="p-6 text-center">Loading email verification…</p>}>
      <AuthenticatedVerification />
    </Suspense>
  );
}

async function AuthenticatedVerification() {
  await requireSession(verificationPath);
  return <VerificationForm />;
}
