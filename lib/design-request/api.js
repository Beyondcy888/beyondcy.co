// The two database calls of the Design Request form (/design-request, update v8 file 01 §4).
//
// SECURITY (file 06 §2 rule 1): this page may call exactly two functions, through the site's one
// Supabase client (project URL + publishable key only):
//   design_request_form_info()   on opening the page
//   submit_design_request(...)   on "Kirim request"
// Never supabase.from(...), never another rpc. The database checks every answer again and has
// the final say; the page only shows its answers.
//
// DEVELOPMENT ONLY: a stand-in and the address helpers.
//   - Until the owner has run 13_update_v8.sql (and on a machine without .env.local) the two
//     functions do not exist, so `npm run dev` answers with a stand-in like the one in
//     reference-implementation/design-request.js. It is used ONLY when
//       NODE_ENV is not "production"  AND  (Supabase is not set up  OR  NEXT_PUBLIC_DR_MOCK=1)
//   - The address helpers below (?closed, ?fail=...) and the page's own ?nointro / ?t=1.95 work
//     in development only, with the stand-in or with a real database.
// `next build` replaces process.env.NODE_ENV with "production": every branch that leads here is
// dead code there and the minifier drops it, so the live page has no stand-in and nothing from the
// address bar changes the form (06 §2 rule 7). Check: the build output has no "[design-request]"
// text (grep -r "design-request\]" out/_next finds nothing).
import { getSupabase } from "@/lib/supabase";
import { addDays, isISODate, jakartaToday } from "./dates";

/** The form info, checked: { open, today, min_deadline, max_deadline } or an error. */
function checkInfo(data) {
  if (!data || typeof data !== "object" || typeof data.open !== "boolean") throw new Error("Unexpected form info");
  if (data.open && !(isISODate(data.today) && isISODate(data.min_deadline) && isISODate(data.max_deadline))) {
    throw new Error("Unexpected form info");
  }
  return { open: data.open, today: data.today, min_deadline: data.min_deadline, max_deadline: data.max_deadline };
}

const database = {
  /** Throws when the database cannot be reached (the page then shows "Tidak bisa terhubung"). */
  async info() {
    const supabase = getSupabase();
    if (!supabase) throw new Error("Supabase is not set up");
    const { data, error } = await supabase.rpc("design_request_form_info");
    if (error) throw error;
    return checkInfo(data);
  },
  /** The database's answer object, or null when the network or the server failed (01 §4: the page
   *  then keeps the SAME token for the retry, so a request that did arrive is never saved twice). */
  async submit(payload) {
    const supabase = getSupabase();
    if (!supabase) return null;
    const { data, error } = await supabase.rpc("submit_design_request", payload);
    if (error) return null;
    return data && typeof data === "object" ? data : null;
  },
};

/** The calls the page uses. */
export function getDesignRequestApi() {
  if (process.env.NODE_ENV !== "production") {
    const useStandIn = process.env.NEXT_PUBLIC_DR_MOCK === "1" || !getSupabase();
    return withDevHelpers(useStandIn ? devStandIn() : database);
  }
  return database;
}

/** A value from the address bar, in development only (always null on the live site). */
export function devParam(name) {
  if (process.env.NODE_ENV === "production" || typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get(name);
}

// ------------------------------------------------------------------ development only
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Address helpers (npm run dev):
//   ?closed          the form is closed (no intro, "Form sedang ditutup")
//   ?fail=rate       every send: too many requests this hour       ?fail=day     ... today
//   ?fail=invalid    every send: the detail contains a blocked phrase (as in the reference)
//   ?fail=deadline   first send: the date is too soon now, with new earliest / latest days
//   ?fail=token      first send: the token is refused (the page makes a new one and sends again)
//   ?fail=busy       every send: busy (the page tries again after 0.6, 1.2 and 1.8 s, then gives up)
//   ?fail=closed     every send: closed            ?fail=origin    every send: refused origin
//   ?fail=network    every send: no connection
// With ?fail the database (or the stand-in) is not called at all.
function withDevHelpers(api) {
  const usedOnce = new Set();
  const once = (mode) => (usedOnce.has(mode) ? false : (usedOnce.add(mode), true));
  return {
    async info() {
      const info = await api.info();
      return devParam("closed") === null ? info : { ...info, open: false };
    },
    async submit(payload) {
      const fail = devParam("fail");
      if (!fail || ((fail === "token" || fail === "deadline") && !once(fail))) return api.submit(payload);
      await wait(1100);
      if (fail === "network") throw new Error("development: pretend to be offline");
      if (fail === "rate") return { ok: false, error: "rate_limited", scope: "hour" };
      if (fail === "day") return { ok: false, error: "rate_limited", scope: "day" };
      if (fail === "invalid") return { ok: false, error: "invalid", field: "detail", reason: "blocked_phrase" };
      if (fail === "busy") return { ok: false, error: "busy" };
      if (fail === "closed") return { ok: false, error: "closed" };
      if (fail === "origin") return { ok: false, error: "origin" };
      if (fail === "token") return { ok: false, error: "invalid", field: "client_token", reason: "missing" };
      if (fail === "deadline") {
        const today = addDays(jakartaToday(), 1); // as if the page had been left open past midnight
        return { ok: false, error: "invalid", field: "deadline", reason: "too_soon", min_deadline: addDays(today, 2), max_deadline: addDays(today, 365) };
      }
      return api.submit(payload);
    },
  };
}

// The stand-in for the two database functions (same answers as the reference's stand-in, plus a
// number that goes up and the duplicate answer for a token that was already saved).
let standIn = null;
function devStandIn() {
  if (standIn) return standIn;
  const saved = new Map(); // token -> code
  let lastNumber = 41;     // the first request is DR-0042, as in the reference
  console.info("[design-request] Development stand-in: no database is called (lib/design-request/api.js).");
  standIn = {
    async info() {
      const today = jakartaToday();
      await wait(250);
      return checkInfo({ open: true, today, min_deadline: addDays(today, 2), max_deadline: addDays(today, 365) });
    },
    async submit(payload) {
      await wait(1100);
      const token = payload.p_client_token;
      if (saved.has(token)) return { ok: true, code: saved.get(token), deadline: payload.p_deadline, duplicate: true };
      lastNumber += 1;
      const code = "DR-" + String(lastNumber).padStart(4, "0");
      saved.set(token, code);
      return { ok: true, code, deadline: payload.p_deadline, duplicate: false };
    },
  };
  return standIn;
}
