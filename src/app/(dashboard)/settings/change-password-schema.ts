import { z } from "zod";

const minPasswordMessage = "Use at least 6 characters.";
const samePasswordMessage = "Choose a password different from your current password.";
const mismatchMessage = "Passwords do not match.";

function newPasswordField(requiredMessage: string) {
  return z.string().min(1, requiredMessage)
    // Match the API's character count for supplementary characters and presentation selectors.
    .pipe(z.string().refine((value) => [...value.replace(/([^\uFE0E\uFE0F])[\uFE0E\uFE0F]/g, "$1")].length >= 6, minPasswordMessage));
}

export const changePasswordSchema = z.object({
  oldPassword: z.string().min(1, "Password is required."),
  newPassword: newPasswordField("New password is required."),
  confirmPassword: newPasswordField("Confirm password is required."),
}).refine(({ oldPassword, newPassword }) => !newPassword || oldPassword !== newPassword, {
  path: ["newPassword"],
  message: samePasswordMessage,
}).refine(({ newPassword, confirmPassword }) => !confirmPassword || newPassword === confirmPassword, {
  path: ["confirmPassword"],
  message: mismatchMessage,
});

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
export type PasswordFieldName = keyof ChangePasswordValues;

export const passwordFieldErrors = {
  oldPasswordIsRequired: { field: "oldPassword", message: "Password is required." },
  oldPasswordIncorrect: { field: "oldPassword", message: "Current password is incorrect." },
  newPasswordIsRequired: { field: "newPassword", message: "New password is required." },
  newPasswordTooShort: { field: "newPassword", message: minPasswordMessage },
  oldPasswordSameNewPassword: { field: "newPassword", message: samePasswordMessage },
  confirmPasswordIsRequired: { field: "confirmPassword", message: "Confirm password is required." },
  confirmPasswordTooShort: { field: "confirmPassword", message: minPasswordMessage },
  confirmPasswordMismatch: { field: "confirmPassword", message: mismatchMessage },
} satisfies Record<string, { field: PasswordFieldName; message: string }>;

type PasswordFieldErrorCode = keyof typeof passwordFieldErrors;

export function isPasswordFieldError(code: string): code is PasswordFieldErrorCode {
  return Object.hasOwn(passwordFieldErrors, code);
}

export type ChangePasswordResult = "updated" | "expired" | "unavailable" | "invalid" | PasswordFieldErrorCode;
