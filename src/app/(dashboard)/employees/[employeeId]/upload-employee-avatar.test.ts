// @vitest-environment node

import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { accessCookie } from "@/lib/session-cookies";
import { uploadEmployeeAvatar } from "./upload-employee-avatar";

const { getCookie, refresh } = vi.hoisted(() => ({ getCookie: vi.fn(), refresh: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: getCookie }) }));
vi.mock("next/cache", () => ({ refresh }));

const fetchMock = vi.fn<typeof fetch>();
const avatar = "https://example.test/updated.jpeg";

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", fetchMock);
  getCookie.mockImplementation((name) => name === accessCookie ? { value: "access" } : undefined);
});

afterEach(() => vi.unstubAllGlobals());

function avatarForm() {
  const form = new FormData();
  form.set("avatar", new File([new Uint8Array([255, 216, 255])], "photo.JPG", { type: "image/jpeg" }));
  return form;
}

it("sends an authenticated UploadAvatarInput through Apollo and refreshes the profile", async () => {
  fetchMock
    .mockResolvedValueOnce(Response.json({ data: { me: { id: "17", role: "Employee" } } }))
    .mockResolvedValueOnce(Response.json({ data: { uploadAvatar: avatar } }));

  await expect(uploadEmployeeAvatar("17", avatarForm())).resolves.toEqual({ avatar });
  const [, options] = fetchMock.mock.calls[1];
  expect(new Headers(options?.headers).get("authorization")).toBe("Bearer access");
  expect(JSON.parse(String(options?.body))).toMatchObject({
    operationName: "UploadEmployeeAvatar",
    variables: { avatar: { userId: "17", base64: "data:image/jpeg;base64,/9j/", size: 3, type: "image/jpeg" } },
  });
  expect(refresh).toHaveBeenCalledOnce();
});

it("rejects a direct upload to a colleague's profile before making the mutation", async () => {
  fetchMock.mockResolvedValueOnce(Response.json({ data: { me: { id: "19", role: "Employee" } } }));

  await expect(uploadEmployeeAvatar("17", avatarForm())).resolves.toBe("forbidden");
  expect(fetchMock).toHaveBeenCalledOnce();
  expect(refresh).not.toHaveBeenCalled();
});

it("requires a session before attempting the mutation", async () => {
  getCookie.mockReturnValue(undefined);
  await expect(uploadEmployeeAvatar("17", avatarForm())).resolves.toBe("expired");
  expect(fetchMock).not.toHaveBeenCalled();
});

it.each([
  ["avatarTooLarge", "tooLarge"],
  ["invalidAvatarImage", "invalidImage"],
  ["uploadFailed", "unavailable"],
])("handles the GraphQL rejection %s without refreshing the profile", async (message, result) => {
  fetchMock
    .mockResolvedValueOnce(Response.json({ data: { me: { id: "17", role: "Employee" } } }))
    .mockResolvedValueOnce(Response.json({ errors: [{ message }] }));

  await expect(uploadEmployeeAvatar("17", avatarForm())).resolves.toBe(result);
  expect(refresh).not.toHaveBeenCalled();
});

it("rejects payloads above the GraphQL transport limit and files with spoofed signatures before fetching", async () => {
  const form = new FormData();
  form.set("avatar", new File([new Uint8Array(375_001)], "large.png", { type: "image/png" }));
  await expect(uploadEmployeeAvatar("17", form)).resolves.toBe("tooLarge");

  form.set("avatar", new File(["not an image"], "photo.jpg", { type: "image/jpeg" }));
  await expect(uploadEmployeeAvatar("17", form)).resolves.toBe("invalidImage");
  expect(fetchMock).not.toHaveBeenCalled();
});
