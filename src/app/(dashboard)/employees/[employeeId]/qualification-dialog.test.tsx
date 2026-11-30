import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { changeQualification } from "./qualification-actions";
import { EmployeeLanguages, EmployeeSkills } from "./employee-qualifications";

vi.mock("./qualification-actions", () => ({ changeQualification: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
beforeEach(() => vi.resetAllMocks());

it("validates both required skill fields, filters assigned entries and sends catalog category and mastery", async () => {
  vi.mocked(changeQualification).mockResolvedValue("saved");
  const user = userEvent.setup();
  const skills: Parameters<typeof EmployeeSkills>[0] = {
    userId: "17",
    name: "Ada Lovelace",
    categories: [{ id: "3", name: "Frontend", order: 1 }],
    skills: [{ name: "CSS", categoryId: "3", mastery: "Novice" }],
    catalog: [{ id: "4", name: "CSS", category: { id: "3" } }, { id: "5", name: "React", category: { id: "3" } }],
  };
  const view = render(<EmployeeSkills {...skills} />);
  await user.click(screen.getByRole("button", { name: "Add skill" }));
  const dialog = within(await screen.findByRole("dialog", { name: "Add skill" }));
  const skill = dialog.getByRole("combobox", { name: "Skill" });
  const mastery = dialog.getByRole("combobox", { name: "Skill Mastery" });
  const submit = dialog.getByRole("button", { name: "Add" });
  expect(submit).toBeDisabled();
  expect(dialog.queryByRole("option", { name: "CSS" })).not.toBeInTheDocument();
  await user.click(skill);
  await user.click(mastery);
  await user.click(dialog.getByRole("heading"));
  expect(skill).toHaveAccessibleDescription("Skill is required");
  expect(mastery).toHaveAccessibleDescription("Skill mastery is required");
  await user.selectOptions(skill, "5");
  expect(submit).toBeDisabled();
  await user.selectOptions(mastery, dialog.getByRole("option", { name: "Advanced" }));
  await user.click(submit);
  expect(changeQualification).toHaveBeenCalledWith("17", "skill", { action: "add", name: "React", categoryId: "3", level: "Proficient" });
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

  view.rerender(<EmployeeSkills {...skills} skills={[...skills.skills, { name: "React", categoryId: "3", mastery: "Proficient" }]} />);
  expect(within(screen.getByRole("region", { name: "Frontend" })).getByText("React").closest("li")).toHaveTextContent("Advanced");
});

it("keeps the language and proficiency when the request fails, then closes after retry", async () => {
  vi.mocked(changeQualification).mockResolvedValueOnce("unavailable").mockResolvedValueOnce("saved");
  const user = userEvent.setup();
  render(<EmployeeLanguages name="Ada" userId="17" languages={[]} catalog={[{ id: "6", name: "French" }]} />);
  await user.click(screen.getByRole("button", { name: "Add language" }));
  const dialog = within(await screen.findByRole("dialog", { name: "Add language" }));
  const language = dialog.getByRole("combobox", { name: "Language" });
  const proficiency = dialog.getByRole("combobox", { name: "Language Proficiency" });
  await user.selectOptions(language, "6");
  await user.selectOptions(proficiency, "B2");
  const submit = dialog.getByRole("button", { name: "Add" });
  await user.click(submit);
  expect(await dialog.findByRole("alert")).toHaveTextContent("Failed to add language");
  expect(language).toHaveValue("6");
  expect(proficiency).toHaveValue("B2");
  await user.click(submit);
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(changeQualification).toHaveBeenLastCalledWith("17", "language", { action: "add", name: "French", level: "B2" });
});

it("edits a standalone skill with a locked name and keeps its mastery on failure", async () => {
  vi.mocked(changeQualification).mockResolvedValueOnce("unavailable").mockResolvedValueOnce("saved");
  const user = userEvent.setup();
  render(<EmployeeSkills userId="17" skills={[{ name: "Git", categoryId: null, mastery: "Competent" }]}
    categories={[]} catalog={[]} />);
  const row = screen.getByRole("button", { name: "Git Competent" });
  row.focus();
  await user.keyboard("{Enter}");
  const dialog = within(await screen.findByRole("dialog", { name: "Update skill" }));
  expect(dialog.getByRole("combobox", { name: "Skill" })).toBeDisabled();
  const mastery = dialog.getByRole("combobox", { name: "Skill Mastery" });
  expect(mastery).toHaveFocus();
  expect(mastery).toHaveValue("Competent");
  expect(dialog.getAllByRole("option").slice(-5).map((option) => option.textContent)).toEqual([
    "Novice", "Advanced", "Competent", "Proficient", "Expert",
  ]);
  await user.selectOptions(mastery, "Expert");
  const update = dialog.getByRole("button", { name: "Update" });
  await user.click(update);
  expect(await dialog.findByRole("alert")).toHaveTextContent("Failed to update skill");
  expect(mastery).toHaveValue("Expert");
  await user.click(update);
  expect(changeQualification).toHaveBeenLastCalledWith("17", "skill", { action: "update", name: "Git", categoryId: null, level: "Expert" });
  await waitFor(() => expect(row).toHaveFocus());
});

it("blocks a stale duplicate and keeps the selection when the API rejects it", async () => {
  vi.mocked(changeQualification).mockResolvedValue("duplicate");
  const user = userEvent.setup();
  render(<EmployeeLanguages userId="17" languages={[]} catalog={[{ id: "4", name: "Italian" }]} />);
  expect(screen.getByText("No languages added yet")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Remove languages" })).toBeDisabled();
  const trigger = screen.getByRole("button", { name: "Add language" });
  await user.click(trigger);
  const dialog = within(await screen.findByRole("dialog", { name: "Add language" }));
  const language = dialog.getByRole("combobox", { name: "Language" });
  const proficiency = dialog.getByRole("combobox", { name: "Language Proficiency" });
  await user.selectOptions(language, "4");
  await user.selectOptions(proficiency, "Native");
  await user.click(dialog.getByRole("button", { name: "Add" }));
  expect(await dialog.findByRole("alert")).toHaveTextContent("This language has already been added.");
  expect(language).toHaveValue("4");
  expect(proficiency).toHaveValue("Native");
  await user.keyboard("{Escape}");
  await waitFor(() => expect(trigger).toHaveFocus());
});

it("keeps selection across confirmation cancellation and failed removal, then clears it after retry", async () => {
  const user = userEvent.setup();
  const languages = [{ name: "French", proficiency: "A2" }, { name: "English", proficiency: "C1" }] as const;
  const view = render(<EmployeeLanguages userId="17" languages={[...languages]} catalog={[]} />);
  vi.mocked(changeQualification).mockResolvedValueOnce("unavailable").mockImplementationOnce(async () => {
    view.rerender(<EmployeeLanguages userId="17" languages={[]} catalog={[]} />);
    return "saved";
  });
  const remove = screen.getByRole("button", { name: "Remove languages" });
  await user.click(remove);
  expect(screen.getByRole("button", { name: "French A2" })).toHaveFocus();
  expect(screen.getByRole("button", { name: "Remove (0)" })).toBeDisabled();
  expect(screen.queryByRole("button", { name: "Add language" })).not.toBeInTheDocument();
  await user.keyboard(" ");
  await user.click(screen.getByRole("button", { name: "English C1", pressed: false }));
  expect(screen.getAllByRole("button", { pressed: true })).toHaveLength(2);
  const count = screen.getByRole("button", { name: "Remove (2)" });
  await user.click(count);
  let dialog = within(await screen.findByRole("dialog", { name: "Remove language" }));
  expect(dialog.getByText("Are you sure you want to remove 2 languages?")).toBeInTheDocument();
  await user.click(dialog.getByRole("button", { name: "Cancel" }));
  await waitFor(() => expect(count).toHaveFocus());
  expect(changeQualification).not.toHaveBeenCalled();
  await user.click(count);
  dialog = within(await screen.findByRole("dialog", { name: "Remove language" }));
  const confirm = dialog.getByRole("button", { name: "Confirm" });
  await user.click(confirm);
  expect(await dialog.findByRole("alert")).toHaveTextContent("Failed to remove languages");
  await user.click(confirm);
  expect(changeQualification).toHaveBeenLastCalledWith("17", "language", { action: "remove", names: ["French", "English"] });
  await waitFor(() => expect(screen.getByRole("button", { name: "Remove languages" })).toBeDisabled());
  expect(screen.getByText("No languages added yet")).toBeInTheDocument();
});

it("clears skill selection on exit and leaves update and removal available when the catalog fails", async () => {
  const user = userEvent.setup();
  render(<EmployeeSkills userId="17" skills={[{ name: "Git", categoryId: null, mastery: "Expert" }]}
    categories={[]} catalog={null} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Failed to load the skill catalog");
  expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Add skill" })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Remove skills" }));
  await user.click(screen.getByRole("button", { name: "Git Expert" }));
  expect(screen.getByRole("button", { name: "Delete (1)" })).toBeEnabled();
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  const remove = screen.getByRole("button", { name: "Remove skills" });
  expect(remove).toHaveFocus();
  await user.click(remove);
  expect(screen.getByRole("button", { name: "Delete (0)" })).toBeDisabled();
});
