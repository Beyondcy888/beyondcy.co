// The Supabase client of the portfolio: used ONLY by the login and reset-password pages.
// Same project and same publishable key as the Tracker and the Dashboard, so the three sites
// share one sign-in (they live on one address; the browser keeps the session for all of them).
// Only the project URL and the publishable (anon) key are used: row level security protects the data.
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client = null;

/** The one client, made on first use in the browser. null when the two values are missing. */
export function getSupabase() {
  if (typeof window === "undefined" || !url || !key) return null;
  if (!client) {
    client = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true, // the password-reset link
        flowType: "pkce",
      },
    });
  }
  return client;
}

const OFFLINE = "Can't reach the server. Check your connection and try again.";
export const INACTIVE = "Your account is inactive. Ask Admin Beyondcy.";
export const NOT_SET_UP = "Sign-in isn't set up on this site yet. Ask Admin Beyondcy.";

/** Sign-in and reset errors as plain sentences (the same wording the tracker used). */
export function authError(err) {
  const message = typeof err === "string" ? err : err?.message || err?.error_description || err?.msg || "";
  const status = typeof err === "object" ? err?.status : undefined;
  if (/invalid login credentials/i.test(message)) return "Email or password is incorrect.";
  if (/email not confirmed/i.test(message)) return "This account isn't confirmed yet. Ask Admin Beyondcy.";
  if (status === 429 || /rate limit|too many|security purposes/i.test(message)) return "Too many attempts. Wait a minute and try again.";
  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(message)) return OFFLINE;
  if (/same.*password|different from the old/i.test(message)) return "Choose a password you haven't used before.";
  if (/session.*missing|jwt expired|invalid jwt|refresh token/i.test(message)) return "This link has expired. Ask for a new one.";
  return message || "Something went wrong. Try again.";
}
