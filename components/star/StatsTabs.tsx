"use client";

/**
 * THE STATS PAGE, IN THE LEAGUE PAGE'S LOOK (Mikey, 1 Dec 2026: "go with
 * concept B"). Your card on the left, shown whole, with this season and your
 * career in a glass panel beside it; the tabs are the League's tab bar under
 * them; every block below is a glass panel with an amber heading, like the
 * League's tables. No live blur anywhere (it made the laptop lag).
 * The page as it was before is frozen in legacy-ui-2026-12/StatsTabs.tsx;
 * lib/star/screenLooks.ts flips it back with one word.
 *
 * THE STATS PAGE (master plan step 2, Mikey 22 Oct 2026). Your card on the
 * left, shown whole; the four tabs stacked in the gap to its right:
 *
 *   Stats        this season and your career side by side (plus trophies),
 *                season by season (tap one: the awards you won in it), the
 *                cabinet, goals and assists by season, per club, one
 *                International row. Sharpness, energy, fame, standing, the
 *                board, the manager, boots and skills are not on this page.
 *   Records      your league's records and your bests open; real-world records and Hall of Fame folded.
 *   Achievements the whole list, rarity only (no XP), no box of its own.
 *   Contract     on paper, like the one you signed.
 *
 * Numbers come from lib/star/careerOverview.ts and careerRecords.ts.
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { CareerState } from "@/lib/star/types";
import { careerOverview } from "@/lib/star/careerOverview";
import { rivalGoalsNow, rivalSurname } from "@/lib/star/goldenRival";
import { RECORDS } from "@/lib/star/records";
import { loadLeagueRecords, type LeagueRecord } from "@/lib/star/leagueRecords";
import { divisionOf, leagueNameFor } from "@/lib/star/calendar";
import { hallChases, amount, surnameOf, type HallRecord } from "@/lib/star/hallRecords";
import { CLUB_SHORT_NAMES } from "@/lib/star/clubs";
import { kitsOf } from "@/lib/star/kits";
import { awardsInSeason } from "@/lib/star/awardText";
import ClubBadge from "./ClubBadge";
import NationFlag from "./NationFlag";
import { nationOf } from "@/lib/star/competitions";
import { ClubCard, StatBar, RiseIn, useClubTheme, clubTheme, rgba } from "./ui";
import { CardTitle, SegTabs } from "./screenKit";
import { wearsOld } from "@/lib/star/screenLooks";
import StatsTabsOld from "./legacy-ui-2026-12/StatsTabs";
import PlayerCard from "./PlayerCard";
import ContractPaper from "./ContractPaper";
import { AchievementList } from "./SecondaryScreens";
import { ArcChart, CabinetGrid, SeasonList } from "./CareerOverview";
import CareerGoalsGallery from "./CareerGoalsGallery";
import { useLeoUpdate } from "@/lib/star/leoUpdate";
import { seasonStartYear } from "@/lib/star/calendar";

const short = (club: string) => CLUB_SHORT_NAMES[club] ?? club.replace(/\s+(FC|AFC)$/i, "");
const seasonLabel = (c: CareerState, s: number) => {
  // The same season years as Stats and Goals (calendar.ts seasonStartYear): this read one year ahead.
  const y = seasonStartYear(c.player.startYear, s);
  return `${String(y).slice(2)}/${String(y + 1).slice(2)}`;
};

const VIEWS = [
  { id: "stats", label: "Stats", icon: "📊" },
  { id: "records", label: "Records", icon: "🏅" },
  { id: "achievements", label: "Achievements", icon: "⭐" },
  { id: "contract", label: "Contract", icon: "📝" },
  // Every goal of your career (Leo, 22 Oct 2026). Shown only with Leo's 24 Oct update on (lib/star/leoUpdate.ts).
  { id: "goals", label: "Goals", icon: "⚽" },
] as const;
type View = (typeof VIEWS)[number]["id"];
let lastView: View = "stats";

interface StatsTabsProps {
  career: CareerState; onRenew: () => void; onRetireAfter?: (season: number | null) => void;
  /** Open on this tab. Otherwise the last one. */
  startView?: View;
  /** Your own retired careers' records (lib/star/hallRecords.ts). */
  hallRecords?: HallRecord[];
  /** Above the achievements: your first steps, until they are all done (UnlockChain.tsx). */
  achievementsTop?: ReactNode;
}

