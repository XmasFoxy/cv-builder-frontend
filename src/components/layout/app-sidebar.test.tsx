import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { LanguageProvider } from "@/components/providers/language-provider";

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

it("localizes sidebar links and the keyboard-accessible profile menu", async () => {
  render(<LanguageProvider locale="uk"><AppSidebar /></LanguageProvider>);
  const user = userEvent.setup();

  const navigation = screen.getByRole("navigation", { name: "Основна навігація" });
  expect(navigation).toHaveTextContent("Співробітники");
  screen.getByRole("button", { name: "Мій профіль" }).focus();
  await user.keyboard("[Enter]");

  expect(await screen.findByRole("menuitem", { name: "Налаштування" })).toHaveAttribute("href", "/settings");
  expect(screen.getByRole("menuitem", { name: "Вийти" })).toHaveAttribute("form", "sidebar-logout");
});

it("uses the current employee name and keeps the profile menu identifiable when collapsed", async () => {
  const user = userEvent.setup();
  const { rerender } = render(<AppSidebar name="Ada Lovelace" />);
  const trigger = screen.getByRole("button", { name: "Open profile menu for Ada Lovelace" });
  expect(trigger).toHaveTextContent("Ada Lovelace");

  rerender(<AppSidebar name="Ada Byron" />);
  await user.click(screen.getByRole("button", { name: "Collapse sidebar" }));
  const collapsedTrigger = screen.getByRole("button", { name: "Open profile menu for Ada Byron" });
  expect(collapsedTrigger).toHaveAttribute("title", "Ada Byron");
  await user.click(collapsedTrigger);
  expect(await screen.findByRole("menuitem", { name: "Profile" })).toHaveAttribute("href", "/profile");
});

it("uses the latest saved avatar on the profile menu button", () => {
  const initialAvatar = "https://avatar.example.test/initial.png";
  const updatedAvatar = "https://avatar.example.test/updated.png";
  const { rerender } = render(<AppSidebar name="Ada Lovelace" avatar={initialAvatar} />);
  const trigger = screen.getByRole("button", { name: "Open profile menu for Ada Lovelace" });
  expect(trigger.querySelector("img")).toHaveAttribute("src", initialAvatar);

  rerender(<AppSidebar name="Ada Lovelace" avatar={updatedAvatar} />);
  expect(trigger.querySelector("img")).toHaveAttribute("src", updatedAvatar);
});
