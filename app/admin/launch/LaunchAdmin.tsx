"use client";
/**
 * Launch (admin) — the body of /admin/launch (Harry, 28 Nov 2026; rebuilt
 * 5 Dec 2026: "an admin page that's part of the actual admin pages where it's
 * super simple to track how many people are currently playing, how many are on
 * the closed beta, and the switches are just simplified").
 *
 * Top to bottom: the numbers, the switch (four buttons in a row, what each
 * does folded away), the app links, then the beta queue and codes
 * (BetaQueuePanel). Everything goes through /api/admin/launch and
 * /api/admin/beta (admins only, service key).
 */
import { useCallback, useEffect, useState } from "react";
import { BroadcastPage, Panel, Note } from "@/components/admin/broadcast/BroadcastPage";
import { LAUNCH_MODES, LOCKED_MODES, LOCK_MIX, LOCK_PAGES, MODE_WORDS, NO_APP_LINKS, PICKED_PAGES, type AppLinkId, type AppLinks, type LaunchMode, type LockPageChoice } from "@/lib/beta/launchMode";
import BetaQueuePanel from "./BetaQueuePanel";

interface Players { now: number | null; day: number | null; week: number | null; saves: number | null }
interface State { mode: LaunchMode; dbMode: LaunchMode | null; envMode: LaunchMode | null; migrationMissing: boolean; updatedAt: string | null; links?: AppLinks; players?: Players; waveSize?: number; pages?: LockPageChoice }
interface Queue { ready: boolean; queued: number; invited: number; emailList: number | null }

const LINK_ROWS: { id: AppLinkId; name: string; hint: string }[] = [
  { id: "appStore", name: "iPhone app", hint: "The TestFlight link during the beta, the App Store page after." },
  { id: "steam", name: "Steam", hint: "The Steam page, or a Steam playtest link." },
];

const show = (n: number | null | undefined) => (n == null ? "…" : n.toLocaleString());

