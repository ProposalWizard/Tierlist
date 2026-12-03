"use client";

import { useState } from "react";

/**
 * "Have a code?" on /beta (Harry, 28 Nov 2026, step 3). A one-use code from a
 * creator, a giveaway or a friend lets your account in at once
 * (POST /api/beta/code). Signed-in visitors only (BetaQueue shows it).
 */
const SAY: Record<string, string> = {
  in: "You're in! Press Play now.",
  already: "You're already in.",
  unknown: "That code doesn't exist. Check it and try again.",
  used: "That code has already been used.",
  off: "That code has been switched off.",
  soon: "Codes aren't ready yet. Please try again soon.",
  bad: "That doesn't look like a code. Check it and try again.",
  signin: "Please sign in first.",
};

export default function BetaCodeBox({ onDone }: { onDone?: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [say, setSay] = useState<{ text: string; ok: boolean } | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !code.trim()) return;
    setBusy(true); setSay(null);
    try {
      const r = await fetch("/api/beta/code", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      const d = (await r.json().catch(() => ({}))) as { ok?: boolean; outcome?: string };
      if (r.status === 429) setSay({ text: "Too many tries. Please wait a few minutes.", ok: false });
      else setSay({ text: SAY[d.outcome ?? "unknown"] ?? SAY.unknown, ok: !!d.ok });
      if (d.ok) onDone?.();
    } catch {
      setSay({ text: "That didn't send. Please try again.", ok: false });
    } finally { setBusy(false); }
  }

  return (
    <details data-beta-code>
      <summary className="kh-beta-note" style={{ cursor: "pointer" }}>Have a beta code?</summary>
      <form onSubmit={send} className="kh-beta-row" style={{ marginTop: 10 }}>
        <label className="kh-sr" htmlFor="kh-beta-code">Your beta code</label>
        <input id="kh-beta-code" className="kh-beta-input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="ABCD2345" autoCapitalize="characters" autoComplete="off" maxLength={20} />
        <button className="kh-beta-btn" type="submit" disabled={busy}>{busy ? "Checking" : "Use code"}</button>
      </form>
      {say && <p className={`kh-beta-msg ${say.ok ? "kh-beta-ok" : "kh-beta-warn"}`} role="status">{say.text}</p>}
    </details>
  );
}
