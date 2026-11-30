// @vitest-environment node

import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { accessCookie, refreshCookie } from "@/lib/session-cookies";

import { changePassword } from "./change-password-action";

const store = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => store }));

const request = vi.fn<typeof fetch>();
const existing = "current".slice(0, 5);
const replacement = "replacement";
const input = { oldPassword: existing, newPassword: replacement, confirmPassword: replacement };

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", request);
  store.get.mockImplementation((key: string) => ({ value: key === accessCookie ? "access" : "refresh" }));
});

afterEach(() => vi.unstubAllGlobals());

it("sends an existing short password with the current session and only requests the returned ID", async () => {
  request.mockResolvedValueOnce(Response.json({ data: { changePassword: { id: "17" } } }));

  await expect(changePassword(input)).resolves.toBe("updated");
  expect(request).toHaveBeenCalledTimes(1);
  const [, options] = request.mock.calls[0];
  const operation = JSON.parse(String(options?.body));
  expect(JSON.stringify(operation.variables) === JSON.stringify({ args: input })).toBe(true);
  expect(operation.query).toMatch(/changePassword\(args: \$args\)\s*\{\s*id\s+__typename\s*\}/);
  expect(new Headers(options?.headers).has("authorization")).toBe(true);
});

it("rejects invalid confirmation before calling GraphQL", async () => {
  await expect(changePassword({ ...input, confirmPassword: existing })).resolves.toBe("invalid");
  expect(request).not.toHaveBeenCalled();
});

it.each(["oldPasswordIncorrect", "newPasswordTooShort", "confirmPasswordMismatch"])(
  "keeps the API field error %s and skips session refresh", async (message) => {
    request.mockResolvedValueOnce(Response.json({ errors: [{ message, extensions: { code: "UNAUTHENTICATED" } }] }));

    await expect(changePassword(input)).resolves.toBe(message);
    expect(store.get).not.toHaveBeenCalledWith(refreshCookie);
    expect(request).toHaveBeenCalledTimes(1);
  },
);

it("refreshes a rejected access session once and retries with the new session", async () => {
  request
    .mockResolvedValueOnce(Response.json({ errors: [{ message: "unauthorized" }] }))
    .mockResolvedValueOnce(Response.json({ data: { updateToken: { access_token: "next-access", refresh_token: "next-refresh" } } }))
    .mockResolvedValueOnce(Response.json({ data: { changePassword: { id: "17" } } }));

  await expect(changePassword(input)).resolves.toBe("updated");
  expect(request).toHaveBeenCalledTimes(3);
  const [, retry] = request.mock.calls[2];
  expect(new Headers(retry?.headers).get("authorization") === "Bearer next-access").toBe(true);
  expect(store.set.mock.calls.map(([name]) => name)).toEqual([accessCookie, refreshCookie]);
});

it("does not retry a mutation with an uncertain outcome", async () => {
  request.mockRejectedValueOnce(new Error("Network unavailable"));

  await expect(changePassword(input)).resolves.toBe("unavailable");
  expect(request).toHaveBeenCalledTimes(1);
});
