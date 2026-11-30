"use server";

import { gql } from "@apollo/client";
import { refresh } from "next/cache";

import { createApolloClient } from "@/lib/apollo-client";
import type { Viewer } from "@/lib/current-employee";
import { authenticatedRequest, isRejected, withMutationSession } from "@/lib/session";

import { isEmployeeId } from "../employees-url";
import { EMPLOYEE_PROFILE_QUERY, type EmployeeProfile } from "./employee-profile-data";
import { employeeProfileSchema, type EmployeeProfileFields } from "./employee-profile-schema";

const UPDATE_PROFILE = gql`
  mutation UpdateEmployeeProfile($profile: UpdateProfileInput!) {
    updateProfile(profile: $profile) { id }
  }
`;

const UPDATE_ASSIGNMENTS = gql`
  mutation UpdateEmployeeAssignments($user: UpdateUserInput!) {
    updateUser(user: $user) { id }
  }
`;

async function saveWithToken(userId: string, fields: EmployeeProfileFields, token: string) {
  let assignmentsSaved = false;
  try {
    const client = createApolloClient();
    const { data: current } = await client.query<{ user: EmployeeProfile; me: Viewer }>({
      query: EMPLOYEE_PROFILE_QUERY,
      variables: { userId },
      ...authenticatedRequest(token),
    });
    if (!current) return "unavailable";
    if (current.me.role !== "Employee" || current.me.id !== userId) return "forbidden";

    const { first_name, last_name, departmentId, positionId } = fields;
    const { profile, department, position } = current.user;
    if (departmentId !== department?.id || positionId !== position?.id) {
      const { data } = await client.mutate<{ updateUser: { id: string } }>({
        mutation: UPDATE_ASSIGNMENTS,
        variables: { user: { userId, departmentId, positionId, role: current.me.role } },
        ...authenticatedRequest(token),
      });
      if (data?.updateUser?.id !== userId) return "unavailable";
      assignmentsSaved = true;
    }

    if (first_name === profile.first_name && last_name === profile.last_name) return "updated";
    const { data } = await client.mutate<{ updateProfile: { id: string } }>({
      mutation: UPDATE_PROFILE,
      variables: { profile: { userId, first_name, last_name } },
      ...authenticatedRequest(token),
    });
    if (data?.updateProfile?.id === userId) return "updated";
  } catch (error) {
    if (isRejected(error, "unauthorized")) return "expired";
  }
  return assignmentsSaved ? "partial" : "unavailable";
}

export async function saveEmployeeProfile(userId: string, values: EmployeeProfileFields) {
  const fields = employeeProfileSchema.safeParse(values);
  if (!isEmployeeId(userId) || !fields.success) return "invalid";

  const result = await withMutationSession((token) => saveWithToken(userId, fields.data, token));
  if (result === "updated") refresh();
  return result;
}
