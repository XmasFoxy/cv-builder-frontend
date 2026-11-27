export const verificationPath = "/verify-email";
export const settingsPath = "/settings";

function preservesDestination(path: string | null) {
  return path === verificationPath || path === settingsPath || path === "/skills" || path === "/languages";
}

export function loginHref(path: string) {
  return preservesDestination(path) ? `/login?next=${encodeURIComponent(path)}` : "/login";
}

export function afterSignIn(path: string | null) {
  return preservesDestination(path) ? path : "/employees";
}
