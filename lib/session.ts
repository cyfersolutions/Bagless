// Who is signed in, and where they go. Signing in happens on the dashboard
// page's own sign-in screen (public/dashboard/index.html).
//
// THIS IS NOT SECURITY. The dashboard is a demo: its password is filled in and
// anyone can pick any account, including the admin. Before real children or
// staff use it, sign-in has to be checked by a server.

import type { LevelId } from "./content";

export type Account = {
  id: string;
  /** The dashboard's role, such as "student", "teacher" or "superadmin". */
  role: string;
  name: string;
  /** A student's class: 0 is KG, then 1 to 5. Null for everyone else. */
  grade: number | null;
};

/** The key the dashboard page keeps its own signed-in account under. */
export const DASHBOARD_KEY = "bs3uid";
/** Kept for this browser tab only, so closing it signs the person out. */
const SESSION_KEY = "little-worlds:session";

/** The learning world's class for an account, or null for those with no world. */
export function levelOf({ role, grade }: Account): LevelId | null {
  if (role !== "student" || grade === null) return null;
  if (grade === 0) return "kg";
  return grade <= 3 ? "junior" : "senior";
}

/**
 * Where someone goes after signing in. KG and grades 1 to 3 go to their world.
 * Grades 4 and 5, teachers, admins and all other staff go to the dashboard.
 */
export function landingFor(account: Account): "world" | "dashboard" {
  const level = levelOf(account);
  return level === "kg" || level === "junior" ? "world" : "dashboard";
}

/** Reads a message from the dashboard page. Anything unexpected is ignored. */
export function readMessage(data: unknown): { type: "login"; account: Account } | { type: "logout" } | null {
  if (!data || typeof data !== "object") return null;
  const m = data as Record<string, unknown>;
  if (m.type === "bs-logout") return { type: "logout" };
  if (m.type !== "bs-login" || typeof m.id !== "string" || typeof m.role !== "string" || typeof m.name !== "string") return null;
  const grade = typeof m.grade === "number" && Number.isInteger(m.grade) && m.grade >= 0 && m.grade <= 12 ? m.grade : null;
  return { type: "login", account: { id: m.id.slice(0, 60), role: m.role.slice(0, 40), name: m.name.slice(0, 80), grade } };
}

export type Session = {
  account: Account;
  /** Which of the two places is on screen. Grades 4 and 5 can go between them. */
  showing: "world" | "dashboard";
};

export function loadSession(): Session | null {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(SESSION_KEY) ?? "null") as Session | null;
    const read = saved && readMessage({ ...saved.account, type: "bs-login" });
    return read?.type === "login" ? { account: read.account, showing: saved!.showing === "world" ? "world" : "dashboard" } : null;
  } catch {
    return null;
  }
}

/** Saves who is here, and keeps the dashboard page signed in as the same person (or nobody). */
export function saveSession(session: Session | null) {
  try {
    if (session) {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      window.localStorage.setItem(DASHBOARD_KEY, session.account.id);
    } else {
      window.sessionStorage.removeItem(SESSION_KEY);
      window.localStorage.removeItem(DASHBOARD_KEY);
    }
  } catch {
    // Storage can be blocked. The visit still works until the page is reloaded.
  }
}
