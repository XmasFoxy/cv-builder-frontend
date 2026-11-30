// @vitest-environment node

import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { accessCookie, refreshCookie } from "@/lib/session-cookies";

import { getEmployeeLanguages, getEmployeeProfile, getEmployeeSkills, getMyLanguages, getMySkills } from "./employee-profile-data";

const { getCookie } = vi.hoisted(() => ({ getCookie: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: getCookie }) }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => { throw new Error(path); },
}));

const fetchMock = vi.fn<typeof fetch>();
const query = { search: "ada+team", page: 2, sort: { sort_by: "last_name", sort_order: "DESC" } } as const;

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", fetchMock);
  getCookie.mockImplementation((name) => name === accessCookie ? { value: "access" } : { value: "refresh" });
});

afterEach(() => vi.unstubAllGlobals());

it("loads the selected profile from GraphQL using a non-cacheable authenticated request", async () => {
  const user = { id: "17", email: "ada@example.test", created_at: "1705190400000", is_verified: false };
  fetchMock.mockResolvedValueOnce(Response.json({ data: { user } }));
  await expect(getEmployeeProfile("17", query)).resolves.toEqual({ status: "found", data: { user } });
  const [, options] = fetchMock.mock.calls[0];

  expect(new Headers(options?.headers).get("authorization")).toBe("Bearer access");
  expect(options?.cache).toBe("no-store");
  const body = JSON.parse(String(options?.body));
  expect(body.operationName).toBe("EmployeeProfile");
  expect(body.query).toContain("is_verified");
  expect(body.variables).toEqual({ userId: "17" });
});

it("does not query GraphQL when there is no session", async () => {
  getCookie.mockReturnValue(undefined);
  await expect(getEmployeeProfile("17", query)).rejects.toThrow("/login");
  expect(fetchMock).not.toHaveBeenCalled();
});

it("loads catalogue choices only for an Employee viewing their own profile", async () => {
  const user = { id: "17" };
  const departments = { items: [{ id: "3", name: "Frontend" }], total_pages: 1 };
  const positions = { items: [{ id: "4", name: "Developer" }], total_pages: 1 };
  fetchMock
    .mockResolvedValueOnce(Response.json({ data: { user, me: { id: "8", role: "Employee" } } }))
    .mockResolvedValueOnce(Response.json({ data: { user, me: { id: "17", role: "Employee" } } }))
    .mockResolvedValueOnce(Response.json({ data: { departments, positions } }));

  const colleague = await getEmployeeProfile("17", query);
  expect(colleague).toMatchObject({ status: "found" });
  if (colleague.status === "found") expect(colleague.data.options).toBeUndefined();
  expect(fetchMock).toHaveBeenCalledOnce();
  await expect(getEmployeeProfile("17", query)).resolves.toMatchObject({
    status: "found", data: { options: { departments: departments.items, positions: positions.items } },
  });
});

it("keeps the profile and list context when the access token must be refreshed", async () => {
  fetchMock.mockResolvedValueOnce(Response.json({ errors: [{ message: "unauthorized" }] }));
  const destination = "/employees/17?search=ada%2Bteam&page=2&sort_by=last_name&sort_order=DESC";
  await expect(getEmployeeProfile("17", query)).rejects.toThrow(
    `/api/auth/refresh?next=${encodeURIComponent(destination)}`,
  );
  expect(getCookie).toHaveBeenCalledWith(refreshCookie);
});

it("distinguishes a missing employee from a backend outage", async () => {
  fetchMock
    .mockResolvedValueOnce(Response.json({ errors: [{ message: "userNotFound" }] }))
    .mockRejectedValueOnce(new Error("Network failure"));
  await expect(getEmployeeProfile("17", query)).resolves.toEqual({ status: "missing" });
  await expect(getEmployeeProfile("17", query)).resolves.toEqual({ status: "unavailable" });
});

it("handles an invalid direct URL without querying the database", async () => {
  await expect(getEmployeeProfile("2147483648", query)).resolves.toEqual({ status: "missing" });
  expect(fetchMock).not.toHaveBeenCalled();
});

