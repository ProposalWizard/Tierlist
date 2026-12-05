"use client";
/**
 * One-use beta codes on Admin → Launch (Harry, 28 Nov 2026, step 3): make N
 * codes with a note ("creator: X"), copy them, switch one off. A code typed on
 * /beta (or /code CODE in Discord) lets that account in at once.
 */
import { useState } from "react";

export interface CodeRow { code: string; note: string | null; created_at: string; used_by: string | null; used_at: string | null; max_uses: number; uses: number; active: boolean }

export default function BetaCodesPanel({ ready, loaded, codes, reload }: { ready: boolean; loaded: boolean; codes: CodeRow[]; reload: () => Promise<unknown> }) {
  const [count, setCount] = useState(1);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [fresh, setFresh] = useState<string[]>([]);

  const post = async (body: Record<string, unknown>) => {
    setBusy(true); setMsg(null);
    try {
      const r = await fetch("/api/admin/beta", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d?.error ?? "Something went wrong");
      await reload();
      return d;
    } catch (e) { setMsg({ text: e instanceof Error ? e.message : "Something went wrong", ok: false }); return null; }
    finally { setBusy(false); }
  };

  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); setMsg({ text: "Copied.", ok: true }); }
    catch { setMsg({ text: "Couldn't copy. Press and hold to copy.", ok: false }); }
  };

  return (
    <section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4" data-admin-beta-codes>
      <h2 className="text-lg font-black">Beta codes</h2>
      <p className="mt-1 text-xs font-semibold">For creators, giveaways and friends. Each code lets one account in straight away, typed on knowitball.co.uk/beta or with /code in Discord.</p>
      {loaded && !ready && (
        <p className="mt-3 rounded-lg border border-red-500/60 bg-red-500/10 px-3 py-2 text-sm font-bold text-red-200">
          Not set up yet: run supabase/migrations/beta_codes.sql (after beta_queue.sql) in the Supabase SQL Editor.
        </p>
      )}
      {msg && <p className={`mt-3 rounded-lg px-3 py-2 text-sm font-bold ${msg.ok ? "bg-emerald-500/15 text-emerald-200" : "bg-red-500/15 text-red-200"}`}>{msg.text}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} placeholder="Who it's for (e.g. creator: X)" className="min-w-0 flex-1 rounded-lg border border-gray-400/60 bg-transparent px-3 py-2 text-sm placeholder:text-white/50" />
        <input type="number" min={1} max={200} value={count} onChange={(e) => setCount(Number(e.target.value))} aria-label="How many codes" className="w-20 rounded-lg border border-gray-400/60 bg-transparent px-3 py-2 text-sm" />
        <button disabled={busy || !ready} onClick={async () => { const d = await post({ action: "make-codes", count, note }); if (d?.codes) { setFresh(d.codes); setNote(""); setMsg({ text: `${d.codes.length} code${d.codes.length === 1 ? "" : "s"} made.`, ok: true }); } }} className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-black text-black disabled:opacity-50">
          Make codes
        </button>
      </div>
      {fresh.length > 0 && (
        <div className="mt-3 rounded-xl bg-emerald-500/10 p-3">
          <div className="font-mono text-sm font-bold break-all">{fresh.join(" ")}</div>
          <button onClick={() => copy(fresh.join("\n"))} className="mt-2 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-black">Copy all</button>
        </div>
      )}
      {codes.length === 0 ? <p className="mt-3 text-sm">{loaded ? "No codes yet." : "Loading…"}</p> : (
        <ul className="mt-3 space-y-2">
          {codes.map((c) => (
            <li key={c.code} className={`rounded-xl border border-gray-400/50 p-3 ${c.active ? "" : "opacity-60"}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-bold">{c.code}</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${!c.active ? "bg-white/10" : c.uses >= c.max_uses ? "bg-sky-500/20 text-sky-200" : "bg-emerald-500/20 text-emerald-200"}`}>
                  {!c.active ? "Off" : c.uses >= c.max_uses ? "Used" : "Ready"}
                </span>
              </div>
              <div className="mt-1 text-xs font-semibold">{c.note ? `${c.note} · ` : ""}{c.uses} of {c.max_uses} used{c.used_at ? ` · first used ${new Date(c.used_at).toLocaleDateString()}` : ""} · made {new Date(c.created_at).toLocaleDateString()}</div>
              <div className="mt-2 flex gap-2">
                <button onClick={() => copy(c.code)} className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-black">Copy</button>
                <button disabled={busy} onClick={() => post({ action: "set-code-active", code: c.code, active: !c.active })} className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-black disabled:opacity-50">{c.active ? "Switch off" : "Switch on"}</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
