"use client";
/**
 * Fans FC (admin) — the body of /admin/fans-fc (Harry, 1 Dec 2026).
 *
 * The daily loop, top to bottom: today (play the match, start the next day),
 * today's vote (add a question, record the winner), the squad (approve or
 * remove each name: a person checks every name), and the club's settings.
 * Everything goes through /api/admin/fans-fc (admins only, service key).
 */
import { useCallback, useEffect, useState } from "react";
import Crest from "@/components/fansFc/Crest";
import { CRESTS, clubName, type FansClub, type FansMatch } from "@/lib/fansFc/types";
import type { FansVote } from "@/lib/fansFc/votes";
import type { TableRow } from "@/lib/fansFc/league";
import { goalLine, scoreLine } from "@/lib/fansFc/words";
import { POSITION_WORDS } from "@/lib/fansFc/names";

interface AdminPlayer { id: string; display_name: string; position: "GK" | "DEF" | "MID" | "FWD"; shirt_number: number | null; joined_at: string; status: "pending" | "approved" | "removed"; discord: boolean }
interface State {
  ready: boolean; club: FansClub; squadAll: AdminPlayer[]; votes: FansVote[]; matches: FansMatch[];
  table: TableRow[]; today: { opponent: string; home: boolean } | null; playedToday: boolean; matchdays: number; discordOn: boolean;
}

const btn = "rounded-xl px-4 py-2.5 text-sm font-black disabled:opacity-50";

