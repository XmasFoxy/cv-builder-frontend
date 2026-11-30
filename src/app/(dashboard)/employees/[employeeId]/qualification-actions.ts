"use server";

import { gql } from "@apollo/client";
import { refresh } from "next/cache";
import { z } from "zod";

import { createApolloClient } from "@/lib/apollo-client";
import { readViewer } from "@/lib/current-employee";
import { authenticatedRequest, isRejected, withMutationSession } from "@/lib/session";

import { isEmployeeId } from "../employees-url";
import { languageProficiencies, skillMasteryLabels } from "./qualification-levels";

const name = z.string().refine((value) => value.trim().length > 0);
const changeSchema = z.union([
  z.object({
    action: z.enum(["add", "update"]), name, level: z.string(),
    categoryId: z.string().refine(isEmployeeId).nullish(),
  }),
  z.object({ action: z.literal("remove"), names: z.array(name).min(1) }),
]);

export type QualificationKind = "skill" | "language";
export type QualificationChange = z.infer<typeof changeSchema>;

const mutations = {
  skill: {
    add: gql`mutation AddProfileSkill($input: AddProfileSkillInput!) { profile: addProfileSkill(skill: $input) { id } }`,
    update: gql`mutation UpdateProfileSkill($input: UpdateProfileSkillInput!) { profile: updateProfileSkill(skill: $input) { id } }`,
    remove: gql`mutation DeleteProfileSkill($input: DeleteProfileSkillInput!) { profile: deleteProfileSkill(skill: $input) { id } }`,
  },
  language: {
    add: gql`mutation AddProfileLanguage($input: AddProfileLanguageInput!) { profile: addProfileLanguage(language: $input) { id } }`,
    update: gql`mutation UpdateProfileLanguage($input: UpdateProfileLanguageInput!) { profile: updateProfileLanguage(language: $input) { id } }`,
    remove: gql`mutation DeleteProfileLanguage($input: DeleteProfileLanguageInput!) { profile: deleteProfileLanguage(language: $input) { id } }`,
  },
};

export async function changeQualification(userId: string, kind: QualificationKind, input: QualificationChange) {
  const parsed = changeSchema.safeParse(input);
  if (!isEmployeeId(userId) || (kind !== "skill" && kind !== "language") || !parsed.success) return "invalid";

  const change = parsed.data;
  const levels: readonly string[] = kind === "skill" ? Object.keys(skillMasteryLabels) : languageProficiencies;
  if (change.action !== "remove" && !levels.includes(change.level)) return "invalid";
  if (kind === "skill" && change.action === "add" && !change.categoryId) return "invalid";

  let variables;
  if (change.action === "remove") {
    variables = { userId, name: [...new Set(change.names)] };
  } else if (kind === "skill") {
    variables = { userId, name: change.name, categoryId: change.categoryId ?? null, mastery: change.level };
  } else {
    variables = { userId, name: change.name, proficiency: change.level };
  }

  const result = await withMutationSession(async (token) => {
    try {
      const viewer = await readViewer(token);
      if (viewer?.role !== "Employee" || viewer.id !== userId) return "forbidden";
      const { data } = await createApolloClient().mutate<{ profile: { id: string } }>({
        mutation: mutations[kind][change.action],
        variables: { input: variables },
        ...authenticatedRequest(token),
      });
      return data?.profile?.id === userId ? "saved" : "unavailable";
    } catch (error) {
      if (isRejected(error, "unauthorized")) return "expired";
      if (isRejected(error, "notOwnProfile")) return "forbidden";
      if (isRejected(error, `${kind}HasBeenAdded`)) return "duplicate";
      if (isRejected(error, kind === "skill" ? "profileSkillNotFound" : "profileLanguageNotFound")) return "missing";
      return "unavailable";
    }
  });

  if (result === "saved") refresh();
  return result;
}
