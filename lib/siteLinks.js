// SITE LINKS: the three Beyondcy sites, kept in ONE place (the tracker and the dashboard repos
// have the same list in src/siteLinks.js: keep all three in step). On their own domain since
// the domain update; the old github.io links forward here.
export const SITE_LINKS = {
  site: "https://beyondcy.co/",
  dash: "https://dash.beyondcy.co/",
  track: "https://track.beyondcy.co/",
};

// On this computer the three sites are served from ONE address (localhost:5173, the dash repo's
// `npm run preview:both`), each in its own folder below, so the sign-in cookie is shared there too.
const LOCAL_PATHS = {
  site: "/beyondcy.co/",
  dash: "/beyondcy.co-dash/",
  track: "/beyondcy.co-track/",
};

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

function isLocal(origin) {
  try {
    return LOCAL_HOSTS.includes(new URL(origin).hostname);
  } catch {
    return false;
  }
}

/** The address of one of the sites, as seen from `origin` (the page's own window.location.origin). */
export function siteLink(key, origin) {
  return isLocal(origin) ? `${origin}${LOCAL_PATHS[key]}` : SITE_LINKS[key];
}

/**
 * The `next` address from the login link, but ONLY when it is a page of the Tracker or the
 * Dashboard. Anything else (another website, a look-alike address, a script link) gives null, so
 * a crafted link can never send someone to a fake site after signing in.
 *   Online:         https://track.beyondcy.co/… and https://dash.beyondcy.co/… only.
 *   On localhost:   any http://localhost:<port>/… (development), and only while the login page
 *                   itself is on localhost.
 */
export function safeNext(next, origin) {
  if (typeof next !== "string" || !next) return null;
  let url;
  try {
    url = new URL(next); // must be a full address; also tidies "/../" tricks before the check
  } catch {
    return null;
  }
  if (url.username || url.password) return null;
  if (isLocal(origin)) {
    return (url.protocol === "http:" || url.protocol === "https:") && LOCAL_HOSTS.includes(url.hostname) ? url.href : null;
  }
  if (url.protocol !== "https:") return null;
  const allowed = [SITE_LINKS.track, SITE_LINKS.dash].map((link) => new URL(link).origin);
  return allowed.includes(url.origin) ? url.href : null;
}

export const STAKEHOLDER = "stakeholder";

/** Where someone goes after signing in: a valid `next`, else by role (Stakeholder → Dashboard). */
export function destinationAfterSignIn({ next, roleId, origin }) {
  return safeNext(next, origin) ?? siteLink(roleId === STAKEHOLDER ? "dash" : "track", origin);
}