export default function FansFcAdmin() {
  const [s, setS] = useState<State | null>(null);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/fans-fc", { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) throw new Error(d?.error ?? "Couldn't load");
      setS(d);
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : "Couldn't load", ok: false });
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const send = async (body: Record<string, unknown>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return false;
    setBusy(true); setMsg(null);
    try {
      const r = await fetch("/api/admin/fans-fc", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d?.error ?? "Something went wrong");
      setMsg({ text: d.said ?? "Done.", ok: true });
      await load();
      return true;
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : "Something went wrong", ok: false });
      return false;
    } finally { setBusy(false); }
  };

  const name = s ? clubName(s.club) : "Fans FC";
  const todays = s?.matches.find((m) => m.day === s.club.day) ?? null;
  const pending = s?.squadAll.filter((p) => p.status === "pending") ?? [];
  const approved = s?.squadAll.filter((p) => p.status === "approved") ?? [];
  const removed = s?.squadAll.filter((p) => p.status === "removed") ?? [];

  return (
    <main className="mx-auto min-h-screen max-w-2xl bg-gray-950 p-4 pb-24 text-white md:p-8" data-admin-fans-fc>
      <h1 className="text-2xl font-black">Fans FC</h1>
      <p className="mt-1 text-sm font-semibold">The club our followers run. Each day: one vote, one match, one video. Players see it at <a href="/fans-fc" className="underline">/fans-fc</a>.</p>

      {s && !s.ready && (
        <p className="mt-4 rounded-lg border border-red-500/60 bg-red-500/10 px-3 py-2 text-sm font-bold text-red-200">
          Not set up yet: run supabase/migrations/fans_fc.sql in the Supabase SQL Editor. Until then /fans-fc shows &quot;Coming soon&quot; and nothing here can save.
        </p>
      )}
      {msg && <p className={`mt-4 rounded-lg px-3 py-2 text-sm font-bold ${msg.ok ? "bg-emerald-500/15 text-emerald-200" : "bg-red-500/15 text-red-200"}`}>{msg.text}</p>}

      {s?.ready && (
        <>
          {/* 1. Today */}
          <Section title={`Today · Day ${s.club.day} of ${s.matchdays}`}>
            {todays ? (
              <div className="rounded-xl bg-black/30 p-3">
                <p className="text-lg font-black">{scoreLine(name, todays)}</p>
                <p className="mt-1 text-sm font-semibold">{todays.scorers.length ? todays.scorers.map(goalLine).join(", ") : "No goals for us."}</p>
              </div>
            ) : (
              <p className="text-sm font-semibold">
                {s.today ? <>Today: <b>{s.today.home ? `${name} v ${s.today.opponent}` : `${s.today.opponent} v ${name}`}</b> ({s.today.home ? "home" : "away"}).</> : "No fixture today: the season is over. Promotion and a new season come later."}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button className={`${btn} bg-emerald-500 text-black`} disabled={busy || !!todays || !s.today}
                onClick={() => send({ action: "play" }, `Play day ${s.club.day}'s match now? The result is final and shows on /fans-fc straight away.${s.discordOn ? " It is also posted in Discord #announcements." : ""}`)}>
                ▶ Play today&apos;s match
              </button>
              <button className={`${btn} bg-white/10`} disabled={busy || !todays}
                onClick={() => send({ action: "next-day" }, `Start day ${s.club.day + 1}? Today's vote and match stay on the page as history.`)}>
                Start day {s.club.day + 1} →
              </button>
            </div>
            <p className="mt-2 text-xs font-semibold text-white/70">
              Squad strength {s.club.squad_strength} (the league is around 50). {approved.length} approved names can score. Discord post: {s.discordOn ? "on" : "off (no bot token)"}.
            </p>
          </Section>

          {/* 2. The vote */}
          <VoteSection day={s.club.day} votes={s.votes} busy={busy} send={send} />

          {/* 3. The squad */}
          <Section title={`Squad · ${approved.length} in, ${pending.length} waiting`}>
            <p className="mb-2 text-xs font-semibold text-white/70">A person checks every name before it shows. Names only, never photos.</p>
            {pending.length > 0 && <h3 className="mb-1 mt-2 text-sm font-black text-amber-300">Waiting for a check</h3>}
            <ul className="grid gap-2">{pending.map((p) => <PlayerRow key={p.id} p={p} busy={busy} send={send} />)}</ul>
            {approved.length > 0 && <h3 className="mb-1 mt-4 text-sm font-black text-emerald-300">In the squad</h3>}
            <ul className="grid gap-2">{approved.map((p) => <PlayerRow key={p.id} p={p} busy={busy} send={send} />)}</ul>
            {removed.length > 0 && (
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-black text-white/70">Removed ({removed.length})</summary>
                <ul className="mt-2 grid gap-2">{removed.map((p) => <PlayerRow key={p.id} p={p} busy={busy} send={send} />)}</ul>
              </details>
            )}
            {s.squadAll.length === 0 && <p className="text-sm font-semibold">Nobody yet. Followers type /join-squad in the Discord.</p>}
          </Section>

          {/* 4. The club */}
          <ClubSection club={s.club} busy={busy} send={send} />

          {/* 5. The table */}
          <Section title="Table">
            <ol className="grid gap-1 text-sm">
              {s.table.map((r, i) => (
                <li key={r.club} className={`flex gap-2 rounded px-2 py-1 ${r.isFans ? "bg-emerald-500/20 font-black" : "font-semibold"}`}>
                  <span className="w-5 tabular-nums">{i + 1}</span><span className="flex-1 truncate">{r.club}</span>
                  <span className="tabular-nums">P{r.played}</span><span className="w-10 text-right tabular-nums">{r.gd > 0 ? `+${r.gd}` : r.gd}</span><span className="w-8 text-right tabular-nums">{r.points}</span>
                </li>
              ))}
            </ol>
          </Section>
        </>
      )}
    </main>
  );
}

type Send = (body: Record<string, unknown>, confirmText?: string) => Promise<boolean>;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4">
      <h2 className="mb-3 text-lg font-black">{title}</h2>
      {children}
    </section>
  );
}

