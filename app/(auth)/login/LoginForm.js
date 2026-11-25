"use client";

// The sign-in form (update v6, file 05). No sign-up: accounts are created by Admin Beyondcy.
//   - already signed in → straight on (to `next`, or by role)
//   - after signing in  → back to `next` when it is a Tracker or Dashboard page, else by role
import { useEffect, useState } from "react";
import { basePath } from "@/lib/site";
import { authError, getSupabase, INACTIVE, NOT_SET_UP } from "@/lib/supabase";
import styles from "../auth.module.css";
import { AuthError, AuthSkeleton, forward, resetForwardCount, withNext } from "../parts";

export default function LoginForm() {
  // checking (is someone signed in?) · form · leaving (opening the next page) · stuck (safety net)
  const [phase, setPhase] = useState("checking");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [resetHref, setResetHref] = useState("/reset-password/");

  useEffect(() => {
    setResetHref(withNext("/reset-password/"));
    const supabase = getSupabase();
    if (!supabase) {
      setError(NOT_SET_UP);
      setPhase("form");
      return;
    }
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      if (!data.session) return setPhase("form");
      setPhase("leaving");
      const left = await forward(supabase, data.session.user.id);
      if (alive && !left) setPhase("stuck");
    });
    return () => {
      alive = false;
    };
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    const supabase = getSupabase();
    if (!supabase) return setError(NOT_SET_UP);
    if (!email.trim() || !password) return setError("Enter your email and password.");
    setBusy(true);
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError) {
      setBusy(false);
      return setError(authError(signInError));
    }
    const { data: me } = await supabase.from("profiles").select("is_active").eq("id", data.user.id).maybeSingle();
    if (me && me.is_active === false) {
      await supabase.auth.signOut({ scope: "local" });
      setBusy(false);
      return setError(INACTIVE);
    }
    resetForwardCount(); // a real sign-in: start the safety net from zero
    setPhase("leaving");
    await forward(supabase, data.user.id);
  }

  async function onSignOut() {
    const supabase = getSupabase();
    await supabase?.auth.signOut({ scope: "local" });
    resetForwardCount();
    setPhase("form");
  }

  async function onRetry() {
    const supabase = getSupabase();
    const { data } = await supabase.auth.getSession();
    resetForwardCount();
    if (!data.session) return setPhase("form");
    setPhase("leaving");
    await forward(supabase, data.session.user.id);
  }

  if (phase === "checking") return <AuthSkeleton label="Checking your sign-in" />;
  if (phase === "leaving") return <AuthSkeleton label="Signing you in" />;

  if (phase === "stuck") {
    return (
      <div className={styles.form} role="alert">
        <h1 className={styles.title}>Something went wrong</h1>
        <p className={styles.text}>You are signed in, but the page you asked for keeps sending you back here. Try again, or sign out and sign in again.</p>
        <button type="button" className={styles.submit} onClick={onRetry}>
          Try again
        </button>
        <div className={styles.links}>
          <button type="button" className={styles.link} onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate aria-busy={busy}>
      <h1 className={styles.title}>Sign in</h1>
      <p className={styles.text}>Enter your email and password to continue.</p>
      <div className={styles.field}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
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
      <div className={styles.field}>
        <label htmlFor="password">Password</label>
        <div className={styles.fieldRow}>
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
          />
          <button type="button" className={styles.toggle} onClick={() => setShowPassword((s) => !s)} aria-pressed={showPassword} aria-controls="password">
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </div>
      {error && <AuthError>{error}</AuthError>}
      <button type="submit" className={styles.submit} disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
      <div className={styles.links}>
        {/* a plain link: this is a full page of its own, and it keeps ?next= */}
        <a className={styles.link} href={`${basePath}${resetHref}`}>
          Forgot password?
        </a>
      </div>
    </form>
  );
}