/** The page: the League look, or its frozen original when lib/star/screenLooks.ts says "old". */
export default function StatsTabs(props: StatsTabsProps) {
  return wearsOld("stats") ? <StatsTabsOld {...props} /> : <StatsTabsNew {...props} />;
}

function StatsTabsNew({ career, onRenew, onRetireAfter, hallRecords, startView, achievementsTop }: StatsTabsProps) {
  const [view, setViewState] = useState<View>(startView ?? lastView);
  const setView = (v: View) => { lastView = v; setViewState(v); };
  const { glow } = useClubTheme(career);
  const goalsOn = useLeoUpdate("goalsGallery");
  const views = VIEWS.filter((v) => v.id !== "goals" || goalsOn);
  // The update switched off while on Goals: back to Stats.
  const shown: View = view === "goals" && !goalsOn ? "stats" : view;
  return (
    <div className="pb-2">
      <PlayerCard career={career} aside={<SeasonPanel career={career} glow={glow} />} saveButton={false} scale={0.93} />
      <div data-stats-row className="mt-2">
        <SegTabs tight itemAttr="data-stats-chip" value={shown} onChange={setView} tabs={views.map((v) => [v.id, v.label] as const)} />
      </div>
      <RiseIn key={shown} className="mt-2">
        {shown === "stats" && <RivalPanel career={career} glow={glow} />}
        {shown === "stats" && <StatsTab career={career} glow={glow} />}
        {shown === "records" && <Records career={career} glow={glow} hallRecords={hallRecords} />}
        {shown === "achievements" && <AchievementList career={career} top={achievementsTop} />}
        {shown === "contract" && <ContractPaper career={career} onRenew={onRenew} onRetireAfter={onRetireAfter} />}
        {shown === "goals" && goalsOn && <CareerGoalsGallery career={career} />}
      </RiseIn>
    </div>
  );
}

/**
 * YOU AGAINST YOUR RIVAL for the Golden Ball (lib/star/goldenRival.ts): goals
 * this season and Golden Balls. Only once there is one.
 */
function RivalPanel({ career, glow }: { career: CareerState; glow: string }) {
  const r = career.goldenRival;
  if (!r) return null;
  const his = rivalGoalsNow(career), yours = career.seasonStats.goals;
  const ahead = (a: number, b: number) => (a > b ? "text-amber-300" : "text-white");
  const rows: [string, number, number][] = [["Goals this season", yours, his], ["Golden Balls", career.ballonDorWins ?? 0, r.balls]];
  return (
    <ClubCard glow={glow} className="mb-2 px-3 py-2.5" data-rival-panel>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[15px] font-black text-white">You</span>
        <span className="text-[12px] font-black text-amber-300">Your rival</span>
        <span className="min-w-0 truncate text-[15px] font-black text-white">{rivalSurname(r)}</span>
      </div>
      {rows.map(([label, a, b]) => (
        <div key={label} className="mt-1 grid grid-cols-[48px_1fr_48px] items-center">
          <span className={`sk-num text-[24px] leading-none tabular-nums ${ahead(a, b)}`}>{a}</span>
          <span className="text-center text-[12.5px] font-bold text-white/85">{label}</span>
          <span className={`sk-num text-right text-[24px] leading-none tabular-nums ${ahead(b, a)}`}>{b}</span>
        </div>
      ))}
      <div className="mt-1.5 text-right text-[12px] font-bold text-white/70">Plays for {short(r.club)}</div>
    </ClubCard>
  );
}

/**
 * THIS SEASON AND YOUR CAREER, beside your card (concept B): one glass panel,
 * a row each. The numbers are the old four tiles' (Apps, Goals, Assists,
 * Trophies) plus your average match rating.
 */
