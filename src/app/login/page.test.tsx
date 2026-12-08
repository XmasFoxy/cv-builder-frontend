import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";

import { signIn } from "./actions";
import LoginPage from "./page";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("./actions", () => ({ signIn: vi.fn() }));

const credentials = {
  email: "test@example.com",
  password: "test-password",
};

async function submitLogin(email = credentials.email) {
  const user = userEvent.setup();
  await user.type(screen.getByRole("textbox", { name: "Email" }), email);
  await user.type(screen.getByLabelText("Password"), credentials.password);
  await user.tab();
  const submit = screen.getByRole("button", { name: "SIGN IN" });
  if (email === credentials.email) await waitFor(() => expect(submit).toBeEnabled());
  await user.click(submit);
}

describe("LoginPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.history.replaceState(null, "", "/login");
    render(<LoginPage />);
  });

  it("renders the login form", () => {
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Email" })).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "SIGN IN" })).toBeInTheDocument();
  });

  it("shows validation errors for empty fields", async () => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("textbox", { name: "Email" }));
    await user.click(screen.getByLabelText("Password"));
    await user.tab();

    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "SIGN IN" })).toBeDisabled();
    expect(signIn).not.toHaveBeenCalled();
  });

  it("does not submit an invalid email", async () => {
    await submitLogin("hello");

    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
    expect(signIn).not.toHaveBeenCalled();
  });

  it("allows an existing account to use a password below the new-password minimum", async () => {
    vi.mocked(signIn).mockResolvedValue("success");
    const user = userEvent.setup();
    await user.type(screen.getByRole("textbox", { name: "Email" }), credentials.email);
    await user.type(screen.getByLabelText("Password"), credentials.password.slice(0, 5));
    await user.tab();

    const submit = screen.getByRole("button", { name: "SIGN IN" });
    await waitFor(() => expect(submit).toBeEnabled());
    await user.click(submit);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/employees"));
  });

  it("shows an error when credentials are invalid", async () => {
    vi.mocked(signIn).mockResolvedValue("invalid-credentials");
    await submitLogin();

    expect(await screen.findByText("Invalid email or password")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("opens employees after creating a session", async () => {
    vi.mocked(signIn).mockResolvedValue("success");
    await submitLogin();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/employees"));
    expect(signIn).toHaveBeenCalledExactlyOnceWith(credentials);
  });

  it.each([
    ["/settings", "/settings"],
    ["/verify-email", "/verify-email"],
    ["//example.test/settings", "/employees"],
  ])("validates the post-login destination %s", async (destination, expected) => {
    window.history.replaceState(null, "", `/login?next=${encodeURIComponent(destination)}`);
    vi.mocked(signIn).mockResolvedValue("success");
    await submitLogin();

    await waitFor(() => expect(replace).toHaveBeenCalledWith(expected));
  });
});

it("opens a fresh form after an auth tab switch and still validates deliberate input", async () => {
  const user = userEvent.setup();
  const { rerender } = render(<Activity mode="visible"><LoginPage /></Activity>);
  const email = screen.getByRole("textbox", { name: "Email" });
  await user.click(email);
  await user.tab();
  expect(await screen.findByText("Email is required")).toBeInTheDocument();
  await user.type(screen.getByLabelText("Password"), credentials.password);

  rerender(<Activity mode="hidden"><LoginPage /></Activity>);
  rerender(<Activity mode="visible"><LoginPage /></Activity>);

  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "Email" })).toHaveValue("");
  expect(screen.getByLabelText("Password")).toHaveValue("");
  expect(screen.getByRole("button", { name: "SIGN IN" })).toBeDisabled();

  await user.type(screen.getByRole("textbox", { name: "Email" }), "invalid");
  await user.tab();
  expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
});
