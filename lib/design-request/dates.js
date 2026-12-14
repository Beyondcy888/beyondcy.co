// Dates of the Design Request form (/design-request, update v8 file 01 §3.5).
// Every date is a "YYYY-MM-DD" text and is calculated in UTC, so the device's own time zone can
// never move a day. "Today" is the Jakarta date the database returns (design_request_form_info);
// jakartaToday() below is only for the development stand-in in api.js.

export const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export function jakartaToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}
export function parseISO(s) {
  const p = s.split("-");
  return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
}
export function toISO(d) {
  return d.toISOString().slice(0, 10);
}
export function addDays(iso, n) {
  const d = parseISO(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return toISO(d);
}
export function diffDays(a, b) {
  return Math.round((parseISO(a) - parseISO(b)) / 86400000);
}
export function longDate(iso) {
  const d = parseISO(iso);
  return DAYS[d.getUTCDay()] + ", " + d.getUTCDate() + " " + MONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear();
}
export function shortDate(iso) {
  const d = parseISO(iso);
  return d.getUTCDate() + " " + MONTHS[d.getUTCMonth()].slice(0, 3) + " " + d.getUTCFullYear();
}

/** A real calendar day written as "YYYY-MM-DD" ("2026-02-30" is not one). Used for anything that
 *  comes from outside the page: the saved draft and the database's answers. */
export function isISODate(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  try {
    return toISO(parseISO(s)) === s;
  } catch {
    return false;
  }
}