function SeasonPanel({ career, glow }: { career: CareerState; glow: string }) {
  const sS = career.seasonStats, cS = career.careerStats;
  const seasonTrophies = career.trophies.filter((t) => t.season === career.season).length;
  const avg = (total: number, n: number) => (n > 0 ? (total / n).toFixed(1) : "\u2014");
  const rows: { label: string; season: string | number; career: string | number; gold?: boolean }[] = [
    { label: "Apps", season: sS.appearances, career: cS.appearances },
    { label: "Goals", season: sS.goals, career: cS.goals },
    { label: "Assists", season: sS.assists, career: cS.assists },
    { label: "Rating", season: avg(sS.totalRating, sS.ratingCount), career: avg(cS.totalRating, cS.ratingCount) },
    { label: "Trophies", season: seasonTrophies, career: career.trophies.length, gold: true },
  ];
  return (
    <ClubCard glow={glow} className="flex flex-1 flex-col overflow-hidden" data-season-panel>
      <div className="grid grid-cols-[1fr_38px_40px] items-end gap-1 border-b border-white/10 bg-black/20 px-2.5 py-1.5 text-[8.5px] font-black uppercase tracking-wider">
        <span className="text-amber-300">Season</span>
        <span className="text-center text-white/60">Now</span>
        <span className="text-center text-white/85">Career</span>
      </div>
      <div className="flex flex-1 flex-col justify-evenly">
        {rows.map((r, i) => (
          <div key={r.label} className={`grid grid-cols-[1fr_38px_40px] items-center gap-1 px-2.5 py-1.5 ${i % 2 === 0 ? "bg-white/[0.035]" : ""}`}>
            <span className="truncate text-[11.5px] font-black text-white/85">{r.label}</span>
            <span className={`sk-num text-center text-[19px] leading-none tabular-nums ${r.gold && Number(r.season) > 0 ? "text-amber-300" : "text-white"}`}>{r.season}</span>
            <span className="text-center text-[12.5px] font-black tabular-nums text-amber-200">{r.career}</span>
          </div>
        ))}
      </div>
    </ClubCard>
  );
}

/** A glass panel with an amber heading, the League's way (the League's tables sit in the same card). */
function Panel({ title, right, glow, children }: { title: ReactNode; right?: ReactNode; glow: string; children: ReactNode }) {
  return (
    <ClubCard glow={glow} className="mt-2 p-2.5">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <CardTitle tone="text-amber-300">{title}</CardTitle>
        {right}
      </div>
      {children}
    </ClubCard>
  );
}

/** A block that opens on a tap (Records: real-world and Hall of Fame start closed). */
function Fold({ title, right, children, glow, id, startOpen = false }: { title: string; right?: ReactNode; children: ReactNode; glow: string; id: string; startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <ClubCard glow={glow} className="mt-2 p-0">
      <button onClick={() => setOpen(!open)} aria-expanded={open} data-fold={id} className="flex w-full items-center gap-2 px-2.5 py-2.5 text-left">
        <span className="w-3 text-[11px] text-white/70">{open ? "▾" : "▸"}</span>
        <CardTitle className="flex-1">{title}</CardTitle>
        {right}
      </button>
      {open && <div className="px-2.5 pb-2.5">{children}</div>}
    </ClubCard>
  );
}

/** The Stats tab: seasons, cabinet, goals by season, per club, your country (this season's numbers are beside the card). */
function StatsTab({ career, glow }: { career: CareerState; glow: string }) {
  const calYears = useLeoUpdate("bugFixes"); // Leo's 24 Oct update: calendar season years
  const o = useMemo(() => careerOverview(career, { calendarYears: calYears }), [career, calYears]);
  const team = o.honours.filter((h) => h.competition !== "Golden Ball");
  const awards = [...o.honours.filter((h) => h.competition === "Golden Ball"), ...o.individual];
  return (
    <div data-stats-tab className="-mt-2">
      <Panel title="Season by season" glow={glow}>
        <div className="-mt-2"><SeasonList o={o} newestFirst awardsFor={(n) => awardsInSeason(career, n)} /></div>
      </Panel>

      <Panel title="The cabinet" glow={glow} right={<span className="text-[11px] font-black text-amber-200">{o.totals.trophies}</span>}>
        {team.length > 0 ? <CabinetGrid items={team} /> : <EmptyShelf />}
        {awards.length > 0 && (
          <>
            <div className="mb-1.5 mt-3 text-[9.5px] font-black uppercase tracking-[0.18em] text-white/60">Your awards</div>
            <CabinetGrid items={awards} />
          </>
        )}
      </Panel>

      <Panel title={<>Goals &amp; assists by season</>} glow={glow}>
        <div className="px-1 py-1"><ArcChart o={o} /></div>
      </Panel>

      <Panel title="Per club" glow={glow}>
        <div className="space-y-1">
          {o.clubs.map((cl) => (
            <div key={cl.club} className="flex items-center gap-2 rounded-lg px-2 py-1.5" style={{ background: `linear-gradient(90deg, ${rgba(clubTheme(cl.club).glow, 0.2)}, rgba(255,255,255,.03) 60%)`, boxShadow: "inset 0 0 0 1px rgba(255,255,255,.06)" }}>
              <ClubBadge club={cl.club} kit={kitsOf(cl.club).home} size={22} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12.5px] font-black text-white">{short(cl.club)}</div>
                <div className="text-[10px] font-bold text-white/60">{cl.years} · {cl.seasons} season{cl.seasons === 1 ? "" : "s"}</div>
              </div>
              <Nums cells={[["Apps", cl.apps], ["G", cl.goals], ["A", cl.assists]]} />
            </div>
          ))}
        </div>
      </Panel>

      <International career={career} glow={glow} />
      <div className="h-2" />
    </div>
  );
}

