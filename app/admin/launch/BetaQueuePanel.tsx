"use client";
/**
 * The beta queue on Admin → Launch (Harry, 28 Nov 2026, steps 2-3): how many
 * are queued and let in, "Open next wave (N)", the audit list of waves, the
 * next ten in line, and (BetaCodesPanel) one-use codes. All through
 * /api/admin/beta (admins only, service key).
 */
import { useCallback, useEffect, useState } from "react";
import { LOCK_PAGES } from "@/lib/beta/launchMode";
import BetaCodesPanel, { type CodeRow } from "./BetaCodesPanel";

interface Summary {
  ready: boolean; queued: number; invited: number; founding: number; optIn: number; emailList: number | null;
  pages?: { source: string; joined: number }[];
  waves: { wave: number; size: number; invited: number; opened_at: string }[];
  next: { email: string | null; joined_at: string; bonus: number }[];
  codesReady?: boolean; codes?: CodeRow[];
}

export default function BetaQueuePanel() {
  const [s, setS] = useState<Summary | null>(null);
  const [size, setSize] = useState(25);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/beta", { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) throw new Error(d?.error ?? "Couldn't load");
      setS(d);
    } catch (e) { setMsg({ text: e instanceof Error ? e.message : "Couldn't load", ok: false }); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const open = async () => {
    const n = Math.max(1, Math.min(500, Math.floor(size) || 25));
    if (!window.confirm(`Let the next ${n} people in now? They get an email${" "}and a "You're in!" notice, and the wave is posted on Discord.`)) return;
    setBusy(true); setMsg(null);
    try {
      const r = await fetch("/api/admin/beta", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "open-wave", size: n }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d?.error ?? "Something went wrong");
      setMsg({ text: `Wave ${d.wave} is open: ${d.invited} let in.${d.notes ? ` ${d.notes}` : ""}`, ok: true });
      await load();
    } catch (e) { setMsg({ text: e instanceof Error ? e.message : "Something went wrong", ok: false }); }
    finally { setBusy(false); }
  };

  return (
    <>
      <section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4" data-admin-beta-queue>
        <h2 className="text-lg font-black">The beta queue</h2>
        {s && !s.ready && (
          <p className="mt-3 rounded-lg border border-red-500/60 bg-red-500/10 px-3 py-2 text-sm font-bold text-red-200">
            Not set up yet: run supabase/migrations/beta_queue.sql in the Supabase SQL Editor. Until then /beta keeps only emails, and in Closed beta only admins and testers can play.
          </p>
        )}
        {msg && <p className={`mt-3 rounded-lg px-3 py-2 text-sm font-bold ${msg.ok ? "bg-emerald-500/15 text-emerald-200" : "bg-red-500/15 text-red-200"}`}>{msg.text}</p>}
        <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          {[["In the queue", s?.queued], ["Let in", s?.invited], ["Founding Players", s?.founding], ["Want news", s?.optIn]].map(([k, v]) => (
            <div key={String(k)} className="rounded-xl border border-gray-400/50 p-3"><dt className="text-xs font-bold">{k}</dt><dd className="text-xl font-black">{v ?? "…"}</dd></div>
          ))}
        </dl>
        {s?.emailList != null && <p className="mt-2 text-xs font-semibold">Email list (older sign-ups, no account yet): {s.emailList}. They keep their early place when they sign in with the same email.</p>}

        {!!s?.pages?.length && (
          <>
            <h3 className="mt-5 text-sm font-black">Joined from</h3>
            <dl className="mt-1 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3 lg:grid-cols-6" data-joined-from>
              {s.pages.map((p) => (
                <div key={p.source} className="rounded-xl border border-gray-400/50 p-3"><dt className="text-xs font-bold">{p.source === "home" ? "Today's page" : p.source === "beta" ? "/beta" : LOCK_PAGES.find((x) => x.source === p.source)?.name ?? p.source}</dt><dd className="text-xl font-black">{p.joined}</dd></div>
              ))}
            </dl>
          </>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label className="text-sm font-bold" htmlFor="wave-size">Wave size</label>
          <input id="wave-size" type="number" min={1} max={500} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-20 rounded-lg border border-gray-400/60 bg-transparent px-3 py-2 text-sm" />
          <button disabled={busy || !s?.ready || !s?.queued} onClick={open} className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-black text-black disabled:opacity-50">
            {busy ? "Opening…" : `Open next wave (${Math.max(1, Math.floor(size) || 25)})`}
          </button>
        </div>

        <h3 className="mt-5 text-sm font-black">Next in line</h3>
        {!s ? <p className="mt-1 text-sm">Loading…</p> : s.next.length === 0 ? <p className="mt-1 text-sm">Nobody waiting.</p> : (
          <ol className="mt-1 list-decimal space-y-1 pl-5 text-xs font-semibold">
            {s.next.map((n, i) => <li key={i} className="break-all">{n.email ?? "no email"} · joined {new Date(n.joined_at).toLocaleDateString()}{n.bonus ? ` · +${n.bonus} from friends` : ""}</li>)}
          </ol>
        )}

        <h3 className="mt-5 text-sm font-black">Waves opened</h3>
        {!s ? null : s.waves.length === 0 ? <p className="mt-1 text-sm">None yet.</p> : (
          <ul className="mt-1 space-y-1 text-xs font-semibold">
            {s.waves.map((w) => <li key={w.wave} className="rounded-lg border border-gray-400/50 px-3 py-2">Wave {w.wave} · {w.invited} of {w.size} let in · {new Date(w.opened_at).toLocaleString()}</li>)}
          </ul>
        )}
      </section>
      <BetaCodesPanel ready={!!s?.codesReady} loaded={!!s} codes={s?.codes ?? []} reload={load} />
    </>
  );
}
