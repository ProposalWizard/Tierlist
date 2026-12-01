"use client";
/**
 * Launch (admin) — the body of /admin/launch (Harry, 28 Nov 2026).
 *
 * The switch: four positions, one tap each, through /api/admin/launch (admins
 * only, service key). The beta queue, waves and codes sit below (BetaQueuePanel).
 */
import { useCallback, useEffect, useState } from "react";
import { LAUNCH_MODES, MODE_WORDS, type LaunchMode } from "@/lib/beta/launchMode";
import BetaQueuePanel from "./BetaQueuePanel";

interface State { mode: LaunchMode; dbMode: LaunchMode | null; envMode: LaunchMode | null; migrationMissing: boolean; updatedAt: string | null }

export default function LaunchAdmin() {
  const [s, setS] = useState<State | null>(null);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/launch", { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) throw new Error(d?.error ?? "Couldn't load");
      setS(d);
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : "Couldn't load", ok: false });
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const pick = async (mode: LaunchMode) => {
    if (s?.mode === mode) return;
    if (!window.confirm(`Switch the site to "${MODE_WORDS[mode].name}"? ${MODE_WORDS[mode].line}`)) return;
    setBusy(true); setMsg(null);
    try {
      const r = await fetch("/api/admin/launch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d?.error ?? "Something went wrong");
      setMsg({ text: `Switched to ${MODE_WORDS[mode].name}. The home page and the game follow within about a minute.`, ok: true });
      await load();
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : "Something went wrong", ok: false });
    } finally { setBusy(false); }
  };

  return (
    <main className="mx-auto min-h-screen max-w-2xl bg-gray-950 p-4 pb-24 text-white md:p-8" data-admin-launch>
      <h1 className="text-2xl font-black">Launch</h1>
      <p className="mt-1 text-sm font-semibold">One switch for the whole launch. Only Road to the Golden Ball is ever locked; the other games stay open. Admins and testers can always play.</p>

      {s?.migrationMissing && (
        <p className="mt-4 rounded-lg border border-red-500/60 bg-red-500/10 px-3 py-2 text-sm font-bold text-red-200">
          Not set up yet: run supabase/migrations/site_settings.sql in the Supabase SQL Editor. Until then the site uses {s.envMode ? `the Vercel setting (${MODE_WORDS[s.envMode].name})` : "Live"} and this switch can&apos;t move.
        </p>
      )}
      {msg && <p className={`mt-4 rounded-lg px-3 py-2 text-sm font-bold ${msg.ok ? "bg-emerald-500/15 text-emerald-200" : "bg-red-500/15 text-red-200"}`}>{msg.text}</p>}

      <section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4">
        <h2 className="text-lg font-black">The switch</h2>
        <p className="mt-1 text-xs font-semibold">Now: <b>{s ? MODE_WORDS[s.mode].name : "…"}</b>{s?.updatedAt ? ` · changed ${new Date(s.updatedAt).toLocaleString()}` : ""}</p>
        <ul className="mt-3 grid gap-2">
          {LAUNCH_MODES.map((m) => {
            const on = s?.mode === m;
            return (
              <li key={m}>
                <button
                  disabled={busy || !s || s.migrationMissing}
                  onClick={() => pick(m)}
                  aria-pressed={on}
                  className={`w-full rounded-xl p-3 text-left disabled:opacity-60 ${on ? "bg-emerald-500/20 ring-2 ring-emerald-400" : "bg-black/30"}`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base font-black">{MODE_WORDS[m].name}</span>
                    {on && <span className="rounded-full bg-emerald-500/30 px-2 py-0.5 text-[10px] font-black uppercase">On</span>}
                  </div>
                  <div className="text-sm font-bold">{MODE_WORDS[m].line}</div>
                  <ul className="mt-1 list-disc pl-5 text-xs font-semibold">
                    {MODE_WORDS[m].detail.map((d) => <li key={d}>{d}</li>)}
                  </ul>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <BetaQueuePanel />
    </main>
  );
}
