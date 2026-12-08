// @vitest-environment node

import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { GET } from "@/app/api/auth/refresh/route";
import { readAccessToken, requireSession } from "./session";
import { accessCookie, refreshCookie } from "./session-cookies";
import { afterSignIn } from "./sign-in-destination";
import { cvProjectsHref } from "@/app/(dashboard)/cvs/cvs-url";

const store = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn(), delete: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => store }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => { throw new Error(path); },
}));

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

it("sends visitors without a session to sign in", async () => {
  await expect(requireSession("/cvs")).rejects.toThrow("/login");
  expect(fetchMock).not.toHaveBeenCalled();
});

it("preserves the Settings destination when sign-in is required", async () => {
  await expect(requireSession("/settings")).rejects.toThrow("/login?next=%2Fsettings");
  const result = await GET(new Request("http://localhost/api/auth/refresh?next=%2Fsettings"));
  expect(result.headers.get("location")).toBe("/login?next=%2Fsettings");
  expect(fetchMock).not.toHaveBeenCalled();
});

it("tries the refresh endpoint when access is rejected", async () => {
  store.get.mockReturnValue({ value: "test-token" });
  fetchMock.mockResolvedValueOnce(Response.json({ errors: [{ message: "unauthorized" }] }));

  await expect(requireSession("/skills")).rejects.toThrow("/api/auth/refresh?next=%2Fskills");
});

it("stores both refreshed tokens and redirects within the dashboard", async () => {
  store.get.mockReturnValue({ value: "old-refresh-token" });
  fetchMock
    .mockResolvedValueOnce(Response.json({
      data: { updateToken: { access_token: "new-access", refresh_token: "new-refresh" } },
    }))
    .mockResolvedValueOnce(Response.json({ data: { languages: { __typename: "PaginatedLanguages" } } }));

  const result = await GET(new Request("http://localhost/api/auth/refresh?next=%2F%2Fexample.test"));

  expect(result.headers.get("location")).toBe("/employees");
  expect(store.set.mock.calls.map(([name, value]) => [name, value])).toEqual([
    [accessCookie, "new-access"],
    [refreshCookie, "new-refresh"],
  ]);
});

it("clears cookies when the backend rejects the refresh token", async () => {
  store.get.mockReturnValue({ value: "expired-refresh-token" });
  fetchMock.mockResolvedValueOnce(Response.json({
    errors: [{ message: "invalidRefreshToken" }],
  }));

  const result = await GET(new Request("http://localhost/api/auth/refresh"));

  expect(result.headers.get("location")).toBe("/login");
  expect(store.delete.mock.calls.flat()).toEqual([accessCookie, refreshCookie]);
});

it("keeps the session cookies during an upstream outage", async () => {
  store.get.mockReturnValue({ value: "valid-refresh-token" });
  fetchMock.mockRejectedValueOnce(new Error("network failure"));

  const result = await GET(new Request("http://localhost/api/auth/refresh"));

  expect(result.status).toBe(503);
  expect(store.delete).not.toHaveBeenCalled();
});

it.each([
  "/settings",
  "/verify-email?from=profile",
  "/employees?search=ada%2Bteam&page=2",
  "/cvs?search=ada%2Bteam&page=2&sort_by=name&sort_order=DESC",
  "/cvs/new?search=ada%2Bteam&page=2&sort_by=name&sort_order=DESC",
  "/cvs/17?search=ada%2Bteam",
  "/cvs/17/skills?search=ada%2Bteam",
  "/cvs/17/projects?search=ada%2Bteam&page=2&project_search=fin+tech&project_sort=start_date&project_order=asc",
  "/cvs/17/preview?search=ada%2Bteam&page=2&sort_by=name&sort_order=DESC",
])("restores the dashboard destination after refreshing the session (%s)", async (destination) => {
  store.get.mockReturnValue({ value: "old-refresh-token" });
  fetchMock
    .mockResolvedValueOnce(Response.json({
      data: { updateToken: { access_token: "new-access", refresh_token: "new-refresh" } },
    }))
    .mockResolvedValueOnce(Response.json({ data: { languages: { __typename: "PaginatedLanguages" } } }));
  const result = await GET(new Request(`http://localhost/api/auth/refresh?next=${encodeURIComponent(destination)}`));

  expect(result.headers.get("location")).toBe(destination);
});

it("keeps the CV, its tab and its project filters through a required sign-in", async () => {
  const destination = cvProjectsHref("17", { search: "ada+team", page: 2, sortOrder: "ASC" }, {
    search: "fin tech", sort: "start_date", direction: "asc",
  });
  expect(destination).toBe("/cvs/17/projects?search=ada%2Bteam&page=2&project_search=fin+tech&project_sort=start_date&project_order=asc");
  const login = `/login?next=${encodeURIComponent(destination)}`;
  await expect(readAccessToken(destination)).rejects.toThrow(login);

  store.get.mockReturnValue({ value: "expired-refresh-token" });
  fetchMock.mockResolvedValueOnce(Response.json({ errors: [{ message: "invalidRefreshToken" }] }));
  const result = await GET(new Request(`http://localhost/api/auth/refresh?next=${encodeURIComponent(destination)}`));
  expect(result.headers.get("location")).toBe(login);
  expect(afterSignIn(new URL(`http://localhost${login}`).searchParams.get("next"))).toBe(destination);
});

it.each([
  "//example.test/cvs/17/projects",
  "/cvs/17/projects/extra",
  "/cvs/17/preview/pdf",
  "/cvs/2147483648/projects",
  "/cvs/17/projects\n",
])("rejects unrecognized CV return paths (%s)", async (next) => {
  const result = await GET(new Request(`http://localhost/api/auth/refresh?next=${encodeURIComponent(next)}`));
  expect(result.headers.get("location")).toBe("/login");
  expect(afterSignIn(next)).toBe("/employees");
});

it.each([
  ["/employees/17?search=ada%2Bteam&page=2&sort_by=last_name&sort_order=DESC",
    "/employees/17?search=ada%2Bteam&page=2&sort_by=last_name&sort_order=DESC"],
  ["/employees/17/skills?search=ada%2Bteam&page=2&sort_by=last_name&sort_order=DESC",
    "/employees/17/skills?search=ada%2Bteam&page=2&sort_by=last_name&sort_order=DESC"],
  ["/employees/17/languages?page=2", "/employees/17/languages?page=2"],
  ["/employees/2147483648/skills", "/employees"],
  ["/employees/17/languages/extra", "/employees"],
  ["/employees/17/extra", "/employees"],
  ["//example.test/employees/17", "/employees"],
])("validates refresh destinations for employee profiles (%s)", async (next, expected) => {
  store.get.mockReturnValue({ value: "old-refresh-token" });
  fetchMock
    .mockResolvedValueOnce(Response.json({
      data: { updateToken: { access_token: "new-access", refresh_token: "new-refresh" } },
    }))
    .mockResolvedValueOnce(Response.json({ data: { languages: { __typename: "PaginatedLanguages" } } }));

  const result = await GET(new Request(`http://localhost/api/auth/refresh?next=${encodeURIComponent(next)}`));
  expect(result.headers.get("location")).toBe(expected);
});
