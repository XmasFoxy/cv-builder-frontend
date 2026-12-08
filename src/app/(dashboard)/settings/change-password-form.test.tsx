import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";
import { beforeEach, expect, it, vi } from "vitest";

import { changePassword } from "./change-password-action";
import { ChangePasswordForm } from "./change-password-form";
import type { ChangePasswordResult } from "./change-password-schema";

vi.mock("./change-password-action", () => ({ changePassword: vi.fn() }));

const currentValue = "current".slice(0, 5);
const newValue = "replacement";

function getFields() {
  return ["Password", "New Password", "Confirm Password"].map((label) =>
    screen.getByLabelText(label, { selector: "input" }) as HTMLInputElement);
}

function fillForm(confirmation = newValue) {
  const fields = getFields();
  [currentValue, newValue, confirmation].forEach((value, index) => fireEvent.change(fields[index], { target: { value } }));
  return fields;
}

const changeButton = () => screen.getByRole("button", { name: "CHANGE" });

let renderedForm: ReturnType<typeof render>;

beforeEach(() => {
  vi.resetAllMocks();
  renderedForm = render(<Activity mode="visible"><ChangePasswordForm /></Activity>);
});

it("masks all fields and toggles each one independently by keyboard", async () => {
  const user = userEvent.setup();
  const fields = getFields();
  const form = screen.getByRole("form", { name: "Change password" });
  const toggles = within(form).getAllByRole("button", { name: /^Show/ });
  expect(fields.map(({ type }) => type)).toEqual(["password", "password", "password"]);

  for (const [index, toggle] of toggles.entries()) {
    await user.tab();
    expect(fields[index]).toHaveFocus();
    await user.tab();
    expect(toggle).toHaveFocus();
    await user.keyboard("[Space]");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(fields.map(({ type }) => type)).toEqual(fields.map((_, i) => i === index ? "text" : "password"));
    await user.keyboard("[Space]");
    expect(toggle).toHaveAttribute("aria-pressed", "false");
  }
});

it("requires all three fields and only allows a valid replacement password", () => {
  const [current, replacement, confirmation] = getFields();
  expect(changeButton()).toBeDisabled();

  fireEvent.change(current, { target: { value: currentValue } });
  fireEvent.change(replacement, { target: { value: currentValue } });
  fireEvent.blur(replacement);
  expect(replacement).toHaveAccessibleDescription("Use at least 6 characters.");
  expect(changeButton()).toBeDisabled();

  fillForm(`${newValue}a`);
  fireEvent.blur(confirmation);
  expect(confirmation).toHaveAccessibleDescription("Passwords do not match.");
  expect(changeButton()).toBeDisabled();

  fireEvent.change(replacement, { target: { value: `${newValue}a` } });
  expect(confirmation).not.toHaveAttribute("aria-invalid", "true");
  expect(changeButton()).toBeEnabled();
  fireEvent.change(current, { target: { value: `${newValue}a` } });
  expect(replacement).toHaveAccessibleDescription("Choose a password different from your current password.");
  expect(changeButton()).toBeDisabled();
  expect(changePassword).not.toHaveBeenCalled();
});

it("shows a required error only after editing an empty field", async () => {
  const user = userEvent.setup();
  for (const field of getFields()) {
    await user.click(field);
    await user.tab();
  }
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(changeButton()).toBeDisabled();

  const [current] = getFields();
  await user.type(current, "temporary");
  await user.clear(current);
  await user.tab();

  expect(current).toBeRequired();
  expect(current).toHaveAccessibleDescription("Password is required.");
});

it("clears validation and remasks the fields on return to Settings", () => {
  const [, replacement] = getFields();
  fireEvent.change(replacement, { target: { value: "short" } });
  fireEvent.blur(replacement);
  fireEvent.click(screen.getByRole("button", { name: "Show new password" }));
  expect(replacement).toHaveAccessibleDescription("Use at least 6 characters.");
  expect(replacement).toHaveAttribute("type", "text");

  renderedForm.rerender(<Activity mode="hidden"><ChangePasswordForm /></Activity>);
  renderedForm.rerender(<Activity mode="visible"><ChangePasswordForm /></Activity>);

  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(getFields().every(({ value, type }) => value === "" && type === "password")).toBe(true);
});

it("describes an incorrect current password inline and retains the form values", async () => {
  vi.mocked(changePassword).mockResolvedValue("oldPasswordIncorrect");
  const fields = fillForm();
  fireEvent.click(changeButton());

  await screen.findByText("Current password is incorrect.");
  expect(fields[0]).toHaveAccessibleDescription("Current password is incorrect.");
  expect(fields.every(({ value }, index) => value === (index ? newValue : currentValue))).toBe(true);
  expect(changeButton()).toBeDisabled();
  fireEvent.change(fields[0], { target: { value: `${currentValue}a` } });
  expect(changeButton()).toBeEnabled();
});

it("preserves values and allows retrying after an API failure", async () => {
  vi.mocked(changePassword).mockResolvedValue("unavailable");
  const fields = fillForm();
  fireEvent.click(changeButton());

  expect(await screen.findByRole("alert")).toHaveTextContent("Could not change your password. Please try again.");
  expect(fields.every(({ value }, index) => value === (index ? newValue : currentValue))).toBe(true);
  expect(changeButton()).toBeEnabled();
});

it("blocks duplicate submits and clears and masks the fields on success", async () => {
  let finish!: (result: ChangePasswordResult) => void;
  vi.mocked(changePassword).mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  const fields = fillForm();
  fireEvent.click(screen.getByRole("button", { name: "Show password" }));
  const form = screen.getByRole("form", { name: "Change password" });
  fireEvent.submit(form);
  fireEvent.submit(form);

  expect(changePassword).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("button", { name: "CHANGING…" })).toBeDisabled();
  await act(async () => finish("updated"));

  expect(screen.getByRole("status")).toHaveTextContent("Password changed successfully.");
  expect(fields.every(({ value, type }) => value === "" && type === "password")).toBe(true);
  expect(changeButton()).toBeDisabled();
});
