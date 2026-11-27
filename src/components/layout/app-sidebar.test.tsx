import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { AppSidebar } from "./app-sidebar";

vi.mock("next/navigation", () => ({ usePathname: () => "/settings" }));
vi.mock("@/app/login/logout", () => ({ signOut: vi.fn() }));

it("opens the profile menu by keyboard and exposes the dashboard destinations", async () => {
  render(<AppSidebar />);
  const user = userEvent.setup();
  const trigger = screen.getByRole("button", { name: "My profile" });
  trigger.focus();
  await user.keyboard("[Enter]");

  expect(await screen.findByRole("menu")).toBeInTheDocument();
  expect(screen.getByRole("menuitem", { name: "Profile" })).toHaveAttribute("href", "/profile");
  const settings = screen.getByRole("menuitem", { name: "Settings" });
  expect(settings).toHaveAttribute("href", "/settings");
  expect(settings).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("menuitem", { name: "Logout" })).toHaveAttribute("form", "sidebar-logout");

  await user.keyboard("[Escape]");
  await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
  expect(trigger).toHaveFocus();
});
