"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import BetaSignup from "./BetaSignup";
import BetaCodeBox from "./BetaCodeBox";

/**
 * The beta queue on /beta (Harry, 28 Nov 2026, the closed beta plan step 2).
 *
 * Signed out → "Sign in with Google to join the queue" (the email box stays
 * underneath as a fallback; it writes beta_signups as before). Signed in →
 * join (once) and see "You're number N", your invite link, and, once let in,
 * "You're in — Play now". Everything comes from /api/beta/status and
 * /api/beta/join; the queue itself never reaches the browser.
 *
 * A friend's ?ref=CODE and the news box are remembered in this browser across
 * the Google sign-in, so coming back joins you straight away.
 */

interface Status {
  mode: string; signedIn: boolean; role: string; canPlay: boolean; ready: boolean; joined: boolean;
  position?: number | null; queued?: number; wavesAway?: number | null; invited?: boolean; founding?: boolean;
  refCode?: string | null; friends?: number;
}

const PENDING = "kib_beta_join";
const REF = "kib_beta_ref";
const FROM = "kib_beta_from"; // the page you pressed the button on, kept across the Google sign-in
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private window */ } };

/**
 * `back` and `line` are for the closed beta pages (components/home/lock): where
 * Google brings you back to (else /beta), and the one short line under the
 * button, with the small print made small.
 */
