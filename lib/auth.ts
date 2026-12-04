import type { AuthUser } from "./types";

const TOKEN_KEY = "dm_token";
const USER_KEY = "dm_user";

const isBrowser = () => typeof window !== "undefined";

export function saveAuth(token: string, user: AuthUser) {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    /* penyimpanan browser tidak tersedia */
  }
}

export function getToken(): string | null {
  if (!isBrowser()) return null;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getUser(): AuthUser | null {
  if (!isBrowser()) return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function clearAuth() {
  if (!isBrowser()) return;
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    /* abaikan */
  }
}

/* Hanya ADMIN dan SUPERADMIN yang boleh upload dan edit */
export function canWrite(role?: string | null) {
  return role === "ADMIN" || role === "SUPERADMIN";
}