export default function LaunchAdmin() {
  const [s, setS] = useState<State | null>(null);
  const [q, setQ] = useState<Queue | null>(null);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<Record<AppLinkId, string>>({ appStore: "", steam: "" });
  const [wave, setWave] = useState("25");

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/launch", { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) throw new Error(d?.error ?? "Couldn't load");
      setS(d);
      const l: AppLinks = d.links ?? NO_APP_LINKS;
      setDraft({ appStore: l.appStore ?? "", steam: l.steam ?? "" });
      setWave(String(d.waveSize ?? 25));
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : "Couldn't load", ok: false });
    }
    try {
      const r = await fetch("/api/admin/beta", { cache: "no-store" });
      if (r.ok) setQ(await r.json());
    } catch { /* the queue panel below says what is wrong */ }
  }, []);
  useEffect(() => { load(); }, [load]);

  const post = async (body: object, done: string) => {
    setBusy(true); setMsg(null);
    try {
      const r = await fetch("/api/admin/launch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d?.error ?? "Something went wrong");
      setMsg({ text: done, ok: true });
      await load();
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : "Something went wrong", ok: false });
    } finally { setBusy(false); }
  };

  const pick = (mode: LaunchMode) => {
    if (s?.mode === mode) return;
    if (!window.confirm(`Switch the site to "${MODE_WORDS[mode].name}"? ${MODE_WORDS[mode].line}`)) return;
    post({ mode }, `Switched to ${MODE_WORDS[mode].name}. The home page and the game follow within about a minute.`);
  };

  const saved = s?.links ?? NO_APP_LINKS;
  const linksChanged = LINK_ROWS.some((r) => draft[r.id].trim() !== (saved[r.id] ?? ""));
  const p = s?.players;
  const numbers: [string, string, string][] = [
    ["Playing now", show(p?.now), "saves written in the last 15 minutes"],
    ["Played today", show(p?.day), "in the last 24 hours"],
    ["Played this week", show(p?.week), "in the last 7 days"],
    ["Let into the beta", q ? show(q.invited) : "…", "by a wave or a code"],
    ["In the queue", q ? show(q.queued) : "…", "waiting for a wave"],
    ["Email list", q ? show(q.emailList) : "…", "left an email, no account yet"],
  ];
  const locked = !s || s.migrationMissing;

  return (
    <BroadcastPage title="Launch" sub="Who is playing, the launch switch, the app links and the beta queue" width={1100}>
      <div data-admin-launch>
        {s?.migrationMissing && (
          <p className="mb-3 rounded-lg border border-red-500/60 bg-red-500/10 px-3 py-2 text-sm font-bold text-red-200">
            Not set up yet: run supabase/migrations/site_settings.sql in the Supabase SQL Editor. Until then the site uses {s.envMode ? `the Vercel setting (${MODE_WORDS[s.envMode].name})` : "Live"} and this switch can&apos;t move.
          </p>
        )}
        {msg && <p className={`mb-3 rounded-lg px-3 py-2 text-sm font-bold ${msg.ok ? "bg-emerald-500/15 text-emerald-200" : "bg-red-500/15 text-red-200"}`} role="status">{msg.text}</p>}

        <Panel title="The numbers" note={<button className="bc-btn" onClick={load} disabled={busy}>Refresh</button>}>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6" data-launch-numbers>
            {numbers.map(([k, v, hint]) => (
              <div key={k} className="rounded-xl border border-gray-400/50 p-3">
                <dt className="text-xs font-bold">{k}</dt>
                <dd className="text-2xl font-black tabular-nums">{v}</dd>
                <dd className="text-[11px] font-semibold opacity-80">{hint}</dd>
              </div>
            ))}
          </dl>
          <Note>All saves ever: {show(p?.saves)}. A player with two save slots counts twice. In Supabase: table star_careers (column updated_at), tables beta_queue and beta_signups, or the view launch_numbers once launch_numbers.sql is run.</Note>
        </Panel>

        <Panel title="The switch" note={s ? `Now: ${MODE_WORDS[s.mode].name}${s.updatedAt ? ` · changed ${new Date(s.updatedAt).toLocaleString()}` : ""}` : "…"}>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4" role="group" aria-label="Launch switch">
            {LAUNCH_MODES.map((m) => {
              const on = s?.mode === m;
              return (
                <button key={m} disabled={busy || locked} onClick={() => pick(m)} aria-pressed={on} data-mode={m}
                  className={`rounded-xl border p-3 text-left disabled:opacity-60 ${on ? "border-emerald-600 bg-emerald-600 text-white" : "border-gray-400/50"}`}>
                  <span className="flex items-center gap-2 text-base font-black">{MODE_WORDS[m].name}{on && <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-black uppercase">On</span>}</span>
                  <span className="block text-xs font-bold">{MODE_WORDS[m].line}</span>
                </button>
              );
            })}
          </div>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-bold">What each position does</summary>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              {LAUNCH_MODES.map((m) => (
                <div key={m}>
                  <b>{MODE_WORDS[m].name}</b>
                  <ul className="list-disc pl-5 text-xs font-semibold">{MODE_WORDS[m].detail.map((d) => <li key={d}>{d}</li>)}</ul>
                </div>
              ))}
            </div>
          </details>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm font-bold">
            <label htmlFor="next-wave">Places in the next wave</label>
            <input id="next-wave" type="number" min={1} max={500} value={wave} onChange={(e) => setWave(e.target.value)} data-next-wave
              className="w-24 rounded-lg border border-gray-400/60 bg-transparent px-3 py-2 text-sm" />
            <button className="bc-btn" disabled={busy || locked || wave === String(s?.waveSize ?? 25)}
              onClick={() => post({ waveSize: Number(wave) }, `Saved. The home page now says ${wave} places, within about a minute.`)}>Save</button>
            <span className="font-semibold opacity-80">Shown on the home page in Coming soon and Closed beta.</span>
          </div>
          <Note>Only Road to the Golden Ball is ever locked; the other games stay open. Admins and testers can always play.</Note>
        </Panel>

        <Panel title="The page people land on" note="In Coming soon and in Closed beta">
          <div className="grid gap-4">
            {LOCKED_MODES.map((m) => {
              const now = (s?.pages ?? PICKED_PAGES)[m] ?? "0";
              return (
                <div key={m} role="group" aria-label={`Page in ${MODE_WORDS[m].name}`} data-lock-pages={m}>
                  <b className="mb-1 block text-sm">{MODE_WORDS[m].name}</b>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {[{ id: LOCK_MIX, name: "Trailer or One kick, at random", slug: "mix" }, ...LOCK_PAGES, { id: "0", name: "Today's page", slug: "today" }].map((p) => {
                      const on = now === p.id;
                      return (
                        <button key={p.id} disabled={busy || locked || on} aria-pressed={on} data-lock-page={p.id}
                          onClick={() => post({ page: { mode: m, id: p.id } }, `Saved. In ${MODE_WORDS[m].name} the home page now shows ${p.id === "0" ? "today's page" : p.id === LOCK_MIX ? "the trailer or One kick, at random" : p.name.toLowerCase()}, within about a minute.`)}
                          className={`grid gap-1 rounded-xl border p-1.5 text-left text-xs font-bold ${locked ? "opacity-60" : ""} ${on ? "border-emerald-600 bg-emerald-600 text-white" : "border-gray-400/50"}`}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`/home/lock/pick-${p.slug}.webp`} width={180} height={300} alt="" loading="lazy" decoding="async" className="block w-full rounded-lg" />
                          <span className="px-0.5 pb-0.5">{p.name}{on && " · On"}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-bold">
            <span>Look at one:</span>
            {LOCK_PAGES.map((p) => <a key={p.id} className="inline-flex min-h-[44px] items-center underline" href={`/beta/locked?look=${p.id}`} target="_blank" rel="noreferrer">{p.name}</a>)}
          </div>
          <Note>This never moves the switch above. Each page also has its own link for one video: {LOCK_PAGES.map((p) => `knowitball.co.uk/beta/${p.slug}`).join(", ")}. While the game is open to everyone those links go to the home page. Joins from each page are counted below, under Joined from.</Note>
        </Panel>

        <Panel title="App links" note="Shown under Get the game on the home page">
          <div className="grid gap-3">
            {LINK_ROWS.map((r) => (
              <label key={r.id} className="grid gap-1 text-sm font-bold">
                <span>{r.name} <span className="font-semibold opacity-80">· {r.hint}</span></span>
                <input type="url" inputMode="url" placeholder="https://  (empty = Coming soon)" value={draft[r.id]} data-link={r.id}
                  onChange={(e) => setDraft((d) => ({ ...d, [r.id]: e.target.value }))}
                  className="w-full rounded-lg border border-gray-400/60 bg-transparent px-3 py-2 text-sm" />
              </label>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button className="bc-btn" data-main="true" disabled={busy || locked || !linksChanged}
              onClick={() => post({ links: { appStore: draft.appStore, steam: draft.steam } }, "App links saved. The home page follows within about a minute.")}>
              Save app links
            </button>
            {linksChanged && <span className="text-xs font-bold">Not saved yet</span>}
          </div>
          <Note>With a link, the home says &quot;Get the beta app&quot; in Coming soon, Closed beta and Open beta, and &quot;Get it here&quot; in Live. An empty box shows &quot;Coming soon&quot;.</Note>
        </Panel>

        <BetaQueuePanel />
      </div>
    </BroadcastPage>
  );
}
