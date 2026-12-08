"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";

import { SEND_VERIFICATION_MUTATION, VERIFY_MAIL_MUTATION } from "@/graphql/auth";
import { createApolloClient } from "@/lib/apollo-client";
import { readViewer } from "@/lib/current-employee";
import { authenticatedRequest, isRejected, withMutationSession } from "@/lib/session";

type VerificationResult = "success" | "invalid" | "expired" | "unavailable";
type SendResult = "sent" | "already-verified" | "expired" | "unavailable";

async function confirmWithToken(otp: string, token: string): Promise<VerificationResult | "code-expired"> {
  try {
    const { data } = await createApolloClient().mutate<{ verifyMail: null }, { mail: { otp: string } }>({
      mutation: VERIFY_MAIL_MUTATION,
      variables: { mail: { otp } },
      ...authenticatedRequest(token),
    });
    return data?.verifyMail === null ? "success" : "unavailable";
  } catch (error) {
    if (isRejected(error, "unauthorized")) return "expired";
    if (isRejected(error, "otpExpired")) return "code-expired";
    if (isRejected(error, "mailNotFound")) return "invalid";
    return "unavailable";
  }
}

export async function verifyEmail(otp: string): Promise<VerificationResult | "sign-in"> {
  if (typeof otp !== "string" || !/^\d{6}$/.test(otp)) return "invalid";

  try {
    const result = await withMutationSession((token) => confirmWithToken(otp, token));
    if (result === "expired") return "sign-in";
    if (result === "success") refresh();
    return result === "code-expired" ? "expired" : result;
  } catch {
    return "unavailable";
  }
}

export async function sendVerificationEmail(): Promise<SendResult> {
  try {
    const origin = (await headers()).get("origin");
    if (!origin) return "unavailable";
    const url = new URL(origin);
    if (!["http:", "https:"].includes(url.protocol) || url.origin !== origin) return "unavailable";

    return await withMutationSession(async (token): Promise<SendResult> => {
      const request = authenticatedRequest(token, 20_000);
      try {
        const viewer = await readViewer(token);
        if (!viewer?.email) return "unavailable";
        if (viewer.is_verified) return "already-verified";
        const { data } = await createApolloClient().mutate<{ sendVerification: null }, { email: string }>({
          mutation: SEND_VERIFICATION_MUTATION,
          variables: { email: viewer.email },
          ...request,
          context: { ...request.context, headers: { ...request.context.headers, origin } },
        });
        return data?.sendVerification === null ? "sent" : "unavailable";
      } catch (error) {
        if (isRejected(error, "unauthorized")) return "expired";
        if (isRejected(error, "emailAlreadyVerified")) return "already-verified";
        return "unavailable";
      }
    });
  } catch {
    return "unavailable";
  }
}