function Nums({ cells }: { cells: [string, number][] }) {
  return (
    <div className="flex shrink-0 gap-2 text-center">
      {cells.map(([l, v]) => (
        <div key={l} className="w-8">
          <div className="sk-num text-[16px] leading-none tabular-nums text-white">{v}</div>
          <div className="text-[8.5px] font-black uppercase tracking-wider text-white/55">{l}</div>
        </div>
      ))}
    </div>
  );
}

/** One row for your country (Mikey 22:31): the flag, caps, goals, assists, trophies. The
 *  England tables, rankings and qualifiers live in League → International. */
function International({ career, glow }: { career: CareerState; glow: string }) {
  const nation = nationOf(career);
  const rec = career.international;
  const assists = (rec?.matches ?? []).reduce((s, m) => s + m.assists, 0);
  const trophies = career.trophies.filter((t) => t.club === nation).length;
  return (
    <Panel title="International" glow={glow}>
      <div data-intl-record className="flex items-center gap-2 rounded-lg px-2 py-1.5" style={{ background: "rgba(255,255,255,.04)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.06)" }}>
        <div className="shrink-0 rounded-[3px] ring-1 ring-white/20"><NationFlag nation={nation} width={30} rounded={3} /></div>
        <div className="min-w-0 flex-1 truncate text-[12.5px] font-black text-white">{nation}</div>
        <Nums cells={[["Caps", career.caps ?? 0], ["G", career.internationalGoals ?? 0], ["A", assists], ["🏆", trophies]]} />
      </div>
    </Panel>
  );
}

/** No trophies yet: four empty shelf places, blacked out (house rule). */
function EmptyShelf() {
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {[0, 1, 2, 3].map((k) => (
        <div key={k} className="sk-shelf h-[66px]" style={{ background: "rgba(0,0,0,.5)", boxShadow: "inset 0 -3px 0 rgba(120,72,24,.5), inset 0 0 0 1px rgba(255,255,255,.05)" }} />
      ))}
    </div>
  );
}

function Row({ icon, label, value, sub }: { icon: string; label: string; value: string; sub?: string }) {
  return (
    <div className="flex items-center gap-2 border-t border-white/5 py-1.5 first:border-t-0">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-b from-white/[0.16] to-white/[0.04] text-[15px] ring-1 ring-white/10">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[12px] font-black text-white">{label}</div>
        {sub && <div className="truncate text-[10px] font-bold text-white/50">{sub}</div>}
      </div>
      <div className="shrink-0 text-[15px] font-black tabular-nums text-yellow-200">{value}</div>
    </div>
  );
}

/**
 * YOUR LEGEND LIVES ON (Leo, 6 Oct 2026): your retired careers' bests, the
 * records this career chases. Its own group, above the real Premier League
 * records, so the two never read as one list.
 */
