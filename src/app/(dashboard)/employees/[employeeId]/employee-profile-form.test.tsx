import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { sendVerificationEmail } from "@/app/verify-email/actions";
import { useVerificationNotice } from "@/store/use-verification-notice";
import { saveEmployeeProfile } from "./employee-profile-actions";
import { EmployeeProfileForm } from "./employee-profile-form";
import type { EmployeeProfile } from "./employee-profile-data";

vi.mock("./employee-profile-actions", () => ({ saveEmployeeProfile: vi.fn() }));
vi.mock("@/app/verify-email/actions", () => ({ sendVerificationEmail: vi.fn() }));
const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
beforeEach(() => {
  vi.resetAllMocks();
  useVerificationNotice.setState({ sent: false });
});

const options = {
  departments: [{ id: "3", name: "Frontend" }, { id: "5", name: "Design" }],
  positions: [{ id: "4", name: "Developer" }],
};
const employee: EmployeeProfile = {
  id: "17", email: "ada@example.test", created_at: "1705190400000", is_verified: false,
  profile: { first_name: "Ada", last_name: "Lovelace", avatar: null },
  department: options.departments[0], position: options.positions[0],
};

it("saves the four values and disables Update once the new values have been saved", async () => {
  vi.mocked(saveEmployeeProfile).mockResolvedValue("updated");
  render(<EmployeeProfileForm employee={employee} options={options} canVerifyEmail />);
  const user = userEvent.setup();
  const update = screen.getByRole("button", { name: "Update" });
  expect(update).toBeDisabled();
  await user.selectOptions(screen.getByRole("combobox", { name: "Department" }), "5");
  await waitFor(() => expect(update).toBeEnabled());
  await user.click(update);
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Profile updated"));
  screen.getByRole("button", { name: "Close" }).focus();
  await user.keyboard("[Enter]");
  expect(screen.queryByText("Profile updated")).not.toBeInTheDocument();
  expect(update).toBeDisabled();
  expect(saveEmployeeProfile).toHaveBeenCalledWith("17", {
    first_name: "Ada", last_name: "Lovelace", departmentId: "5", positionId: "4",
  });
});

it("displays validation inline and retains edits when saving fails", async () => {
  vi.mocked(saveEmployeeProfile).mockResolvedValue("unavailable");
  render(<EmployeeProfileForm employee={employee} options={options} canVerifyEmail />);
  const firstName = screen.getByRole("textbox", { name: "First Name" });
  const update = screen.getByRole("button", { name: "Update" });
  fireEvent.change(firstName, { target: { value: " " } });
  await waitFor(() => expect(firstName).toHaveAccessibleDescription("First name is required"));
  expect(update).toBeDisabled();
  fireEvent.change(firstName, { target: { value: "Grace" } });
  await waitFor(() => expect(update).toBeEnabled());
  await userEvent.click(update);
  expect(await screen.findByRole("alert")).toHaveTextContent("Failed to update profile");
  expect(firstName).toHaveValue("Grace");
});

it("dismisses the save notice automatically while the profile stays open", async () => {
  vi.mocked(saveEmployeeProfile).mockResolvedValue("updated");
  render(<EmployeeProfileForm employee={employee} options={options} canVerifyEmail />);
  const update = screen.getByRole("button", { name: "Update" });
  fireEvent.change(screen.getByRole("textbox", { name: "First Name" }), { target: { value: "Grace" } });
  await waitFor(() => expect(update).toBeEnabled());

  vi.useFakeTimers();
  try {
    await act(async () => { fireEvent.click(update); });
    expect(screen.getByRole("status")).toHaveTextContent("Profile updated");
    act(() => { vi.advanceTimersByTime(4_999); });
    expect(screen.getByRole("status")).toHaveTextContent("Profile updated");
    act(() => { vi.advanceTimersByTime(1); });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(screen.getByRole("textbox", { name: "First Name" })).toHaveValue("Grace");
  } finally {
    vi.useRealTimers();
  }
});

it("requires all four fields only when saving the employee's own profile", async () => {
  render(<EmployeeProfileForm employee={employee} options={options} canVerifyEmail />);
  fireEvent.change(screen.getByRole("textbox", { name: "First Name" }), { target: { value: "" } });
  fireEvent.change(screen.getByRole("textbox", { name: "Last Name" }), { target: { value: "" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Department" }), { target: { value: "" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Position" }), { target: { value: "" } });
  expect(await screen.findAllByText(/is required/)).toHaveLength(4);
  expect(screen.getByRole("button", { name: "Update" })).toBeDisabled();
  expect(saveEmployeeProfile).not.toHaveBeenCalled();
});

it("awaits delivery, prevents duplicate sends, and opens verification after success", async () => {
  const delivery = Promise.withResolvers<Awaited<ReturnType<typeof sendVerificationEmail>>>();
  vi.mocked(sendVerificationEmail).mockReturnValue(delivery.promise);
  render(<EmployeeProfileForm employee={employee} options={options} canVerifyEmail />);
  const button = screen.getByRole("button", { name: "Verify email" });

  button.focus();
  await userEvent.keyboard("{Enter}{Enter}");
  expect(button).toBeDisabled();
  expect(sendVerificationEmail).toHaveBeenCalledExactlyOnceWith();
  expect(push).not.toHaveBeenCalled();
  expect(saveEmployeeProfile).not.toHaveBeenCalled();

  delivery.resolve("sent");
  await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith("/verify-email?from=profile"));
  expect(useVerificationNotice.getState().sent).toBe(true);
});

it("keeps edits and stays on Profile after a delivery failure", async () => {
  vi.mocked(sendVerificationEmail).mockResolvedValue("unavailable");
  render(<EmployeeProfileForm employee={employee} options={options} canVerifyEmail />);
  const firstName = screen.getByRole("textbox", { name: "First Name" });
  const verify = screen.getByRole("button", { name: "Verify email" });
  fireEvent.change(firstName, { target: { value: "Grace" } });

  await userEvent.click(verify);
  expect(await screen.findByRole("alert")).toHaveTextContent("Failed to send verification email");
  expect(verify).toBeEnabled();
  expect(firstName).toHaveValue("Grace");
  expect(push).not.toHaveBeenCalled();
  expect(useVerificationNotice.getState().sent).toBe(false);
});
