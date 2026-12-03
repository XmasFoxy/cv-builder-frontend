import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { createEmployeeCv, type CreateCvResult } from "./create-cv-action";
import { CreateCvDialog } from "./create-cv-dialog";

vi.mock("./create-cv-action", () => ({ createEmployeeCv: vi.fn() }));

const draft = {
  name: "Engineer",
  education: "University",
  description: "Builds web apps.",
};

beforeEach(() => vi.resetAllMocks());

it("opens a blank modal by keyboard, keeps focus inside, and returns focus on Escape", async () => {
  const user = userEvent.setup();
  render(<><button type="button">Unrelated action</button><CreateCvDialog /></>);
  const trigger = screen.getByRole("button", { name: "Create CV" });
  trigger.focus();
  await user.keyboard("[Enter]");

  const dialog = await screen.findByRole("dialog", { name: "Create CV" });
  const form = within(dialog);
  const name = form.getByRole("textbox", { name: "Name" });
  const education = form.getByRole("textbox", { name: "Education" });
  const description = form.getByRole("textbox", { name: "Description" });
  const cancel = form.getByRole("button", { name: "Cancel" });
  expect(name).toHaveValue("");
  expect(form.getByRole("button", { name: "Create" })).toBeDisabled();
  await waitFor(() => expect(name).toHaveFocus());

  for (const control of [education, description, cancel, name]) {
    await user.tab();
    await waitFor(() => expect(control).toHaveFocus());
  }
  for (const control of [cancel, description, education, name]) {
    await user.tab({ shift: true });
    await waitFor(() => expect(control).toHaveFocus());
  }
  expect(name).toHaveAccessibleDescription("Name is required");
  await user.keyboard("[Escape]");

  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  await waitFor(() => expect(trigger).toHaveFocus());
  expect(createEmployeeCv).not.toHaveBeenCalled();
});

it("discards the draft when cancelling", async () => {
  const user = userEvent.setup();
  render(<CreateCvDialog />);
  const trigger = screen.getByRole("button", { name: "Create CV" });
  await user.click(trigger);
  let form = within(await screen.findByRole("dialog", { name: "Create CV" }));
  await user.type(form.getByRole("textbox", { name: "Name" }), "Discarded draft");
  await user.click(form.getByRole("button", { name: "Cancel" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  await waitFor(() => expect(trigger).toHaveFocus());

  await user.click(trigger);
  form = within(await screen.findByRole("dialog", { name: "Create CV" }));
  expect(form.getByRole("textbox", { name: "Name" })).toHaveValue("");
  expect(createEmployeeCv).not.toHaveBeenCalled();
});

it("keeps the draft after a failure and closes after one successful retry", async () => {
  const pending = Promise.withResolvers<CreateCvResult>();
  vi.mocked(createEmployeeCv).mockResolvedValueOnce("unavailable").mockReturnValueOnce(pending.promise);
  const user = userEvent.setup();
  render(<CreateCvDialog />);
  const trigger = screen.getByRole("button", { name: "Create CV" });
  await user.click(trigger);

  const form = within(await screen.findByRole("dialog", { name: "Create CV" }));
  const name = form.getByRole("textbox", { name: "Name" });
  const education = form.getByRole("textbox", { name: "Education" });
  const description = form.getByRole("textbox", { name: "Description" });
  const submit = form.getByRole("button", { name: "Create" });
  await user.type(name, draft.name);
  await user.type(education, draft.education);
  await user.type(description, draft.description);
  await waitFor(() => expect(submit).toBeEnabled());
  await user.click(submit);

  expect(await form.findByRole("alert")).toHaveTextContent("Failed to create CV");
  expect(name).toHaveValue(draft.name);
  expect(education).toHaveValue(draft.education);
  expect(description).toHaveValue(draft.description);

  await user.click(submit);
  expect(form.getByRole("button", { name: "Creating…" })).toBeDisabled();
  await user.keyboard("[Escape]");
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  expect(vi.mocked(createEmployeeCv).mock.calls).toEqual([[draft], [draft]]);

  await act(async () => pending.resolve({ id: "17" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  await waitFor(() => expect(trigger).toHaveFocus());
});
