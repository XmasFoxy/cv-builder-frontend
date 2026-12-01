"use server";

import { cookies } from "next/headers";

import { isLocale, localeCookie } from "@/lib/i18n/locales";

export async function changeLanguage(value: unknown) {
  if (!isLocale(value)) return false;

  (await cookies()).set(localeCookie, value, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 365 * 24 * 60 * 60,
  });
  return true;
}
