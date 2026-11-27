"use server";

import { gql } from "@apollo/client";
import { CombinedGraphQLErrors } from "@apollo/client/errors";

import { createApolloClient } from "@/lib/apollo-client";
import { authenticatedRequest, isRejected, withMutationSession } from "@/lib/session";

import {
  changePasswordSchema,
  isPasswordFieldError,
  type ChangePasswordResult,
  type ChangePasswordValues,
} from "./change-password-schema";

const CHANGE_PASSWORD = gql`
  mutation ChangePassword($args: ChangePasswordInput!) {
    changePassword(args: $args) { id }
  }
`;

export async function changePassword(values: ChangePasswordValues): Promise<ChangePasswordResult> {
  const input = changePasswordSchema.safeParse(values);
  if (!input.success) return "invalid";

  return withMutationSession(async (token): Promise<ChangePasswordResult> => {
    try {
      const { data } = await createApolloClient().mutate<
        { changePassword: { id: string } }, { args: ChangePasswordValues }
      >({
        mutation: CHANGE_PASSWORD,
        variables: { args: input.data },
        ...authenticatedRequest(token),
      });
      return data?.changePassword?.id ? "updated" : "unavailable";
    } catch (error) {
      if (CombinedGraphQLErrors.is(error)) {
        const fieldError = error.errors.map(({ message }) => message).find(isPasswordFieldError);
        if (fieldError) return fieldError;
      }
      return isRejected(error, "unauthorized") ? "expired" : "unavailable";
    }
  });
}
