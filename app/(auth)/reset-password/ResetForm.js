"use client";

// Reset password (update v6, file 05). One page, two jobs:
//   - opened by hand ("Forgot password?")  → ask for the email and send a link
//   - opened from the link in that email   → set a new password
// The link works once, for a short time, and only in the browser that asked for it.
import { useEffect, useState } from "react";
import { basePath } from "@/lib/site";
import { authError, getSupabase, NOT_SET_UP } from "@/lib/supabase";
import { siteLink } from "@/lib/siteLinks";
import styles from "../auth.module.css";
import { AuthError, AuthSkeleton, forward, resetForwardCount, withNext } from "../parts";

const MIN_LENGTH = 8;

/** Did this page open from a reset email? (a code, or the error Supabase adds for a dead link) */
function cameFromEmail() {
  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  return ["code", "error", "error_code"].some((k) => query.has(k) || hash.has(k)) || hash.get("type") === "recovery";
}

export default function ResetForm() {
  // checking · request · sent · expired · set · done · leaving
  const [phase, setPhase] = useState("checking");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loginHref, setLoginHref] = useState("/login/");

  useEffect(() => {
    setLoginHref(withNext("/login/"));
    const fromEmail = cameFromEmail();
    const supabase = getSupabase();
    if (!supabase) {
      setError(NOT_SET_UP);
      setPhase("request");
      return;
    }
    let alive = true;
    // getSession waits for the client to finish reading the link, so the answer is final
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      if (fromEmail) {
        // tidy the address: the code is used up, and an error must not come back on reload
        const next = new URLSearchParams(window.location.search).get("next");
        window.history.replaceState(null, "", window.location.pathname + (next ? `?next=${encodeURIComponent(next)}` : ""));
      }
      if (data.session) setPhase("set");
      else setPhase(fromEmail ? "expired" : "request");
    });
    return () => {
      alive = false;
    };
  }, []);

  async function onRequest(e) {
    e.preventDefault();
    setError(null);
    const supabase = getSupabase();
    if (!supabase) return setError(NOT_SET_UP);
    if (!email.trim()) return setError("Enter the email you sign in with.");
    setBusy(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${siteLink("site", window.location.origin)}reset-password/`,
    });
    setBusy(false);
    if (resetError) setError(authError(resetError));
    else setPhase("sent");
  }

  async function onSave(e) {
    e.preventDefault();
    setError(null);
    const supabase = getSupabase();
    if (!supabase) return setError(NOT_SET_UP);
    if (password.length < MIN_LENGTH) return setError(`Use at least ${MIN_LENGTH} characters.`);
    if (password !== repeat) return setError("The two passwords don't match.");
    setBusy(true);
    const { error: saveError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (saveError) setError(authError(saveError));
    else setPhase("done");
  }

  async function onContinue() {
    const supabase = getSupabase();
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      window.location.replace(`${basePath}${loginHref}`);
      return;
    }
    resetForwardCount();
    setPhase("leaving");
    await forward(supabase, data.session.user.id);
  }

  const backToSignIn = (
    <div className={styles.links}>
      <a className={styles.link} href={`${basePath}${loginHref}`}>
        Back to sign in
      </a>
    </div>
  );

  if (phase === "checking") return <AuthSkeleton label="Checking your reset link" />;
  if (phase === "leaving") return <AuthSkeleton label="Signing you in" />;

  if (phase === "sent") {
    return (
      <div className={styles.form} role="status">
        <h1 className={styles.title}>Check your email</h1>
        <p className={styles.text}>
          If an account exists for <strong>{email.trim()}</strong>, a link to set a new password is on its way. Open it in this browser, on this device.
        </p>
        {backToSignIn}
      </div>
    );
  }

  if (phase === "expired") {
    return (
      <div className={styles.form}>
        <h1 className={styles.title}>This link has expired</h1>
        <p className={styles.text}>Reset links work once, for a short time, and only in the browser where you asked for them.</p>
        <button
          type="button"
          className={styles.submit}
          onClick={() => {
            setError(null);
            setPhase("request");
          }}
        >
          Send a new link
        </button>
        {backToSignIn}
      </div>
    );
  }

  if (phase === "done") {
    return (
      <div className={styles.form} role="status">
        <h1 className={styles.title}>Password updated</h1>
        <p className={styles.text}>You can use your new password from now on.</p>
        <button type="button" className={styles.submit} onClick={onContinue}>
          Continue
        </button>
      </div>
    );
  }

  if (phase === "set") {
    return (
      <form className={styles.form} onSubmit={onSave} noValidate aria-busy={busy}>
        <h1 className={styles.title}>Set a new password</h1>
        <p className={styles.text}>Choose a new password for your account.</p>
        <div className={styles.field}>
          <label htmlFor="new-password">New password</label>
          <input
            id="new-password"
            type="password"
            name="new-password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={`At least ${MIN_LENGTH} characters`}
            autoFocus
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="repeat-password">Confirm password</label>
          <input
            id="repeat-password"
            type="password"
            name="repeat-password"
            autoComplete="new-password"
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
            placeholder="Type it again"
          />
        </div>
        {error && <AuthError>{error}</AuthError>}
        <button type="submit" className={styles.submit} disabled={busy}>
          {busy ? "Saving…" : "Save password"}
        </button>
      </form>
    );
  }

  return (
    <form className={styles.form} onSubmit={onRequest} noValidate aria-busy={busy}>
      <h1 className={styles.title}>Reset your password</h1>
      <p className={styles.text}>Enter your email and we&apos;ll send you a link to set a new password.</p>
      <div className={styles.field}>
        <label htmlFor="reset-email">Email</label>
        <input
          id="reset-email"
          type="email"
          name="email"
          autoComplete="username"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@company.com"
          autoFocus
        />
      </div>
      {error && <AuthError>{error}</AuthError>}
      <button type="submit" className={styles.submit} disabled={busy}>
        {busy ? "Sending…" : "Send link"}
      </button>
      {backToSignIn}
    </form>
  );
}
