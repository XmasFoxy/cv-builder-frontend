import { cookies } from "next/headers";

import { localeCookie, resolveLocale } from "./locales";

export async function getRequestLocale() {
  return resolveLocale((await cookies()).get(localeCookie)?.value);
}
