"use client";

import { LocalizedText, useTranslation } from "@/components/providers/language-provider";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { AuthLayout } from "@/components/auth/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useVerificationNotice } from "@/store/use-verification-notice";
import { loginHref, profileVerificationPath, verificationPath } from "@/lib/sign-in-destination";
import { verifyEmail } from "./actions";

const codeLength = 6;
const initialDigits = ["", "", "", "", "", ""];
const errorMessages = {
  invalid: "Invalid verification code.",
  expired: "Verification code has expired.",
  "sign-in": "Your session has expired. Sign in to continue.",
  unavailable: "Something went wrong. Please try again later.",
};

export function VerificationForm({ fromProfile = false }: { fromProfile?: boolean } = {}) {
  const t = useTranslation();
  const router = useRouter();
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const submitting = useRef(false);
  const [emailSent] = useState(() => useVerificationNotice.getState().sent);
  const [digits, setDigits] = useState(initialDigits);
  const [error, setError] = useState("");
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (emailSent) useVerificationNotice.setState({ sent: false });
  }, [emailSent]);

  function updateDigits(index: number, value: string) {
    const typed = value.replace(/\D/g, "");
    if ((value && !typed) || typed.length > codeLength) return;
    const start = typed.length >= codeLength ? 0 : index;
    const chars = typed.slice(0, codeLength - start).split("");

    setDigits((previous) => {
      const next = [...previous];
      next.splice(start, Math.max(chars.length, 1), ...(chars.length ? chars : [""]));
      return next;
    });
    setError("");
    if (chars.length) {
      inputs.current[Math.min(start + chars.length, codeLength - 1)]?.focus();
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    const code = digits.join("");
    if (code.length !== codeLength) {
      setError(code ? "Please enter a valid 6-digit code." : "Verification code is required.");
      inputs.current[digits.indexOf("")]?.focus();
      return;
    }

    setError("");
    setNeedsSignIn(false);
    submitting.current = true;
    setPending(true);
    const result = await verifyEmail(code).catch(() => "unavailable" as const);
    if (result === "success") {
      router.replace(fromProfile ? "/profile" : "/employees");
      return;
    }

    submitting.current = false;
    setPending(false);
    setError(errorMessages[result]);
    setNeedsSignIn(result === "sign-in");
  }

  return (
    <AuthLayout
      title="Email verification"
      description="Enter the verification code we sent to your email."
      className="font-[family-name:var(--font-geist-sans)]"
      onSubmit={onSubmit}
    >
      {emailSent && (
        <p id="verification-sent" role="status" className="rounded-md border border-green-700 bg-green-50 px-4 py-3 text-center text-sm text-green-900 dark:border-green-600 dark:bg-green-950 dark:text-green-100">
          <LocalizedText message="Verification email has been sent" />
        </p>
      )}
      <fieldset aria-describedby={emailSent ? "verification-sent" : undefined} className="flex justify-center gap-2 sm:gap-4">
        <legend className="sr-only"><LocalizedText message="Verification code" /></legend>
        {digits.map((digit, index) => (
          <Input
            key={index}
            ref={(input) => { inputs.current[index] = input; }}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            maxLength={codeLength}
            aria-label={t("Digit {digit} of {total}", { digit: index + 1, total: codeLength })}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "verification-error" : undefined}
            value={digit}
            disabled={pending}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => updateDigits(index, event.target.value)}
            onPaste={(event) => {
              event.preventDefault();
              const pasted = event.clipboardData.getData("text").replace(/\D/g, "");
              if (pasted) updateDigits(index, pasted);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft" || (event.key === "Backspace" && !digit)) {
                event.preventDefault();
                inputs.current[index - 1]?.focus();
              }
              if (event.key === "ArrowRight") {
                event.preventDefault();
                inputs.current[index + 1]?.focus();
              }
            }}
            className="h-10 w-9 rounded-none border-[#aaa] p-0 text-center text-xl focus-visible:border-[#b51f24] focus-visible:ring-[#b51f24]/40 aria-invalid:border-[#b51f24] sm:size-12 md:text-2xl dark:border-muted-foreground dark:focus-visible:border-destructive dark:focus-visible:ring-destructive/40 dark:aria-invalid:border-destructive"
          />
        ))}
      </fieldset>
      {error && (
        <p id="verification-error" role="alert" className="text-center text-sm text-[#b51f24] dark:text-destructive">
          {t(error)}
        </p>
      )}
      {needsSignIn && (
        <Link className="self-center text-sm underline" href={loginHref(fromProfile ? profileVerificationPath : verificationPath)}><LocalizedText message="SIGN IN" /></Link>
      )}
      <div className="mt-4 flex flex-col items-center gap-5">
        <Button type="submit" disabled={pending}
          className="h-12 min-w-40 rounded-full bg-[#c42529] text-white shadow-sm hover:bg-[#a91e22] focus-visible:ring-[#b51f24]/45 dark:focus-visible:ring-destructive">
          {t(pending ? "CONFIRMING…" : "CONFIRM")}
        </Button>
        <Link href="/employees" className="rounded text-sm font-medium text-[#626262] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 dark:text-muted-foreground">
          <LocalizedText message="LATER" />
        </Link>
      </div>
    </AuthLayout>
  );
}
