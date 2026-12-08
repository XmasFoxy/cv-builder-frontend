import { LocalizedText } from "@/components/providers/language-provider";
import type { Metadata } from "next";
import { Suspense } from "react";

import { requireSession } from "@/lib/session";
import { profileVerificationPath, verificationPath } from "@/lib/sign-in-destination";
import { VerificationForm } from "./verification-form";

export const metadata: Metadata = { title: "Email verification | CV Builder" };

export default function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  return (
    <Suspense fallback={<p role="status" className="p-6 text-center"><LocalizedText message="Loading email verification…" /></p>}>
      <AuthenticatedVerification searchParams={searchParams} />
    </Suspense>
  );
}

async function AuthenticatedVerification({ searchParams }: Pick<PageProps<"/verify-email">, "searchParams">) {
  const fromProfile = (await searchParams).from === "profile";
  const verificationHref = fromProfile ? profileVerificationPath : verificationPath;
  await requireSession(verificationHref);
  return <VerificationForm key={verificationHref} fromProfile={fromProfile} />;
}