function PlayerRow({ p, busy, send }: { p: AdminPlayer; busy: boolean; send: Send }) {
  const [shirt, setShirt] = useState(p.shirt_number?.toString() ?? "");
  return (
    <li className="flex flex-wrap items-center gap-2 rounded-xl bg-black/30 p-2">
      <span className="min-w-0 flex-1">
        <b className="block truncate">{p.display_name}</b>
        <span className="text-xs font-semibold text-white/70">{POSITION_WORDS[p.position]} · {new Date(p.joined_at).toLocaleDateString()}{p.discord ? " · from Discord" : ""}</span>
      </span>
      <input aria-label="Shirt number" inputMode="numeric" value={shirt} onChange={(e) => setShirt(e.target.value.replace(/\D/g, "").slice(0, 2))} placeholder="No." className="w-14 rounded-lg bg-white/10 px-2 py-2 text-center text-sm font-bold" />
      {p.status !== "approved" && <button className={`${btn} bg-emerald-500 text-black`} disabled={busy} onClick={() => send({ action: "squad", id: p.id, status: "approved", shirt_number: shirt })}>✓ Approve</button>}
      {p.status === "approved" && <button className={`${btn} bg-white/10`} disabled={busy} onClick={() => send({ action: "squad", id: p.id, status: "approved", shirt_number: shirt })}>Save number</button>}
      {p.status !== "removed" && <button className={`${btn} bg-red-500/80`} disabled={busy} onClick={() => send({ action: "squad", id: p.id, status: "removed" }, `Remove "${p.display_name}"? It comes off the page at once.`)}>✕ Remove</button>}
    </li>
  );
}

function VoteSection({ day, votes, busy, send }: { day: number; votes: FansVote[]; busy: boolean; send: Send }) {
  const [q, setQ] = useState("");
  const [opts, setOpts] = useState("");
  const recent = votes.slice(0, 6);
  return (
    <Section title={`Vote · Day ${day}`}>
      <label className="block text-xs font-black uppercase text-white/70" htmlFor="fq">Question</label>
      <input id="fq" value={q} onChange={(e) => setQ(e.target.value)} maxLength={140} placeholder="What should the club be called?" className="mt-1 w-full rounded-lg bg-white/10 px-3 py-2 text-sm font-bold" />
      <label className="mt-3 block text-xs font-black uppercase text-white/70" htmlFor="fo">Options (one per line, 2 to 6)</label>
      <textarea id="fo" value={opts} onChange={(e) => setOpts(e.target.value)} rows={4} placeholder={"Fans FC\nTikTok Town\nComment Section United"} className="mt-1 w-full rounded-lg bg-white/10 px-3 py-2 text-sm font-bold" />
      <button className={`${btn} mt-2 bg-emerald-500 text-black`} disabled={busy || !q.trim()} onClick={async () => { if (await send({ action: "vote-add", question: q, options: opts })) { setQ(""); setOpts(""); } }}>
        + Add today&apos;s vote
      </button>
      {recent.length > 0 && <h3 className="mb-1 mt-4 text-sm font-black">Votes</h3>}
      <ul className="grid gap-2">{recent.map((v) => <VoteRow key={v.id} v={v} busy={busy} send={send} />)}</ul>
    </Section>
  );
}

