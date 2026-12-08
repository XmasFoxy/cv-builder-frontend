"use client";

import { LocalizedText } from "@/components/providers/language-provider";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { AuthField } from "@/components/auth/auth-field";
import { AuthActions, AuthLayout } from "@/components/auth/auth-layout";
import { forgotPasswordSchema, type ForgotPasswordFormValues } from "@/lib/validations/auth";
import { requestPasswordReset } from "./actions";

export default function ForgotPasswordPage() {
  const [status, setStatus] = useState<"idle" | "complete" | "error">("idle");
  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<ForgotPasswordFormValues>({
      resolver: zodResolver(forgotPasswordSchema),
      defaultValues: { email: "" },
      mode: "onBlur",
    });

  async function onSubmit(auth: ForgotPasswordFormValues) {
    setStatus("idle");
    const result = await requestPasswordReset(auth).catch(() => "unavailable" as const);
    setStatus(result === "complete" ? "complete" : "error");
  }

  return (
    <AuthLayout
      title="Forgot password"
      description="We will send you an email with further instructions."
      onSubmit={handleSubmit(onSubmit)}
    >
      <AuthField
        id="recovery-email"
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="example@email.com"
        visibleLabel
        registration={register("email", { onChange: () => setStatus("idle") })}
        error={errors.email?.message}
        disabled={isSubmitting}
      />

      {status === "complete" && (
        <p role="status" className="text-center text-sm">
          <LocalizedText message="If an account exists for this email, you’ll receive password reset instructions." />
        </p>
      )}
      {status === "error" && (
        <p role="alert" className="text-center text-sm text-[#cf3033] dark:text-destructive">
          <LocalizedText message="Something went wrong. Please try again later." />
        </p>
      )}

      <AuthActions
        disabled={isSubmitting}
        submitLabel={isSubmitting ? "SENDING..." : "RESET PASSWORD"}
        linkHref="/login"
        linkLabel="CANCEL"
      />
    </AuthLayout>
  );
}
