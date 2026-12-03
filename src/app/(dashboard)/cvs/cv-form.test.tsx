import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { EditableCvForm } from "./cv-form";
import { updateEmployeeCv } from "./manage-cv-actions";

vi.mock("./manage-cv-actions", () => ({ updateEmployeeCv: vi.fn() }));

it("keeps direct CV editing available with its Update action and success status", async () => {
  vi.mocked(updateEmployeeCv).mockResolvedValue("updated");
  render(<EditableCvForm cv={{
    id: "17", name: "Frontend engineer", education: "University", description: "Application development",
  }} />);
  const user = userEvent.setup();
  const button = screen.getByRole("button", { name: "Update" });

  expect(button).toBeDisabled();
  await user.type(screen.getByRole("textbox", { name: "Name" }), " II");
  await user.click(button);

  expect(await screen.findByRole("status")).toHaveTextContent("CV updated");
  expect(updateEmployeeCv).toHaveBeenCalledExactlyOnceWith("17", {
    name: "Frontend engineer II", education: "University", description: "Application development",
  });
  await waitFor(() => expect(button).toBeDisabled());
});