function HallRecordsCard({ career, glow, book }: { career: CareerState; glow: string; book: HallRecord[] }) {
  if (book.length === 0) {
    return (
      <Fold id="hall" glow={glow} title="Hall of Fame records">
        <div className="text-[11px] font-bold text-white/70">Retire a career: its bests become records for every career after it.</div>
      </Fold>
    );
  }
  return (
    <Fold id="hall" glow={glow} title="Hall of Fame records" right={<span className="text-[10px] font-black text-white/60">{book.length}</span>}>
      {hallChases(career, book).map(({ record, you, beaten, now }) => {
        const { def, holder, history } = record;
        const chase = def.scope === "season" ? now : you;
        const pct = Math.min(100, Math.round((chase / Math.max(1, holder.value)) * 100));
        const before = history[history.length - 1];
        return (
          <div key={def.id} data-hall-record={def.id} className="border-t border-white/5 py-1.5 first:border-t-0">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-b from-white/[0.16] to-white/[0.04] text-[15px] ring-1 ring-white/10">{def.icon}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12px] font-black text-white">{def.label}</div>
                <div className="truncate text-[10px] font-bold text-white/55">
                  {beaten
                    ? <span className="text-emerald-300">You · was {surnameOf(holder.name)}, {holder.value}</span>
                    : <>{holder.name}{holder.seasonLabel ? ` · ${holder.seasonLabel}` : ""}{before ? ` · was ${surnameOf(before.name)}, ${before.value}` : ""}</>}
                </div>
              </div>
              <div className={`shrink-0 text-[15px] font-black tabular-nums ${beaten ? "text-emerald-300" : "text-yellow-200"}`}>{beaten ? you : holder.value}{def.unit === "m" ? " m" : ""}</div>
            </div>
            {!beaten && (
              <div className="mt-1 flex items-center gap-2 pl-9">
                <StatBar value={Math.max(3, pct)} colors={["#f59e0b", "#fde047"]} className="h-1.5 flex-1" sheen={false} />
                <span className="shrink-0 text-[10px] font-black tabular-nums text-white/70">{def.scope === "season" ? "this season " : "you "}{amount(def, chase)}</span>
              </div>
            )}
          </div>
        );
      })}
    </Fold>
  );
}

/** The records of the league you play in (V25, 30 Dec 2026). The Premier League has its own list below. */
function LeagueRecordsCard({ career, glow }: { career: CareerState; glow: string }) {
  const [list, setList] = useState<LeagueRecord[]>([]);
  useEffect(() => {
    let live = true;
    loadLeagueRecords(career).then((l) => { if (live) setList(l); }).catch(() => {});
    return () => { live = false; };
  }, [career]);
  if (divisionOf(career) === "premier") return null;
  return (
    <Fold id="league" glow={glow} title={`${leagueNameFor(divisionOf(career))} records`} startOpen>
      {list.map(({ id, label, holder, now, best }) => {
        const yours = !!holder && best >= holder.n;
        return (
          <div key={id} data-league-record={id} className="border-t border-white/5 py-1.5 first:border-t-0">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-b from-white/[0.16] to-white/[0.04] text-[15px] ring-1 ring-white/10">{id === "goals" ? "⚽" : "🎯"}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-black text-white">{label}</div>
                <div className={`truncate text-[11px] font-bold ${yours ? "text-emerald-300" : "text-white/65"}`}>
                  {!holder ? "Not set yet. This season sets it." : yours ? "Yours" : `${holder.name}, ${short(holder.club)}, ${holder.season}`}
                </div>
              </div>
              <div className={`shrink-0 text-[17px] font-black tabular-nums ${yours ? "text-emerald-300" : "text-yellow-200"}`}>{!holder ? "—" : yours ? best : holder.n}</div>
            </div>
            {holder && !yours && (
              <div className="mt-1 flex items-center gap-2 pl-9">
                <StatBar value={Math.max(3, Math.min(100, Math.round((now / holder.n) * 100)))} colors={["#f59e0b", "#fde047"]} className="h-1.5 flex-1" sheen={false} />
                <span className="shrink-0 text-[11px] font-black tabular-nums text-white/75">this season {now}</span>
              </div>
            )}
          </div>
        );
      })}
    </Fold>
  );
}

