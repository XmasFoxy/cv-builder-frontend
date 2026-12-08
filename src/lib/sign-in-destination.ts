import { cvCreatePath, isCvId } from "@/app/(dashboard)/cvs/cvs-url";
import { isEmployeeId } from "@/app/(dashboard)/employees/employees-url";

export const verificationPath = "/verify-email";
export const profileVerificationPath = "/verify-email?from=profile";
export const settingsPath = "/settings";
export const dashboardPaths = ["/employees", "/skills", "/languages", "/cvs", "/profile", settingsPath] as const;

function splitDestination(destination: string) {
  const queryStart = destination.indexOf("?");
  return queryStart < 0 ? [destination, ""] : [destination.slice(0, queryStart), destination.slice(queryStart + 1)];
}

function cvPage(path: string) {
  if (path === "/cvs" || path === cvCreatePath) return true;
  const match = /^\/cvs\/([1-9]\d*)(?:\/(?:skills|projects|preview))?$/.exec(path);
  return match?.[0] === path && isCvId(match[1]);
}

function pathWithQuery(path: string, query: string) {
  const params = new URLSearchParams(query);
  return params.size ? `${path}?${params}` : path;
}

function signInDestination(destination: string | null) {
  if (destination === verificationPath || destination === profileVerificationPath || destination === settingsPath ||
    destination === "/skills" || destination === "/languages") return destination;
  const [path, query] = splitDestination(destination ?? "");
  return cvPage(path) ? pathWithQuery(path, query) : null;
}

export function loginHref(path: string) {
  const next = signInDestination(path);
  return next ? `/login?next=${encodeURIComponent(next)}` : "/login";
}

export function afterSignIn(path: string | null) {
  return signInDestination(path) ?? "/employees";
}

export function sessionRefreshDestination(destination: string | null) {
  const next = signInDestination(destination);
  if (next) return next;
  const [path, query] = splitDestination(destination ?? "");
  const profile = /^\/employees\/([1-9]\d*)(?:\/(?:skills|languages))?$/.exec(path);
  if (path === "/employees" || (profile?.[0] === path && isEmployeeId(profile[1]))) return pathWithQuery(path, query);
  if (path === verificationPath) return path;
  return dashboardPaths.find((allowed) => allowed === path) ?? "/employees";
}