function VoteRow({ v, busy, send }: { v: FansVote; busy: boolean; send: Send }) {
  const [pick, setPick] = useState<number | null>(v.winning_option);
  const [note, setNote] = useState(v.source_note ?? "");
  return (
    <li className="rounded-xl bg-black/30 p-3">
      <p className="text-sm font-black">Day {v.day}: {v.question}</p>
      <div className="mt-2 grid gap-1">
        {v.options.map((o, i) => (
          <label key={i} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-bold ${pick === i ? "bg-emerald-500/25" : "bg-white/5"}`}>
            <input type="radio" name={`w-${v.id}`} checked={pick === i} onChange={() => setPick(i)} /> {o}
          </label>
        ))}
      </div>
      <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={140} placeholder="Where it came from, e.g. TikTok, most-liked comment (4.1k likes)" className="mt-2 w-full rounded-lg bg-white/10 px-3 py-2 text-xs font-bold" />
      <div className="mt-2 flex flex-wrap gap-2">
        <button className={`${btn} bg-emerald-500 text-black`} disabled={busy || pick === null} onClick={() => send({ action: "vote-decide", id: v.id, winning_option: pick, source_note: note })}>Save winner</button>
        {v.winning_option !== null && <button className={`${btn} bg-white/10`} disabled={busy} onClick={() => { setPick(null); send({ action: "vote-decide", id: v.id, winning_option: null, source_note: note }); }}>Reopen</button>}
        <button className={`${btn} bg-red-500/70`} disabled={busy} onClick={() => send({ action: "vote-delete", id: v.id }, "Delete this vote? It comes off the page.")}>Delete</button>
      </div>
    </li>
  );
}

function ClubSection({ club, busy, send }: { club: FansClub; busy: boolean; send: Send }) {
  const [f, setF] = useState({ ...club, name: club.name ?? "", tiktok_url: club.tiktok_url ?? "" });
  useEffect(() => { setF({ ...club, name: club.name ?? "", tiktok_url: club.tiktok_url ?? "" }); }, [club]);
  const field = "mt-1 w-full rounded-lg bg-white/10 px-3 py-2 text-sm font-bold";
  return (
    <Section title="Club">
      <div className="flex items-center gap-3">
        <Crest shape={f.crest} primary={f.kit_primary} secondary={f.kit_secondary} size={64} />
        <p className="text-sm font-semibold">{f.name.trim() || "Name TBD — vote on TikTok"}</p>
      </div>
      <label className="mt-3 block text-xs font-black uppercase text-white/70">Club name (empty = Name TBD)
        <input value={f.name} maxLength={40} onChange={(e) => setF({ ...f, name: e.target.value })} className={field} />
      </label>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="block text-xs font-black uppercase text-white/70">Kit colour
          <input type="color" value={f.kit_primary} onChange={(e) => setF({ ...f, kit_primary: e.target.value })} className="mt-1 h-10 w-full rounded-lg bg-white/10" />
        </label>
        <label className="block text-xs font-black uppercase text-white/70">Second colour
          <input type="color" value={f.kit_secondary} onChange={(e) => setF({ ...f, kit_secondary: e.target.value })} className="mt-1 h-10 w-full rounded-lg bg-white/10" />
        </label>
      </div>
      <p className="mt-3 text-xs font-black uppercase text-white/70">Crest</p>
      <div className="mt-1 flex gap-2">
        {CRESTS.map((c) => (
          <button key={c} aria-pressed={f.crest === c} onClick={() => setF({ ...f, crest: c })} className={`rounded-xl p-1 ${f.crest === c ? "ring-2 ring-emerald-400" : "bg-white/5"}`}>
            <Crest shape={c} primary={f.kit_primary} secondary={f.kit_secondary} size={44} />
          </button>
        ))}
      </div>
      <label className="mt-3 block text-xs font-black uppercase text-white/70">League name
        <input value={f.league_name} maxLength={60} onChange={(e) => setF({ ...f, league_name: e.target.value })} className={field} />
      </label>
      <label className="mt-3 block text-xs font-black uppercase text-white/70">Squad strength (30 to 90; the league is around 50)
        <input type="number" min={30} max={90} step={0.5} value={f.squad_strength} onChange={(e) => setF({ ...f, squad_strength: Number(e.target.value) })} className={field} />
      </label>
      <label className="mt-3 block text-xs font-black uppercase text-white/70">TikTok link
        <input value={f.tiktok_url} placeholder="https://www.tiktok.com/@…" onChange={(e) => setF({ ...f, tiktok_url: e.target.value })} className={field} />
      </label>
      <button className={`${btn} mt-3 bg-emerald-500 text-black`} disabled={busy} onClick={() => send({ action: "club", ...f })}>Save club</button>
    </Section>
  );
}
