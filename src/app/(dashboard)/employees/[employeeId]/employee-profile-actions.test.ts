import { beforeEach, expect, it, vi } from "vitest";

import { saveEmployeeProfile } from "./employee-profile-actions";

const { query, mutate, refresh } = vi.hoisted(() => ({ query: vi.fn(), mutate: vi.fn(), refresh: vi.fn() }));
vi.mock("next/cache", () => ({ refresh }));
vi.mock("@/lib/apollo-client", () => ({ createApolloClient: () => ({ query, mutate }) }));
vi.mock("@/lib/session", () => ({
  authenticatedRequest: () => ({}),
  isRejected: vi.fn(),
  withMutationSession: (submit: (token: string) => Promise<unknown>) => submit("employee-token"),
}));

const values = { first_name: "Ada", last_name: "Lovelace", departmentId: "5", positionId: "6" };

function currentProfile(departmentId = "3", positionId = "4", viewerId = "17") {
  return {
    data: {
      me: { id: viewerId, role: "Employee" },
      user: {
        profile: { first_name: "Ada", last_name: "Lovelace" },
        department: { id: departmentId },
        position: { id: positionId },
      },
    },
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  query.mockResolvedValue(currentProfile());
});

it("saves department and position through updateUser and preserves the employee role", async () => {
  mutate.mockResolvedValue({ data: { updateUser: { id: "17" } } });

  expect(await saveEmployeeProfile("17", values)).toBe("updated");

  expect(mutate).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    variables: { user: { userId: "17", departmentId: "5", positionId: "6", role: "Employee" } },
  }));
  expect(refresh).toHaveBeenCalledOnce();
});

it("does not write when the viewer is not the employee whose profile is being edited", async () => {
  query.mockResolvedValue(currentProfile("3", "4", "18"));

  expect(await saveEmployeeProfile("17", values)).toBe("forbidden");
  expect(mutate).not.toHaveBeenCalled();
});

it("reports a partial save and retries only the name after assignments were persisted", async () => {
  query.mockResolvedValueOnce(currentProfile()).mockResolvedValueOnce(currentProfile("5", "6"));
  mutate.mockResolvedValueOnce({ data: { updateUser: { id: "17" } } })
    .mockRejectedValueOnce(new Error("Request failed"))
    .mockResolvedValueOnce({ data: { updateProfile: { id: "17" } } });

  const edits = { ...values, first_name: "Grace" };
  expect(await saveEmployeeProfile("17", edits)).toBe("partial");
  expect(await saveEmployeeProfile("17", edits)).toBe("updated");

  const nameVariables = { profile: { userId: "17", first_name: "Grace", last_name: "Lovelace" } };
  expect(mutate.mock.calls.map(([options]) => options.variables)).toEqual([
    { user: { userId: "17", departmentId: "5", positionId: "6", role: "Employee" } },
    nameVariables,
    nameVariables,
  ]);
  expect(refresh).toHaveBeenCalledOnce();
});
