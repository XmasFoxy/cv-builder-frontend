// @vitest-environment node

import { headers } from "next/headers";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { requestPasswordReset } from "./actions";

vi.mock("next/headers", () => ({ headers: vi.fn() }));

const fetchMock = vi.fn<typeof fetch>();
const auth = { email: "test@example.com" };

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

it.each(["http://localhost:3018", "https://cv.example.com"])(
  "passes the frontend origin %s to GraphQL for the email link",
  async (origin) => {
    vi.mocked(headers).mockResolvedValue(new Headers({ origin }));
    fetchMock.mockResolvedValueOnce(Response.json({ data: { forgotPassword: null } }));

    await expect(requestPasswordReset(auth)).resolves.toBe("complete");
    const options = fetchMock.mock.calls[0][1];
    expect(new Headers(options?.headers).get("origin")).toBe(origin);
    expect(JSON.parse(String(options?.body)).variables).toEqual({ auth });
  },
);

it.each([undefined, "null", "https://cv.example.com/forgot-password"])(
  "does not send a reset email when the request origin is %s",
  async (origin) => {
    vi.mocked(headers).mockResolvedValue(new Headers(origin ? { origin } : undefined));

    await expect(requestPasswordReset(auth)).resolves.toBe("unavailable");
    expect(fetchMock).not.toHaveBeenCalled();
  },
);

it("keeps confirmation generic when delivery is undisclosed", async () => {
  vi.mocked(headers).mockResolvedValue(new Headers({ origin: "http://localhost:3018" }));
  fetchMock.mockResolvedValueOnce(Response.json({ errors: [{ message: "failedToSendEmail" }] }));

  await expect(requestPasswordReset(auth)).resolves.toBe("complete");
});
