/**
 * /fans-fc — FANS FC (Harry, 1 Dec 2026). "Can TikTok take a Sunday league
 * club to the Premier League? The most-liked comment makes every decision."
 *
 * A club run by our followers. Its own game on the site (home tile in
 * components/home/games.ts), not part of Road to the Golden Ball, and open in
 * every launch mode (lib/beta/gate.ts only locks the career's own page).
 * Plan: docs/plans/2026-12-01-fans-fc.md. Run from /admin/fans-fc.
 *
 * Shows: the club (or "Name TBD — vote on TikTok"), Day N, today's vote, the
 * latest result and its goals, the league table, the squad (names only, never
 * photos), and two big buttons: Join the squad (Discord) and Follow on TikTok.
 * Before fans_fc.sql is run: a "Coming soon" page.
 * In local development only, ?preview=1 fills it with made-up rows (for
 * screenshots); a production build never shows them.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { DISCORD_INVITE } from "@/lib/discord";
import { publicState, type FansState } from "@/lib/fansFc/server";
import { clubName, DEFAULT_CLUB, type FansMatch, type FansPlayer } from "@/lib/fansFc/types";
import { currentVote, decided, winnerOf } from "@/lib/fansFc/votes";
import { MATCHDAYS, computeTable, resultWord } from "@/lib/fansFc/league";
import { playMatchday, todaysFixture } from "@/lib/fansFc/play";
import { goalLine } from "@/lib/fansFc/words";
import { POSITION_WORDS } from "@/lib/fansFc/names";

export const metadata: Metadata = {
  title: "Fans FC — the club our followers run",
  description: "Can TikTok take a Sunday league club to the Premier League? The most-liked comment makes every decision. Join the squad on Discord.",
  alternates: { canonical: "/fans-fc" },
  openGraph: { siteName: "Knowitball", images: [{ url: "/home/thumbs/fansfc-wide.webp", width: 1280, height: 720, alt: "Fans FC" }] },
};
export const dynamic = "force-dynamic";

const DISCORD = DISCORD_INVITE || "https://discord.gg/4kvXDZRBnh";
const TIKTOK_FALLBACK = process.env.NEXT_PUBLIC_TIKTOK_URL?.trim() || null;

export default async function FansFcPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const preview = process.env.NODE_ENV !== "production" && searchParams?.preview === "1";
  const s = preview ? previewState() : await publicState();
  if (!s.ready) return <ComingSoon />;

  const name = clubName(s.club);
  const named = !!s.club.name?.trim();
  const table = computeTable(s.matches, name);
  const latest = s.matches.length ? s.matches[s.matches.length - 1] : null;
  const playedToday = latest?.day === s.club.day;
  const next = playedToday ? null : todaysFixture(s.club.day);
  const vote = currentVote(s.votes);
  const past = decided(s.votes).filter((v) => v.id !== vote?.id).slice(0, 5);
  const tiktok = s.club.tiktok_url || TIKTOK_FALLBACK;
  const { kit_primary: kp, kit_secondary: ks } = s.club;

  return (
    <main className="min-h-screen bg-[#0b1410] pb-16 text-white" data-fans-fc>
      <div className="mx-auto max-w-xl px-4">
        {/* The club */}
        <header className="pt-6 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/home/site/fansfc-icon.webp" width={112} height={112} alt="Fans FC" className="mx-auto h-28 w-28 rounded-3xl shadow-lg" />
          <p className="mt-3 text-xs font-black uppercase tracking-[0.18em] text-emerald-300">The club our followers run</p>
          <h1 className="mt-1 text-[32px] font-black leading-tight tracking-tight">
            {named ? name : <>Name TBD <span className="block text-lg font-extrabold text-emerald-200">vote on TikTok</span></>}
          </h1>
          <p className="mt-2 text-sm font-semibold text-white/80">{s.club.league_name} · <b className="text-white">Day {s.club.day}</b> of {MATCHDAYS}</p>
          <p className="mx-auto mt-3 max-w-sm text-[15px] font-semibold leading-snug text-white/90">
            Can TikTok take a Sunday league club to the Premier League? The most-liked comment makes every decision.
          </p>
        </header>

        {/* The two big buttons */}
        <div className="mt-5 grid gap-3">
          <a href={DISCORD} rel="noopener" className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[#5865F2] px-4 text-lg font-black shadow-lg active:scale-[.98]" data-fans-join>
            Join the squad → Discord
          </a>
          {tiktok ? (
            <a href={tiktok} rel="noopener" className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-white px-4 text-lg font-black text-black shadow-lg active:scale-[.98]" data-fans-tiktok>
              Follow on TikTok
            </a>
          ) : (
            <span className="flex min-h-[56px] items-center justify-center rounded-2xl border border-white/25 px-4 text-lg font-black text-white/70" data-fans-tiktok>
              Follow on TikTok · link soon
            </span>
          )}
          <p className="text-center text-xs font-semibold text-white/70">On Discord, type <b className="text-white">/join-squad</b> to get your name on a shirt. A person checks every name.</p>
        </div>

        {/* Today's vote */}
        <Card title={vote && vote.day === s.club.day ? `Today's vote · Day ${vote.day}` : vote ? `Last vote · Day ${vote.day}` : "Today's vote"}>
          {vote ? (
            <>
              <p className="text-lg font-black leading-snug">{vote.question}</p>
              <ul className="mt-3 grid gap-2">
                {vote.options.map((o, i) => {
                  const won = vote.winning_option === i;
                  return (
                    <li key={i} className={`rounded-xl px-3 py-2.5 text-[15px] font-bold ${won ? "bg-emerald-400 text-black" : "bg-white/10"}`}>
                      {won && "✓ "}{o}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-xs font-semibold text-white/70">
                {winnerOf(vote) ? `Decided${vote.source_note ? `: ${vote.source_note}` : "."}` : "Vote in the TikTok comments. The most-liked comment wins."}
              </p>
            </>
          ) : (
            <p className="text-[15px] font-semibold text-white/80">The first question comes with the first video. Follow on TikTok so you don&apos;t miss it.</p>
          )}
        </Card>

        {/* The match */}
        <Card title={latest ? `Latest result · Day ${latest.day}` : "First match"}>
          {latest ? <Result fansName={name} m={latest} /> : <p className="text-[15px] font-semibold text-white/80">No match played yet.</p>}
          {next && (
            <p className="mt-3 rounded-xl bg-white/5 px-3 py-2 text-sm font-bold">
              Today: {next.home ? `${name} v ${next.opponent}` : `${next.opponent} v ${name}`} <span className="text-white/60">({next.home ? "home" : "away"})</span>
            </p>
          )}
        </Card>

        {/* The table */}
        <Card title={s.club.league_name}>
          <table className="w-full text-left text-sm" data-fans-table>
            <thead>
              <tr className="text-[11px] font-black uppercase text-white/60">
                <th className="w-7 py-1 font-black">#</th><th className="py-1 font-black">Club</th>
                <th className="w-8 py-1 text-right font-black">P</th><th className="w-9 py-1 text-right font-black">GD</th><th className="w-9 py-1 text-right font-black">Pts</th>
              </tr>
            </thead>
            <tbody>
              {table.map((r, i) => (
                <tr key={r.club} className={r.isFans ? "bg-emerald-400/20 font-black" : "border-t border-white/5 font-semibold"}>
                  <td className="py-1.5 pl-1 tabular-nums">{i + 1}</td>
                  <td className="max-w-0 truncate py-1.5">{r.club}</td>
                  <td className="py-1.5 text-right tabular-nums">{r.played}</td>
                  <td className="py-1.5 text-right tabular-nums">{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
                  <td className="py-1.5 pr-1 text-right tabular-nums">{r.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs font-semibold text-white/60">Top of the table goes up. {MATCHDAYS} matchdays, one a day.</p>
        </Card>

        {/* The squad */}
        <Card title={`The squad · ${s.squad.length}`}>
          {s.squad.length ? (
            <ul className="grid gap-1.5" data-fans-squad>
              {s.squad.map((p) => (
                <li key={p.id} className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-sm font-black" style={{ background: kp, color: ks }}>{p.shirt_number ?? "–"}</span>
                  <span className="min-w-0 flex-1 truncate text-[15px] font-bold">{p.display_name}</span>
                  <span className="text-xs font-bold text-white/60">{POSITION_WORDS[p.position]}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[15px] font-semibold text-white/80">Nobody yet. Be the first: type /join-squad in our Discord.</p>
          )}
          <p className="mt-2 text-xs font-semibold text-white/60">Names only. Every name is checked by a person before it shows here.</p>
        </Card>

        {past.length > 0 && (
          <Card title="What you decided">
            <ul className="grid gap-1.5 text-sm font-semibold">
              {past.map((v) => (
                <li key={v.id}><span className="text-white/60">Day {v.day}:</span> {v.question} <b className="text-emerald-300">{winnerOf(v)}</b></li>
              ))}
            </ul>
          </Card>
        )}

        <p className="mt-8 text-center text-xs font-semibold text-white/60">
          Results come from the same match sim as our football game, <Link href="/" className="underline">Road to the Golden Ball</Link>.
        </p>
      </div>
    </main>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
      <h2 className="mb-3 text-xs font-black uppercase tracking-[0.14em] text-emerald-300">{title}</h2>
      {children}
    </section>
  );
}

function Result({ fansName, m }: { fansName: string; m: FansMatch }) {
  const w = resultWord(m);
  const homeName = m.home ? fansName : m.opponent, awayName = m.home ? m.opponent : fansName;
  const hs = m.home ? m.goals_for : m.goals_against, as = m.home ? m.goals_against : m.goals_for;
  const ours = m.events?.goals ?? m.scorers;
  return (
    <div data-fans-result>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
        <span className={`text-[15px] leading-tight ${m.home ? "font-black" : "font-bold text-white/85"}`}>{homeName}</span>
        <span className="rounded-xl bg-black/40 px-3 py-1.5 text-3xl font-black tabular-nums">{hs}–{as}</span>
        <span className={`text-[15px] leading-tight ${m.home ? "font-bold text-white/85" : "font-black"}`}>{awayName}</span>
      </div>
      <p className="mt-2 text-center">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-black ${w === "W" ? "bg-emerald-400 text-black" : w === "L" ? "bg-red-500 text-white" : "bg-white/20"}`}>
          {w === "W" ? "WIN" : w === "L" ? "LOSS" : "DRAW"}
        </span>
      </p>
      {ours.length > 0 && (
        <ul className="mt-3 grid gap-1 text-sm font-semibold">
          {ours.map((g, i) => (
            <li key={i} className={`flex items-center gap-2 ${g.side === "us" ? "" : "text-white/60"}`}>
              <span aria-hidden>⚽</span>
              {g.side === "us" ? <span>{goalLine(g)}{g.assist ? <span className="text-white/60"> · assist {g.assist}</span> : null}</span> : <span>{m.opponent} {g.minute}&apos;</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ComingSoon() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#0b1410] px-4 py-10 text-center text-white" data-fans-fc-soon>
      <div className="max-w-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/home/site/fansfc-icon.webp" width={112} height={112} alt="Fans FC" className="mx-auto h-28 w-28 rounded-3xl shadow-lg" />
        <p className="mt-4 text-xs font-black uppercase tracking-[0.18em] text-emerald-300">Coming soon</p>
        <h1 className="mt-1 text-[30px] font-black leading-tight">Fans FC</h1>
        <p className="mt-3 text-[15px] font-semibold leading-snug text-white/90">
          Can TikTok take a Sunday league club to the Premier League? The most-liked comment makes every decision.
        </p>
        <a href={DISCORD} rel="noopener" className="mt-6 flex min-h-[56px] items-center justify-center rounded-2xl bg-[#5865F2] px-4 text-lg font-black shadow-lg">
          Join the squad on Discord
        </a>
        <p className="mt-3 text-xs font-semibold text-white/70">Type /join-squad there to get your name on a shirt.</p>
      </div>
    </main>
  );
}

/** Made-up rows for local screenshots only (?preview=1, never in production). */
function previewState(): FansState {
  const names: [string, FansPlayer["position"]][] = [["Keeper Kev", "GK"], ["Big Dave", "FWD"], ["Sid", "FWD"], ["Mo", "MID"], ["Jess", "MID"], ["Tommo", "DEF"], ["Raz", "DEF"], ["Lil Pete", "MID"]];
  const squad: FansPlayer[] = names.map(([display_name, position], i) => ({ id: `p${i}`, display_name, position, shirt_number: i + 1, joined_at: "2026-12-01", status: "approved" }));
  const matches = [1, 2, 3].map((d) => playMatchday({ day: d, strength: 49, squad, seed: d * 31 })!).filter(Boolean);
  return {
    ready: true,
    club: { ...DEFAULT_CLUB, day: 4 },
    squad,
    matches,
    votes: [
      { id: "v4", day: 4, question: "What should the club be called?", options: ["Fans FC", "TikTok Town", "Comment Section United"], winning_option: null, source_note: null, created_at: "2026-12-04T09:00:00Z" },
      { id: "v3", day: 3, question: "Home kit colour?", options: ["Green", "Purple", "Orange"], winning_option: 0, source_note: "TikTok, most-liked comment", created_at: "2026-12-03T09:00:00Z" },
    ],
  };
}
