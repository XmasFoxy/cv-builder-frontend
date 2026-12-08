import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { requestPasswordReset } from "./actions";
import ForgotPasswordPage from "./page";

vi.mock("./actions", () => ({ requestPasswordReset: vi.fn() }));

const email = "test@example.com";
const confirmation = "If an account exists for this email, you’ll receive password reset instructions.";

beforeEach(() => vi.resetAllMocks());

async function submit(value: string) {
  const user = userEvent.setup();
  await user.type(screen.getByRole("textbox", { name: "Email" }), value);
  await user.click(screen.getByRole("button", { name: "RESET PASSWORD" }));
}

it("shows validation and provides a way back to sign in", async () => {
  render(<ForgotPasswordPage />);
  await submit("invalid");

  expect(await screen.findByRole("alert")).toHaveTextContent("Enter a valid email address");
  expect(screen.getByRole("link", { name: "CANCEL" })).toHaveAttribute("href", "/login");
  expect(requestPasswordReset).not.toHaveBeenCalled();
});

it("requests a password reset and shows the generic confirmation", async () => {
  vi.mocked(requestPasswordReset).mockResolvedValue("complete");
  render(<ForgotPasswordPage />);
  await submit(email);

  expect(requestPasswordReset).toHaveBeenCalledWith({ email });
  expect(await screen.findByRole("status")).toHaveTextContent(confirmation);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("preserves the email when a request fails", async () => {
  vi.mocked(requestPasswordReset).mockRejectedValue(new Error("Connection unavailable"));
  render(<ForgotPasswordPage />);
  await submit(email);

  expect(await screen.findByRole("alert")).toHaveTextContent("Please try again later.");
  expect(screen.getByRole("textbox", { name: "Email" })).toHaveValue(email);
});
