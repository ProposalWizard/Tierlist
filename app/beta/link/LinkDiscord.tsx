"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

const SAY: Record<string, string> = {
  expired: "This link has run out or isn't right. Type /link in the Discord again for a new one.",
  off: "Linking isn't switched on yet. Please try again soon.",
  soon: "Linking isn't ready yet. Please try again soon.",
  error: "That didn't work. Please try again.",
  signin: "Please sign in first.",
};

export default function LinkDiscord({ token }: { token: string }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<null | { ok: boolean; text: string }>(null);

  useEffect(() => {
    createClient().auth.getSession()
      .then(({ data }) => setSignedIn(!!data.session && !(data.session.user as { is_anonymous?: boolean }).is_anonymous))
      .catch(() => setSignedIn(false));
  }, []);

  if (!token) return <p className="kh-beta-msg kh-beta-warn">This link is missing its code. Type /link in the Discord again.</p>;
  if (signedIn === null) return <p className="kh-beta-note">Checking…</p>;

  if (!signedIn) {
    const signIn = () => createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(`/beta/link?t=${encodeURIComponent(token)}`)}` },
    });
    return <button type="button" className="kh-beta-btn" style={{ width: "100%" }} onClick={signIn}>Sign in with Google to link</button>;
  }

  if (done) {
    return (
      <div style={{ display: "grid", gap: 12 }}>
        <p className={`kh-beta-msg ${done.ok ? "kh-beta-ok" : "kh-beta-warn"}`} role="status" data-link-state={done.ok ? "ok" : "no"}>{done.text}</p>
        {done.ok && <Link href="/beta" className="kh-beta-note" style={{ textDecoration: "underline" }}>See your place in the beta</Link>}
      </div>
    );
  }

  const link = async () => {
    setBusy(true);
    try {
      const r = await fetch("/api/beta/discord-link", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t: token }) });
      const d = (await r.json().catch(() => ({}))) as { ok?: boolean; reason?: string };
      setDone(d.ok ? { ok: true, text: "Linked! Your Discord roles follow your place in the beta. Type /code in the Discord to see where you are." } : { ok: false, text: SAY[d.reason ?? "error"] ?? SAY.error });
    } catch { setDone({ ok: false, text: SAY.error }); }
    finally { setBusy(false); }
  };
  return <button type="button" className="kh-beta-btn" style={{ width: "100%" }} disabled={busy} onClick={link}>{busy ? "Linking…" : "Link my Discord"}</button>;
}
