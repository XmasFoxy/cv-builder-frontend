// @vitest-environment node

import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { refresh } from "next/cache";

import { accessCookie } from "@/lib/session-cookies";

import { changeQualification, type QualificationChange, type QualificationKind } from "./qualification-actions";

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => name === accessCookie ? { value: "employee-token" } : undefined }),
}));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

const fetchMock = vi.fn<typeof fetch>();
const currentEmployee = { id: "17", role: "Employee" };

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const changes: {
  kind: QualificationKind; input: QualificationChange; field: string; expected: Record<string, unknown>;
}[] = [
  { kind: "skill", input: { action: "add", name: "React", categoryId: "7", level: "Proficient" },
    field: "addProfileSkill", expected: { name: "React", categoryId: "7", mastery: "Proficient" } },
  { kind: "skill", input: { action: "update", name: "Git", categoryId: null, level: "Expert" },
    field: "updateProfileSkill", expected: { name: "Git", categoryId: null, mastery: "Expert" } },
  { kind: "skill", input: { action: "remove", names: ["Git", "React", "Git"] },
    field: "deleteProfileSkill", expected: { name: ["Git", "React"] } },
  { kind: "language", input: { action: "add", name: "English", level: "B1" },
    field: "addProfileLanguage", expected: { name: "English", proficiency: "B1" } },
  { kind: "language", input: { action: "update", name: "Italian", level: "Native" },
    field: "updateProfileLanguage", expected: { name: "Italian", proficiency: "Native" } },
  { kind: "language", input: { action: "remove", names: ["Italian", "English"] },
    field: "deleteProfileLanguage", expected: { name: ["Italian", "English"] } },
];

it.each(changes)("sends the authenticated $field mutation and refreshes the route on success", async ({ kind, input, field, expected }) => {
  fetchMock
    .mockResolvedValueOnce(Response.json({ data: { me: currentEmployee } }))
    .mockResolvedValueOnce(Response.json({ data: { profile: { id: "17" } } }));

  await expect(changeQualification("17", kind, input)).resolves.toBe("saved");
  const [, request] = fetchMock.mock.calls[1];
  const body = JSON.parse(String(request?.body));
  expect(body.query).toContain(`profile: ${field}(${kind}: $input)`);
  expect(body.variables).toEqual({ input: { userId: "17", ...expected } });
  expect(new Headers(request?.headers).get("authorization")).toBe("Bearer employee-token");
  expect(refresh).toHaveBeenCalledOnce();
});

it("checks the employee's ownership before attempting a mutation", async () => {
  fetchMock.mockResolvedValueOnce(Response.json({ data: { me: currentEmployee } }));
  await expect(changeQualification("18", "language", { action: "remove", names: ["English"] })).resolves.toBe("forbidden");
  expect(fetchMock).toHaveBeenCalledOnce();
  expect(refresh).not.toHaveBeenCalled();
});

it("rejects invalid levels and empty selection without requesting the API", async () => {
  await expect(changeQualification("17", "language", { action: "update", name: "Italian", level: "Expert" })).resolves.toBe("invalid");
  await expect(changeQualification("17", "skill", { action: "remove", names: [] })).resolves.toBe("invalid");
  expect(fetchMock).not.toHaveBeenCalled();
});

it("returns the duplicate or missing-item error without resetting the current route", async () => {
  fetchMock
    .mockResolvedValueOnce(Response.json({ data: { me: currentEmployee } }))
    .mockResolvedValueOnce(Response.json({ errors: [{ message: "languageHasBeenAdded" }] }))
    .mockResolvedValueOnce(Response.json({ data: { me: currentEmployee } }))
    .mockResolvedValueOnce(Response.json({ errors: [{ message: "profileSkillNotFound" }] }));
  await expect(changeQualification("17", "language", { action: "add", name: "Italian", level: "A2" })).resolves.toBe("duplicate");
  await expect(changeQualification("17", "skill", { action: "update", name: "Git", level: "Novice" })).resolves.toBe("missing");
  expect(refresh).not.toHaveBeenCalled();
});