it.each([
  { load: getEmployeeSkills, operation: "EmployeeSkills", field: "skills", tab: "skills" },
  { load: getEmployeeLanguages, operation: "EmployeeLanguages", field: "languages", tab: "languages" },
])("loads only the requested details with an authenticated $operation query", async ({ load, operation, field }) => {
  const data = {
    user: { id: "17", email: "ada@example.test", profile: { first_name: "Ada", [field]: [] } },
    ...(field === "skills" && { skillCategories: [] }),
  };
  fetchMock.mockResolvedValueOnce(Response.json({ data }));

  await expect(load("17", query)).resolves.toEqual({ status: "found", data });
  const [, options] = fetchMock.mock.calls[0];
  expect(new Headers(options?.headers).get("authorization")).toBe("Bearer access");
  expect(options?.cache).toBe("no-store");
  const body = JSON.parse(String(options?.body));
  expect(body.operationName).toBe(operation);
  expect(body.variables).toEqual({ userId: "17" });
  expect(body.query).toContain(field + " {");
  if (field === "skills") {
    expect(body.query).toContain("skillCategories");
    expect(body.query).not.toContain("languages {");
  } else {
    expect(body.query).not.toContain("skills {");
    expect(body.query).not.toContain("skillCategories");
  }
});

it.each([
  { load: getEmployeeSkills, tab: "skills" },
  { load: getEmployeeLanguages, tab: "languages" },
])("protects the $tab URL and preserves it when refreshing the session", async ({ load, tab }) => {
  fetchMock.mockResolvedValueOnce(Response.json({ errors: [{ message: "unauthorized" }] }));
  const destination = "/employees/17/" + tab + "?search=ada%2Bteam&page=2&sort_by=last_name&sort_order=DESC";
  await expect(load("17", query)).rejects.toThrow("/api/auth/refresh?next=" + encodeURIComponent(destination));

  getCookie.mockReturnValue(undefined);
  await expect(load("17", query)).rejects.toThrow("/login");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("loads own skills through me and collects all pages of the real catalog", async () => {
  const me = { id: "17", role: "Employee", skills: [{ name: "Git", categoryId: "9", mastery: "Novice" }] };
  const skillCategories = [{ id: "9", name: "Source control systems", order: 1 }];
  const git = { id: "4", name: "Git", category: { id: "9" } };
  const css = { id: "5", name: "CSS", category: { id: "1" } };
  fetchMock
    .mockResolvedValueOnce(Response.json({ data: { me, skillCategories } }))
    .mockResolvedValueOnce(Response.json({ data: { catalog: { items: [git], total_pages: 2 } } }))
    .mockResolvedValueOnce(Response.json({ data: { catalog: { items: [css], total_pages: 2 } } }));
  await expect(getMySkills()).resolves.toEqual({ me, skillCategories, catalog: [css, git] });
  const requests = fetchMock.mock.calls.map(([, init]) => JSON.parse(String(init?.body)));
  expect(requests.map((request) => request.operationName)).toEqual(["MySkills", "ProfileSkillCatalog", "ProfileSkillCatalog"]);
  expect(requests[0].query).not.toContain("userId");
  expect(requests.slice(1).map((request) => request.variables.page)).toEqual([1, 2]);
});

it("keeps current languages available when the language catalog fails", async () => {
  const me = { id: "17", role: "Employee", languages: [{ name: "English", proficiency: "C1" }] };
  fetchMock.mockResolvedValueOnce(Response.json({ data: { me } })).mockRejectedValueOnce(new Error("Offline"));
  await expect(getMyLanguages()).resolves.toEqual({ me, catalog: null });
});

it("redirects the standalone language route without a valid session", async () => {
  fetchMock.mockResolvedValueOnce(Response.json({ errors: [{ message: "unauthorized" }] }));
  await expect(getMyLanguages()).rejects.toThrow("/api/auth/refresh?next=%2Flanguages");
  getCookie.mockReturnValue(undefined);
  await expect(getMyLanguages()).rejects.toThrow("/login?next=%2Flanguages");
  expect(fetchMock).toHaveBeenCalledOnce();
});
