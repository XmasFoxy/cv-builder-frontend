import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { EmployeeAvatarUpload } from "./employee-avatar-upload";
import { prepareAvatarUpload } from "./prepare-avatar-upload";
import { uploadEmployeeAvatar } from "./upload-employee-avatar";

vi.mock("./upload-employee-avatar", () => ({ uploadEmployeeAvatar: vi.fn() }));
vi.mock("./prepare-avatar-upload", () => ({ prepareAvatarUpload: vi.fn() }));
const upload = vi.mocked(uploadEmployeeAvatar);
const prepare = vi.mocked(prepareAvatarUpload);

const currentAvatar = "https://example.test/previous.png";
const nextAvatar = "https://example.test/latest.png";
const png = new File(["image"], "avatar.png", { type: "image/png" });

beforeEach(() => {
  upload.mockReset();
  prepare.mockReset().mockImplementation(async (file) => file);
});

function renderUpload(src: string | null = currentAvatar) {
  const view = render(<EmployeeAvatarUpload userId="17" src={src} initials="AL" />);
  return {
    ...view,
    button: screen.getByRole("button", { name: "Upload avatar image" }),
    input: screen.getByLabelText("Choose avatar image"),
  };
}

it("opens the file picker via the keyboard and uploads automatically while retaining focus", async () => {
  const { container, button, input } = renderUpload(null);
  const openPicker = vi.spyOn(input, "click");
  const user = userEvent.setup();
  let finishUpload!: (result: { avatar: string }) => void;
  upload.mockReturnValue(new Promise<{ avatar: string }>((resolve) => { finishUpload = resolve; }));

  expect(screen.getByText("AL")).toBeVisible();
  await user.tab();
  expect(button).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(openPicker).toHaveBeenCalledOnce();
  fireEvent.change(input, { target: { files: [png] } });

  await waitFor(() => expect(upload).toHaveBeenCalledOnce());
  expect(upload.mock.calls[0][0]).toBe("17");
  expect(upload.mock.calls[0][1].get("avatar")).toMatchObject({ name: png.name, type: png.type });
  expect(screen.getByRole("status")).toHaveTextContent("Uploading avatar");
  expect(button).toHaveAttribute("aria-disabled", "true");
  expect(button).toHaveFocus();
  expect(input).toBeDisabled();
  expect(screen.getByText("AL")).toBeVisible();

  finishUpload({ avatar: nextAvatar });
  expect(await screen.findByText("Avatar updated.")).toBeVisible();
  const image = container.querySelector("img")!;
  expect(image).toHaveAttribute("src", nextAvatar);
  fireEvent.load(image);
  expect(screen.queryByText("AL")).not.toBeInTheDocument();
  expect(button).toHaveFocus();
});

it.each([
  ["avatar.PNG", "image/png"],
  ["avatar.jpg", "image/jpeg"],
  ["avatar.jpeg", ""],
  ["avatar.gif", "image/gif"],
])("accepts %s at the 5 MB limit and replaces the existing avatar", async (name, type) => {
  const { container, input } = renderUpload();
  upload.mockResolvedValue({ avatar: nextAvatar });
  const user = userEvent.setup({ applyAccept: false });
  const file = new File([new Uint8Array(5 * 1024 * 1024)], name, { type });

  await user.upload(input, file);
  expect(await screen.findByText("Avatar updated.")).toBeVisible();
  expect(container.querySelector("img")).toHaveAttribute("src", nextAvatar);
});

it.each([
  [new File([new Uint8Array(5 * 1024 * 1024 + 1)], "oversized.png", { type: "image/png" }), /size must not exceed/],
  [new File(["image"], "avatar.svg", { type: "image/svg+xml" }), /choose a valid PNG/i],
  [new File(["text"], "avatar.png", { type: "text/plain" }), /choose a valid PNG/i],
  [new File([], "empty.png", { type: "image/png" }), /choose a valid PNG/i],
])("shows file validation beside the control and retains the existing avatar", async (file, message) => {
  const { container, button, input } = renderUpload();
  await userEvent.setup({ applyAccept: false }).upload(input, file);
  expect(screen.getByRole("alert")).toHaveTextContent(message);
  expect(button).toHaveAccessibleDescription(message);
  expect(upload).not.toHaveBeenCalled();
  expect(container.querySelector("img")).toHaveAttribute("src", currentAvatar);
});

it("keeps the avatar on a rejected upload and allows retrying the same file", async () => {
  const { container, input } = renderUpload();
  const user = userEvent.setup();
  upload.mockRejectedValueOnce(new Error("Network error")).mockResolvedValueOnce({ avatar: nextAvatar });
  await user.upload(input, png);
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not upload the avatar. Try again.");
  expect(container.querySelector("img")).toHaveAttribute("src", currentAvatar);
  await user.upload(input, png);
  expect(await screen.findByText("Avatar updated.")).toBeVisible();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(container.querySelector("img")).toHaveAttribute("src", nextAvatar);
});

it("rejects an image that cannot be decoded before submitting", async () => {
  const { container, input } = renderUpload();
  prepare.mockResolvedValue(null);
  await userEvent.upload(input, png);
  expect(await screen.findByRole("alert")).toHaveTextContent("Choose a valid PNG, JPG, JPEG or GIF image.");
  expect(container.querySelector("img")).toHaveAttribute("src", currentAvatar);
  expect(upload).not.toHaveBeenCalled();
});

it("reports invalid image contents returned by GraphQL", async () => {
  const { container, input } = renderUpload();
  upload.mockResolvedValue("invalidImage");
  await userEvent.upload(input, png);
  expect(await screen.findByRole("alert")).toHaveTextContent("Choose a valid PNG, JPG, JPEG or GIF image.");
  expect(container.querySelector("img")).toHaveAttribute("src", currentAvatar);
});
