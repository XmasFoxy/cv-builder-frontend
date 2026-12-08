import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { registerAccount } from "./actions";
import SignupPage from "./page";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("./actions", () => ({ registerAccount: vi.fn() }));

beforeEach(() => {
  vi.resetAllMocks();
  render(<SignupPage />);
});

it("keeps the mismatch in sync with either password and guards the submission", async () => {
  const user = userEvent.setup();
  const password = screen.getByLabelText("Password", { selector: "input" });
  const confirmation = screen.getByLabelText("Confirm Password", { selector: "input" });
  const submit = screen.getByRole("button", { name: "CREATE ACCOUNT" });
  const email = "new@example.com";
  const matchingPassword = "matching-password";
  await user.type(screen.getByRole("textbox", { name: "Email" }), email);
  await user.type(password, "another-password");
  await user.type(confirmation, matchingPassword);
  await user.tab();

  expect(await screen.findByText("Passwords do not match")).toBeInTheDocument();
  expect(confirmation).toHaveAccessibleDescription("Passwords do not match");

  await user.click(confirmation);
  fireEvent.change(password, { target: { value: matchingPassword } });
  await waitFor(() => expect(confirmation).toHaveAttribute("aria-invalid", "false"));
  expect(confirmation).toHaveFocus();

  await user.type(confirmation, "x");
  expect(await screen.findByText("Passwords do not match")).toBeInTheDocument();
  await user.click(submit);
  expect(registerAccount).not.toHaveBeenCalled();
  await user.click(confirmation);
  await user.keyboard("{End}");
  await user.keyboard("{Backspace}");
  await waitFor(() => expect(screen.queryByText("Passwords do not match")).not.toBeInTheDocument());
  expect(confirmation).toHaveFocus();

  let finish!: (result: "success") => void;
  vi.mocked(registerAccount).mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  await user.click(submit);
  expect(screen.getByRole("button", { name: "CREATING ACCOUNT..." })).toBeDisabled();
  expect(registerAccount).toHaveBeenCalledExactlyOnceWith({
    email,
    password: matchingPassword,
    confirmPassword: matchingPassword,
  });

  await act(async () => finish("success"));
  expect(replace).toHaveBeenCalledWith("/verify-email");
});
