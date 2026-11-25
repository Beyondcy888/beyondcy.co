"use client";

// Small pieces shared by the login and reset-password forms.
import styles from "./auth.module.css";
import { destinationAfterSignIn } from "@/lib/siteLinks";

export function AuthError({ children }) {
  return (
    <p className={styles.error} role="alert">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v5M12 16.5v.01" />
      </svg>
      <span>{children}</span>
    </p>
  );
}

/** The card's content while the sign-in is being checked or the next page is opening. */
export function AuthSkeleton({ label }) {
  return (
    <div className={styles.skeleton} role="status">
      <span className={styles.srOnly}>{label}</span>
      <span className={styles.bone} style={{ width: "46%", height: 34 }} />
      <span className={styles.bone} style={{ width: "86%", height: 14 }} />
      <span className={styles.bone} style={{ height: 48, marginTop: 14 }} />
      <span className={styles.bone} style={{ height: 48 }} />
      <span className={styles.bone} style={{ height: 48, borderRadius: 999, marginTop: 6 }} />
    </div>
  );
}

/** The `next` address in this page's link (checked later, before it is ever used). */
export function readNext() {
  return new URLSearchParams(window.location.search).get("next");
}

/** A link to another sign-in page that keeps `next`: withNext("/reset-password/"). */
export function withNext(path) {
  const next = typeof window === "undefined" ? null : readNext();
  return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}

// A safety net against going round in circles: if this page has sent the same visitor on three
// times within a few seconds, something is wrong (e.g. the sign-in can't be stored), so it stops
// and says so instead of redirecting forever.
const KEY = "byc.login.forwards";
const WINDOW_MS = 15000;

function recentForwards() {
  try {
    const list = JSON.parse(sessionStorage.getItem(KEY) || "[]");
    return Array.isArray(list) ? list.filter((t) => Date.now() - t < WINDOW_MS) : [];
  } catch {
    return [];
  }
}

export function resetForwardCount() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* storage blocked: nothing to reset */
  }
}

/**
 * Leaves for the Tracker or the Dashboard: a valid `next`, else by role (Stakeholder → Dashboard,
 * everyone else → Tracker). Returns false, without leaving, when the safety net above trips.
 */
export async function forward(supabase, userId) {
  const seen = recentForwards();
  if (seen.length >= 3) return false;
  try {
    sessionStorage.setItem(KEY, JSON.stringify([...seen, Date.now()]));
  } catch {
    /* storage blocked: no safety net, the redirect still works */
  }
  let roleId = null;
  try {
    const { data } = await supabase.from("profiles").select("role_id").eq("id", userId).maybeSingle();
    roleId = data?.role_id ?? null;
  } catch {
    /* no answer: the tracker explains what is wrong with the account */
  }
  window.location.replace(destinationAfterSignIn({ next: readNext(), roleId, origin: window.location.origin }));
  return true;
}
