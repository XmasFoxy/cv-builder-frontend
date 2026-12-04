// @vitest-environment node

import { refresh } from "next/cache";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { accessCookie } from "@/lib/session-cookies";

import { changeCvSkills, type CvSkillChange } from "./cv-skills-actions";

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => name === accessCookie ? { value: "employee-token" } : undefined }),
}));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

const fetchMock = vi.fn<typeof fetch>();
const employee = { id: "4", role: "Employee" };
const cv = {
  id: "7",
  skills: [
    { name: "React", categoryId: "1", mastery: "Expert" },
    { name: "Git", categoryId: null, mastery: "Novice" },
  ],
  user: {
    id: employee.id,
    profile: { skills: [
      { name: "React", categoryId: "2", mastery: "Expert" },
      { name: "Vue", categoryId: "2", mastery: "Advanced" },
    ] },
  },
};
const data = { cv, me: employee };

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const changes = [
  {
    input: { action: "add", name: "Vue", mastery: "Advanced", categoryId: "3" },
    field: "addCvSkill",
    payload: { name: "Vue", mastery: "Advanced", categoryId: "2" },
  },
  {
    input: { action: "update", name: "React", mastery: "Competent", categoryId: "3" },
    field: "updateCvSkill",
    payload: { name: "React", mastery: "Competent", categoryId: "1" },
  },
  {
    input: { action: "update", name: "Git", mastery: "Advanced" },
    field: "updateCvSkill",
    payload: { name: "Git", mastery: "Advanced", categoryId: null },
  },
  {
    input: { action: "remove", name: ["React", "Git"] },
    field: "deleteCvSkill",
    payload: { name: ["React", "Git"] },
  },
] satisfies Array<{ input: CvSkillChange & { categoryId?: string }; field: string; payload: object }>;

it.each(changes)("sends $field with $payload after reading the current CV and profile", async ({ input, field, payload }) => {
  fetchMock
    .mockResolvedValueOnce(Response.json({ data }))
    .mockResolvedValueOnce(Response.json({ data: { [field]: { id: cv.id } } }));

  await expect(changeCvSkills(cv.id, input)).resolves.toBe("saved");

  expect(fetchMock).toHaveBeenCalledTimes(2);
  const [, lookup] = fetchMock.mock.calls[0];
  const [, mutation] = fetchMock.mock.calls[1];
  expect(JSON.parse(String(lookup?.body))).toMatchObject({
    operationName: "EmployeeCvSkillsForMutation",
    variables: { id: cv.id },
  });
  expect(new Headers(lookup?.headers).get("authorization")).toBe("Bearer employee-token");
  const mutationBody = JSON.parse(String(mutation?.body));
  expect(mutationBody.query).toContain(field);
  expect(mutationBody.variables).toEqual({ skill: { ...payload, cvId: cv.id } });
  expect(new Headers(mutation?.headers).get("authorization")).toBe("Bearer employee-token");
  expect(refresh).toHaveBeenCalledOnce();
});

it.each([{ id: "5", role: "Employee" }, { id: employee.id, role: "Admin" }])(
  "rejects $role $id before changing another employee's CV or granting admin access",
  async (me) => {
    fetchMock.mockResolvedValueOnce(Response.json({ data: { ...data, me } }));

    await expect(changeCvSkills(cv.id, { action: "add", name: "Vue", mastery: "Advanced" })).resolves.toBe("forbidden");
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(refresh).not.toHaveBeenCalled();
  },
);

it.each([
  { action: "add", name: "PostgreSQL", status: "missingOwnerSkill" },
  { action: "update", name: "Vue", status: "missingCvSkill" },
] as const)("rejects a stale or invalid $action for $name before mutation", async ({ action, name, status }) => {
  fetchMock.mockResolvedValueOnce(Response.json({ data }));

  await expect(changeCvSkills(cv.id, { action, name, mastery: "Advanced" })).resolves.toBe(status);
  expect(fetchMock).toHaveBeenCalledOnce();
  expect(refresh).not.toHaveBeenCalled();
});

it("leaves the route unchanged when the API rejects an already added skill", async () => {
  fetchMock
    .mockResolvedValueOnce(Response.json({ data }))
    .mockResolvedValueOnce(Response.json({ errors: [{ message: "skillHasBeenAdded" }] }));

  await expect(changeCvSkills(cv.id, { action: "add", name: "Vue", mastery: "Advanced" })).resolves.toBe("duplicate");
  expect(refresh).not.toHaveBeenCalled();
});

it("rejects malformed CV IDs and skill changes before calling the API", async () => {
  await expect(changeCvSkills("2147483648", { action: "add", name: "Vue", mastery: "Advanced" })).resolves.toBe("invalid");
  await expect(changeCvSkills(cv.id, { action: "update", name: "", mastery: "Proficient" })).resolves.toBe("invalid");
  await expect(changeCvSkills(cv.id, { action: "remove", name: [] })).resolves.toBe("invalid");
  expect(fetchMock).not.toHaveBeenCalled();
});
