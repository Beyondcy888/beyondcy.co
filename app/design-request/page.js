import DesignRequest from "./DesignRequest";
import "./design-request.css";

// /design-request: the hidden form where people from any division ask the design team for a
// design (update v8, files 01, 02 and 06). Indonesian, dark, phone first.
//
// HIDDEN (01 §2): nothing on the site links here, it is in no sitemap, and it is NOT in
// robots.txt (that file is public and would announce the address). It sits outside the (site)
// group on purpose: no navbar, no footer, no cursor glow, only the small logo of the page itself.
// No analytics or other third-party scripts on this page.
export const metadata = {
  title: "Design Request · Beyondcy",
  // -> <meta name="robots" content="noindex, nofollow, noarchive">. (Next turns `nocache` into
  // "nocache", which is not the same directive, so it is `noarchive` here.)
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#131218",
};

// CONTENT SECURITY POLICY (06 §2 rule 10). GitHub Pages cannot send headers, so it is a <meta>
// (React puts it in <head>). Only on the built site: `next dev` needs eval and a websocket for
// hot reloading.
//   script-src needs 'unsafe-inline': a static export writes Next's page data as inline <script>s
//   (self.__next_f.push) and they differ on every build, so no fixed hash or nonce can list them.
//   What the policy still does: no script, style or font from any other site, no eval / new
//   Function, connections only to the site itself and the Supabase project (so nothing typed here
//   can be sent anywhere else by injected code), no plugins, no <base> and no form posts.
function contentSecurityPolicy() {
  if (process.env.NODE_ENV !== "production") return null;
  let supabase = "";
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || "");
    if (url.protocol === "https:" || url.protocol === "http:") supabase = " " + url.origin;
  } catch {
    // not set (a local build without .env.local): the page then says it cannot connect anyway
  }
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'" + supabase,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
}

export default function DesignRequestPage() {
  const csp = contentSecurityPolicy();
  return (
    <>
      {csp && <meta httpEquiv="Content-Security-Policy" content={csp} />}
      <DesignRequest />
    </>
  );
}