function Records({ career, glow, hallRecords }: { career: CareerState; glow: string; hallRecords?: HallRecord[] }) {
  const b = career.careerBests ?? {};
  const s = (n: number) => `Season ${seasonLabel(career, n)}`;
  const fresh = !career.careerBests;
  const beaten = RECORDS.filter((r) => r.progress(career) >= r.value).length;
  return (
    <>
      <LeagueRecordsCard career={career} glow={glow} />
      {/* Open to start, folds away on a tap (Mikey, 23 Oct 2026). */}
      <Fold id="bests" glow={glow} title="Your bests" startOpen>
        {fresh && <div className="mb-1.5 text-[10px] font-bold text-white/55">Furthest goal/assist and match bests start counting from now on this save.</div>}
        <Row icon="🚀" label="Furthest goal" value={b.furthestGoal ? `${b.furthestGoal.metres} m` : "—"} sub={b.furthestGoal ? `v ${short(b.furthestGoal.opponent)} · ${s(b.furthestGoal.season)}` : undefined} />
        <Row icon="🎯" label="Furthest assist (your pass)" value={b.furthestAssist ? `${b.furthestAssist.metres} m` : "—"} sub={b.furthestAssist ? `v ${short(b.furthestAssist.opponent)} · ${s(b.furthestAssist.season)}` : undefined} />
        <Row icon="⚽" label="Most goals in a game" value={b.mostGoalsMatch ? String(b.mostGoalsMatch.goals) : "—"} sub={b.mostGoalsMatch ? `v ${short(b.mostGoalsMatch.opponent)} · ${s(b.mostGoalsMatch.season)}` : undefined} />
        <Row icon="📈" label="Most goals in a season" value={b.mostGoalsSeason ? String(b.mostGoalsSeason.goals) : "—"} sub={b.mostGoalsSeason ? s(b.mostGoalsSeason.season) : undefined} />
        <Row icon="🅰️" label="Most assists in a season" value={b.mostAssistsSeason ? String(b.mostAssistsSeason.assists) : "—"} sub={b.mostAssistsSeason ? s(b.mostAssistsSeason.season) : undefined} />
        <Row icon="🎁" label="Most assists in a game" value={b.mostAssistsMatch ? String(b.mostAssistsMatch.assists) : "—"} sub={b.mostAssistsMatch ? `v ${short(b.mostAssistsMatch.opponent)} · ${s(b.mostAssistsMatch.season)}` : undefined} />
        <Row icon="⏱️" label="Fastest goal" value={b.fastestGoal ? `${b.fastestGoal.minute}'` : "—"} sub={b.fastestGoal ? `v ${short(b.fastestGoal.opponent)} · ${s(b.fastestGoal.season)}` : undefined} />
        <Row icon="💥" label="Biggest win" value={b.biggestWin ? `${b.biggestWin.us}–${b.biggestWin.them}` : "—"} sub={b.biggestWin ? `v ${short(b.biggestWin.opponent)} · ${s(b.biggestWin.season)}` : undefined} />
        <Row icon="🔥" label="Longest scoring run" value={career.feats?.bestScoringRun ? `${career.feats.bestScoringRun} game${career.feats.bestScoringRun === 1 ? "" : "s"}` : "—"} sub={career.feats?.bestScoringRunSeason ? s(career.feats.bestScoringRunSeason) : undefined} />
        <Row icon="🧢" label="Caps" value={String(career.caps ?? 0)} sub={(career.internationalGoals ?? 0) > 0 ? `${career.internationalGoals} international goals` : undefined} />
      </Fold>
      <Fold id="real" glow={glow} title="Real-world records" right={<span className="text-[10px] font-black text-white/60">{beaten} / {RECORDS.length}</span>}>
        {RECORDS.map((r) => {
          const p = r.progress(career);
          const pct = Math.min(100, Math.round((p / r.value) * 100));
          return (
            <div key={r.id} className="border-t border-white/5 py-1.5 first:border-t-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-[11px] font-black text-white">{r.label.replace("Premier League", "PL")}</span>
                <span className="shrink-0 text-[11px] font-black tabular-nums text-white/80">{p} / {r.value}</span>
              </div>
              <StatBar value={Math.max(3, pct)} colors={p >= r.value ? ["#34d399", "#a3e635"] : ["#f59e0b", "#fde047"]} className="mt-1 h-2" sheen={false} />
            </div>
          );
        })}
      </Fold>
      {hallRecords && <HallRecordsCard career={career} glow={glow} book={hallRecords} />}
    </>
  );
}