export default function BetaQueue({ source, refCode, gameHref, back, line }: { source: string; refCode?: string; gameHref: string; back?: string; line?: string }) {
  const [s, setS] = useState<Status | null>(null);
  const [news, setNews] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("https://knowitball.co.uk");

  useEffect(() => { setOrigin(window.location.origin); if (refCode) write(REF, refCode); }, [refCode]);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/beta/status", { cache: "no-store" });
      const d = (await r.json()) as Status;
      setS(d);
      return d;
    } catch {
      setS({ mode: "live", signedIn: false, role: "player", canPlay: true, ready: false, joined: false });
      return null;
    }
  }, []);

  const join = useCallback(async (optIn: boolean) => {
    setBusy(true); setErr(null);
    try {
      const r = await fetch("/api/beta/join", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref: refCode || read(REF) || undefined, source: read(FROM) || source, marketingOptIn: optIn }),
      });
      const d = (await r.json().catch(() => ({}))) as { ok?: boolean; reason?: string };
      write(PENDING, null); write(FROM, null);
      if (!d.ok) setErr(d.reason === "soon" ? "The queue opens soon. Leave your email below for now." : d.reason === "signin" ? "Please sign in first." : "That didn't work. Please try again.");
      await load();
    } finally { setBusy(false); }
  }, [load, refCode, source]);

  useEffect(() => {
    load().then((d) => {
      // Back from Google with a join waiting: join now, with the box as it was ticked.
      const pending = read(PENDING);
      if (d && d.signedIn && d.ready && !d.joined && pending) void join(pending === "news");
    });
  }, [load, join]);

  async function signIn() {
    write(PENDING, news ? "news" : "plain"); write(FROM, source);
    const next = back ?? `/beta${refCode ? `?ref=${encodeURIComponent(refCode)}` : ""}`;
    await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
  }

  const inviteLink = s?.refCode ? `${origin.replace(/^https?:\/\/(www\.)?/, "https://")}/beta?ref=${s.refCode}` : "";
  const copy = async () => {
    try { await navigator.clipboard.writeText(inviteLink); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* press and hold instead */ }
  };

  const newsBox = (
    <label className="kh-beta-note" style={{ display: "flex", gap: 8, alignItems: "flex-start", cursor: "pointer" }}>
      <input type="checkbox" checked={news} onChange={(e) => setNews(e.target.checked)} style={{ marginTop: 3 }} data-beta-news />
      {line ? <span>Send me Knowitball news{news && <> (new games and big updates). You can say stop any time.</>}</span> : <span>Also send me Knowitball news (new games and big updates). You can say stop any time.</span>}
    </label>
  );

  if (!s) return <p className="kh-beta-note" data-beta-queue="loading">Checking your place…</p>;

  // The queue tables aren't there yet: the email box, as before.
  if (!s.ready) {
    return (
      <div data-beta-queue="soon">
        <p className="kh-sub">The queue opens soon. Leave your email and we&apos;ll tell you when it does.</p>
        <BetaSignup source={source} />
      </div>
    );
  }

  if (!s.signedIn) {
    return (
      <div data-beta-queue="signed-out" style={{ display: "grid", gap: 12 }}>
        <button type="button" className="kh-beta-btn" onClick={signIn} style={{ width: "100%" }}>
          Sign in with Google to join the queue
        </button>
        {line ? <p className="kh-beta-line">{line}</p> : <>{newsBox}<p className="kh-beta-note">Your place is kept on your account, so you can&apos;t lose it.</p></>}
        <div className={line ? "kh-beta-small" : undefined}>
          {line && newsBox}
          <details>
            <summary className="kh-beta-note" style={{ cursor: "pointer" }}>{line ? "No Google account?" : "No Google account? Leave your email instead"}</summary>
            <div style={{ marginTop: 10 }}><BetaSignup source={source} /></div>
          </details>
        </div>
      </div>
    );
  }

  const team = s.role === "admin" || s.role === "tester";

  if (s.invited) {
    return (
      <div data-beta-queue="invited" style={{ display: "grid", gap: 12 }}>
        <p className="kh-beta-msg kh-beta-ok" role="status">You&apos;re in! {s.founding ? "You're a Founding Player." : ""}</p>
        <Link href={gameHref} className="kh-beta-btn" style={{ display: "inline-flex", justifyContent: "center", alignItems: "center", textDecoration: "none" }} prefetch={false}>▶ Play now</Link>
      </div>
    );
  }

  if (!s.joined) {
    return (
      <div data-beta-queue="join" style={{ display: "grid", gap: 12 }}>
        {team && <p className="kh-beta-note">You&apos;re on the team, so you can always play. You can still join the queue to see how it looks.</p>}
        <button type="button" className="kh-beta-btn" disabled={busy} onClick={() => join(news)} style={{ width: "100%" }}>
          {busy ? "Joining…" : "Join the queue"}
        </button>
        {newsBox}
        {err && <p className="kh-beta-msg kh-beta-warn" role="status">{err}</p>}
        <BetaCodeBox onDone={load} />
      </div>
    );
  }

  return (
    <div data-beta-queue="queued" style={{ display: "grid", gap: 12 }}>
      <p className="kh-h2" style={{ margin: 0 }} data-beta-position={s.position ?? ""}>
        You&apos;re number {s.position ?? "…"}
      </p>
      <p className="kh-sub" style={{ margin: 0 }}>
        {s.queued ? `${s.queued} people in the queue. ` : ""}
        {s.wavesAway ? (s.wavesAway === 1 ? "You're in the next wave." : `About ${s.wavesAway} waves away.`) : ""} We&apos;ll email you the moment you&apos;re in.
      </p>
      {team && <p className="kh-beta-note">You&apos;re on the team, so you can already play.</p>}
      {inviteLink && (
        <div style={{ display: "grid", gap: 6 }}>
          <b>Move up: invite a friend</b>
          <span className="kh-beta-note" style={{ margin: 0 }}>Every friend who joins through your link moves you up 10 places{s.friends ? ` (${s.friends} so far)` : ""}.</span>
          <div className="kh-beta-row">
            <input className="kh-beta-input" readOnly value={inviteLink} onFocus={(e) => e.currentTarget.select()} aria-label="Your invite link" data-beta-invite />
            <button type="button" className="kh-beta-btn" onClick={copy}>{copied ? "Copied" : "Copy link"}</button>
          </div>
        </div>
      )}
      <BetaCodeBox onDone={load} />
    </div>
  );
}
