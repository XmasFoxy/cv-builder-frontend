"use server";

import { gql } from "@apollo/client";
import { refresh } from "next/cache";
import { createApolloClient } from "@/lib/apollo-client";
import { readViewer } from "@/lib/current-employee";
import { authenticatedRequest, isRejected, withMutationSession } from "@/lib/session";
import { isEmployeeId } from "../employees-url";
import { hasAvatarSignature, maxAvatarUploadSize, validateAvatarFile } from "./employee-avatar-file";

const UPLOAD_AVATAR = gql`
  mutation UploadEmployeeAvatar($avatar: UploadAvatarInput!) {
    uploadAvatar(avatar: $avatar)
  }
`;

export async function uploadEmployeeAvatar(userId: string, form: FormData) {
  if (typeof userId !== "string" || !isEmployeeId(userId) || !(form instanceof FormData)) return "forbidden";
  const file = form.get("avatar");
  if (!(file instanceof File)) return "invalidImage";

  const validation = validateAvatarFile(file);
  if (validation.error) return validation.error;
  if (file.size > maxAvatarUploadSize) return "tooLarge";
  const { type } = validation;
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!hasAvatarSignature(bytes, type)) return "invalidImage";

  const result = await withMutationSession(async (token) => {
    try {
      const viewer = await readViewer(token);
      if (viewer?.role !== "Employee" || viewer.id !== userId) return "forbidden";

      const encoded = bytes.toString("base64");
      const { data } = await createApolloClient().mutate<{ uploadAvatar: string }>({
        mutation: UPLOAD_AVATAR,
        variables: { avatar: { userId, base64: `data:${type};base64,${encoded}`, size: file.size, type } },
        ...authenticatedRequest(token, 15_000),
      });
      return data?.uploadAvatar ? { avatar: data.uploadAvatar } : "unavailable";
    } catch (error) {
      if (isRejected(error, "unauthorized")) return "expired";
      if (isRejected(error, "notOwnProfile")) return "forbidden";
      if (isRejected(error, "avatarTooLarge")) return "tooLarge";
      if (isRejected(error, "invalidAvatarImage")) return "invalidImage";
      return "unavailable";
    }
  });

  if (typeof result === "object") refresh();
  return result;
}
