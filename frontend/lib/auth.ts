import { AuthUser } from "./types";

const TOKEN_KEY = "rag_access_token";
const USER_KEY = "rag_user";
const GUEST_KEY = "rag_guest_mode";

export interface StoredSession {
  token: string | null;
  user: AuthUser | null;
  isGuest: boolean;
}

export function saveAuthSession(token: string, user: AuthUser): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.removeItem(GUEST_KEY);
}

export function saveGuestSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.setItem(
    USER_KEY,
    JSON.stringify({
      id: "guest",
      full_name: "Guest User",
      email: "guest@rag.local",
      created_at: new Date().toISOString(),
    })
  );
  localStorage.setItem(GUEST_KEY, "true");
}

export function getStoredSession(): StoredSession {
  if (typeof window === "undefined") {
    return { token: null, user: null, isGuest: false };
  }
  const token = localStorage.getItem(TOKEN_KEY);
  const rawUser = localStorage.getItem(USER_KEY);
  const isGuest = localStorage.getItem(GUEST_KEY) === "true";

  let user: AuthUser | null = null;
  if (rawUser) {
    try {
      user = JSON.parse(rawUser) as AuthUser;
    } catch {
      user = null;
    }
  }
  return { token, user, isGuest };
}

export function clearAuthSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(GUEST_KEY);
}
