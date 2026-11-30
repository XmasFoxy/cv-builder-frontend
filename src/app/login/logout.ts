"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { clearSession } from "@/lib/session-cookies";

export async function signOut() {
  clearSession(await cookies());
  redirect("/login");
}
