import { beforeEach, expect, it, vi } from "vitest";
import { refresh } from "next/cache";

import { readViewer } from "@/lib/current-employee";
import { withMutationSession } from "@/lib/session";
import { changeCvProject } from "./cv-projects-actions";

const { query, mutate } = vi.hoisted(() => ({ query: vi.fn(), mutate: vi.fn() }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/lib/current-employee", () => ({ readViewer: vi.fn() }));
vi.mock("@/lib/apollo-client", () => ({ createApolloClient: () => ({ query, mutate }) }));
vi.mock("@/lib/session", () => ({
  withMutationSession: vi.fn(async (submit: (token: string) => Promise<unknown>) => submit("access-token")),
  authenticatedRequest: vi.fn(() => ({})),
  isRejected: vi.fn(() => false),
}));

const removal = { action: "remove", projectId: "10" } as const;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(readViewer).mockResolvedValue({
    id: "1", role: "Employee", first_name: null, last_name: null, avatar: null, email: null, is_verified: true,
  });
});

it("rejects an invalid project ID before making an authenticated request", async () => {
  await expect(changeCvProject("7", { ...removal, projectId: "invalid" })).resolves.toBe("invalid");
  expect(withMutationSession).not.toHaveBeenCalled();
});

it.each([
  { user: { id: "2" }, projects: [{ project: { id: "10" } }], result: "forbidden" },
  { user: { id: "1" }, projects: [{ project: { id: "20" } }], result: "cvProjectNotFound" },
])("does not remove a project from an unauthorized or unassigned CV ($result)", async ({ user, projects, result }) => {
  query.mockResolvedValueOnce({ data: { cv: { user, projects } } });
  await expect(changeCvProject("7", removal)).resolves.toBe(result);
  expect(mutate).not.toHaveBeenCalled();
  expect(refresh).not.toHaveBeenCalled();
});

it("removes the assigned catalog project and refreshes the current CV", async () => {
  query.mockResolvedValueOnce({ data: { cv: { user: { id: "1" }, projects: [{ project: { id: "10" } }] } } });
  mutate.mockResolvedValueOnce({ data: { removeCvProject: { id: "7" } } });

  await expect(changeCvProject("7", removal)).resolves.toBe("saved");
  expect(query).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ variables: { cvId: "7" } }));
  expect(mutate).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ variables: { project: { cvId: "7", projectId: "10" } } }));
  expect(refresh).toHaveBeenCalledTimes(1);
});
