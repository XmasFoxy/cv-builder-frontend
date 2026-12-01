import type { Locale } from "./locales";
import { authMessages } from "./messages/auth";
import { commonMessages } from "./messages/common";
import { cvMessages } from "./messages/cvs";
import { employeeMessages } from "./messages/employees";
import { qualificationMessages } from "./messages/qualifications";
import { validationMessages } from "./messages/validation";

const messages = { ...commonMessages, ...authMessages, ...employeeMessages, ...cvMessages, ...qualificationMessages, ...validationMessages };

const aliases: Readonly<Record<string, keyof typeof messages>> = {
  "Loading...": "Loading…",
  "New password": "New Password",
  "Confirm password": "Confirm Password",
  "Enter a valid email address": "Invalid email",
  "Password must be at least 6 characters long": "Password must be at least 6 characters",
  "Use at least 6 characters.": "Password must be at least 6 characters",
  "Choose a password different from your current password.": "New password must be different from the current password",
  "Please confirm your password": "Confirm password is required",
  "Till now": "Present",
  "Failed to load profile information": "Failed to load profile",
  "Language Proficiency": "Language proficiency",
  "Skill mastery is required": "Select skill mastery",
  "Language proficiency is required": "Select language proficiency",
  "Failed to load the skill catalog": "Failed to load skills",
  "Failed to load the language catalog": "Failed to load languages",
  "No more skills available from your profile.": "No more skills available.",
  "Edit language": "Update language",
  "Novice": "Beginner",
  "Competent": "Intermediate",
  "Proficient": "Advanced",
  "This skill is no longer on your profile.": "Entry is no longer available.",
  "This skill is no longer on the CV.": "Entry is no longer available.",
  "This language is no longer on your profile.": "Entry is no longer available.",
  "This project is no longer available in the catalog.": "Entry is no longer available.",
  "This project is no longer on the CV.": "Entry is no longer available.",
  "Failed to add project. Please try again.": "Could not save the changes. Please try again.",
  "Failed to update project. Please try again.": "Could not save the changes. Please try again.",
  "Failed to remove project. Please try again.": "Could not save the changes. Please try again.",
  "Failed to add skill. Please try again.": "Could not save the changes. Please try again.",
  "Failed to update skill. Please try again.": "Could not save the changes. Please try again.",
  "Failed to remove skills. Please try again.": "Could not save the changes. Please try again.",
  "Failed to add language. Please try again.": "Could not save the changes. Please try again.",
  "Failed to update language. Please try again.": "Could not save the changes. Please try again.",
  "Failed to remove languages. Please try again.": "Could not save the changes. Please try again.",
  "{count} skill removed": "{count} skills removed",
  "{count} language removed": "{count} languages removed",
  "Loading": "Loading…",
  "Loading skills…": "Loading…",
  "Loading languages…": "Loading…",
  "Retrying…": "Retry",
  "Sign in again to verify your email.": "Your session has expired. Sign in to continue.",
  "Your session expired. Sign in again to upload an avatar.": "Your session has expired. Sign in to continue.",
  "Failed to send verification email. Please try again.": "Failed to send verification email",
};

// English text also serves as the message key and fallback.
type Message = keyof typeof messages;
export type MessageValues = Readonly<Record<string, string | number>>;

export function translate(locale: Locale, message: string, values?: MessageValues) {
  const key = Object.hasOwn(aliases, message) ? aliases[message] : message;
  const unpunctuated = key.endsWith(".") ? key.slice(0, -1) : key;
  const translations = Object.hasOwn(messages, key) ? messages[key as Message]
    : Object.hasOwn(messages, unpunctuated) ? messages[unpunctuated as Message] : undefined;
  const template = locale === "en" ? message : translations?.[locale] ?? message;
  return values ? template.replace(/\{(\w+)\}/g, (placeholder, name: string) => (
    Object.hasOwn(values, name) ? String(values[name]) : placeholder
  )) : template;
}
