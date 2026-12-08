"use server";

import { CombinedGraphQLErrors } from "@apollo/client/errors";
import { headers } from "next/headers";

import { FORGOT_PASSWORD_MUTATION, type ForgotPasswordResponse, type ForgotPasswordVariables } from "@/graphql/auth";
import { createApolloClient } from "@/lib/apollo-client";
import { forgotPasswordSchema, type ForgotPasswordFormValues } from "@/lib/validations/auth";

export async function requestPasswordReset(values: ForgotPasswordFormValues) {
  const input = forgotPasswordSchema.safeParse(values);
  if (!input.success) return "unavailable";

  try {
    const requestOrigin = (await headers()).get("origin");
    if (!requestOrigin) return "unavailable";
    const url = new URL(requestOrigin);
    if (!["http:", "https:"].includes(url.protocol) || url.origin !== requestOrigin) return "unavailable";

    const { data } = await createApolloClient().mutate<ForgotPasswordResponse, ForgotPasswordVariables>({
      mutation: FORGOT_PASSWORD_MUTATION,
      variables: { auth: input.data },
      fetchPolicy: "no-cache",
      context: {
        headers: { origin: url.origin },
        fetchOptions: { cache: "no-store", redirect: "error" },
      },
    });
    return data?.forgotPassword === null ? "complete" : "unavailable";
  } catch (error) {
    // The API uses the same error for an unknown address and a delivery failure.
    if (CombinedGraphQLErrors.is(error) && error.errors.some(({ message }) => message === "failedToSendEmail")) {
      return "complete";
    }
    return "unavailable";
  }
}
