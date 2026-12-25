"use client";
/**
 * TODAY'S GOAL (24 Dec 2026). Asked for on the full playtest page: "on the home
 * screen not in the actual game - like a video showing what goal they need to
 * score in game and then when they get it they get the reward for that day".
 *
 * 1. WATCH: a short 3D film of a famous real goal (the goal film-maker,
 *    GoalRecreate3Dv2), full screen, the words laid over it.
 * 2. SCORE IT: the same chance in the real match (EnginePlay, the one engine;
 *    the same mount as the Real Goals page). Any goal counts. Miss, and the
 *    chance comes again, as often as you like.
 * 3. One energy can, once a day.
 *
 * A phone with no 3D, or a film that fails, goes straight to the chance.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { ChanceResolved } from "./CanvasMatch";
import type { Scenario } from "@/lib/star/canvasEngine";
import { DEFAULT_PLAY_SETTINGS, type PlaySettings } from "@/lib/star/playArea";
import { fetchRealFile, type WyscoutShotFile } from "@/lib/star/realMoments";
import { joinGoals, scenarioForGoal, viewForGoal, minuteOf, scorerShort, concededBy, type RealGoal, type RgFile } from "@/lib/star/realGoals";
import { currentStreak, loadDaily, recordDaily, saveDaily } from "@/lib/star/realGoalDaily";
import { claimDailyGoal, dailyGoalDone, filmOfGoal, todaysGoal, DAILY_GOAL_CANS } from "@/lib/star/dailyGoal";
import { utcDate } from "@/lib/star/realGoalDaily";
import type { CareerState } from "@/lib/star/types";
import { webglAvailable } from "@/lib/star/three3d/webglProbe";
import { KIB_CANS } from "@/lib/star/shopData";
import KibCanIcon from "./KibCanIcon";
import ModeFrame from "./life/ModeFrame";
import { GoalPicture, dailyCard } from "./DailyGoalTile";

const EnginePlay = dynamic(() => import("./EnginePlay"), { ssr: false });
const Match3DLayer = dynamic(() => import("./Match3DLayer"), { ssr: false });
const Film = dynamic(() => import("./GoalRecreate3Dv2"), { ssr: false });

/** You are the scorer: an elite striker, clear weather, nobody closing you down (as the Real Goals page). */
const SETTINGS: PlaySettings = {
  ...DEFAULT_PLAY_SETTINGS, power: 85, technique: 95, curve: true, weather: "clear", realKeeper: false, keeperStrength: 80, pressure: "off",
};
/** The match underneath ends after 6 chances: start it again before that. */
const TRIES_PER_MATCH = 5;

async function loadGoal(id: string): Promise<RealGoal | null> {
  const file = dailyCard(id)?.file;
  if (!file) return null;
  const goals = file === "wc"
    ? await Promise.all([fetchRealFile<WyscoutShotFile>("shots"), fetchRealFile<RgFile>("goals")]).then(([sh, g]) => joinGoals(sh.shots, g.goals))
    : await fetchRealFile<RgFile & WyscoutShotFile>(file).then((r) => joinGoals(r.shots, r.goals));
  return goals.find((g) => g.id === id) ?? null;
}

/** The game's door in: the save's own day and a way to pay the can, so the game's first download
 *  needs none of the daily-goal code (size guard). */
export default function DailyGoal({ dailyGoalDay, onClaim, onClose }: {
  /** The last day whose can was paid (career.dailyGoalDay). */
  dailyGoalDay?: string;
  /** Pay today's can: the page runs this on the career. */
  onClaim: (claim: (c: CareerState) => CareerState) => void;
  onClose: () => void;
}) {
  const [done] = useState(() => dailyGoalDone({ dailyGoalDay }, utcDate(Date.now())));
  const onScored = useCallback((day: string) => onClaim((c) => claimDailyGoal(c, day)), [onClaim]);
  return <DailyGoalView done={done} onScored={onScored} onClose={onClose} />;
}

function DailyGoalView({ done, onScored, onClose }: {
  /** Today's can is already yours: you may still play it. */
  done: boolean;
  /** Scored it, on this day (the page gives the can). */
  onScored: (day: string) => void;
  onClose: () => void;
}) {
  // The day is fixed when it opens, so midnight never swaps the goal under you.
  const [today] = useState(() => todaysGoal(Date.now()));
  const card = today ? dailyCard(today.id) : null;
  const [goal, setGoal] = useState<RealGoal | null>(null);
  const [failed, setFailed] = useState(false);
  const [step, setStep] = useState<"watch" | "play">("watch");
  const [filmOn, setFilmOn] = useState(false);
  const [filmOver, setFilmOver] = useState(false);
  const [filmRun, setFilmRun] = useState(0);
  useEffect(() => {
    if (!today) { setFailed(true); return; }
    let live = true;
    loadGoal(today.id).then((g) => { if (!live) return; if (g) setGoal(g); else setFailed(true); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [today]);
  useEffect(() => { if (!webglAvailable()) setStep("play"); }, []);
  const film = useMemo(() => (goal ? filmOfGoal(goal) : null), [goal]);
  const onEnd = useCallback((ok: boolean) => { if (ok) setFilmOver(true); else setStep("play"); }, []);
  const onReady = useCallback(() => setFilmOn(true), []);

  if (failed || !card) return (
    <ModeFrame activity="daily-goal" place="dark" title="Today's goal" sub="Not available" canStop onStop={onClose}>
      <p className="grid h-full place-items-center px-8 text-center text-[15px] font-bold text-white/80">Today&apos;s goal did not load. Check your connection and try again.</p>
    </ModeFrame>
  );

  if (step === "play" && goal) return <Play goal={goal} done={done} day={today!.day} onScored={onScored} onClose={onClose} onWatch={webglAvailable() ? () => { setFilmOn(false); setFilmOver(false); setFilmRun((n) => n + 1); setStep("watch"); } : undefined} />;

  const [hs, as] = card.score;
  const homeScored = card.team === card.home;
  return (
    <div data-daily-goal="watch" className="fixed inset-0 z-[70] overflow-hidden bg-black text-white">
      {film && <Film key={filmRun} goalIndex={0} take="main" match={film} live onReady={onReady} onEnd={onEnd} />}
      {!filmOn && (
        <div className="absolute inset-0 grid place-items-center" style={{ background: "linear-gradient(180deg,#0b1a12,#123524 60%,#0a1710)" }}>
          <GoalPicture end={card.end} colour={card.kit[0]} className="w-[78%]" />
        </div>
      )}
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 px-4 pb-10" style={{ paddingTop: "max(14px, env(safe-area-inset-top))", background: "linear-gradient(180deg,rgba(0,0,0,.8),rgba(0,0,0,0))" }}>
        <div className="min-w-0">
          <div className="sk-display text-[26px] uppercase leading-none">Today&apos;s goal</div>
          <div className="mt-1.5 text-[13px] font-bold text-white/85">Watch it, then score it yourself</div>
        </div>
        <button type="button" data-daily-close aria-label="Close" onClick={onClose} className="kib-press grid h-10 w-10 shrink-0 place-items-center text-[20px] font-black" style={{ background: "rgba(0,0,0,.5)", borderRadius: 6 }}>✕</button>
      </div>
      <div className="absolute inset-x-0 bottom-0 px-4 pt-16" style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))", background: "linear-gradient(0deg,rgba(0,0,0,.9),rgba(0,0,0,.6) 65%,rgba(0,0,0,0))" }}>
        <div className="sk-display text-[34px] uppercase leading-none">{card.player}</div>
        <div className="mt-1.5 text-[14px] font-bold text-white/90">
          {card.home} {hs + (homeScored ? 1 : 0)}-{as + (homeScored ? 0 : 1)} {card.away} · {card.minute}&apos;
        </div>
        <div className="mt-3 flex gap-2">
          <button type="button" data-daily-play disabled={!goal} onClick={() => setStep("play")} className="dd-main kib-press flex-1 disabled:opacity-60">
            Your turn{!done && <><KibCanIcon can={KIB_CANS[0]} className="h-8 w-5" /><span>+{DAILY_GOAL_CANS}</span></>}
          </button>
          {filmOver && <button type="button" data-daily-again onClick={() => { setFilmOver(false); setFilmOn(false); setFilmRun((n) => n + 1); }} className="dd-ghost kib-press px-4">Watch again</button>}
        </div>
      </div>
    </div>
  );
}

function Play({ goal, done, day, onScored, onClose, onWatch }: { goal: RealGoal; done: boolean; day: string; onScored: (day: string) => void; onClose: () => void; onWatch?: () => void }) {
  const [seg, setSeg] = useState(0);
  const [tries, setTries] = useState(0);
  const [won, setWon] = useState(false);
  const [streak, setStreak] = useState(0);
  const [first] = useState(!done); // whether this visit pays
  const inMatch = useRef(0);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  const view = useMemo(() => viewForGoal(goal, true), [goal]);
  const openOn = useMemo(() => (): Scenario => scenarioForGoal(goal), [goal]);
  const onResolved = useCallback((r: ChanceResolved) => {
    const scored = (r.outcome === "goal" || r.outcome === "rebound") && r.youShot;
    setTries((n) => n + 1);
    if (scored) {
      const st = recordDaily(loadDaily(), day, 1, 0);
      saveDaily(st);
      setStreak(currentStreak(st, day));
      onScored(day);
      // The ball hits the net and the crowd goes up before the card covers it.
      timer.current = window.setTimeout(() => setWon(true), 1700);
      return;
    }
    if (++inMatch.current >= TRIES_PER_MATCH) {
      inMatch.current = 0;
      timer.current = window.setTimeout(() => setSeg((n) => n + 1), 1800);
    }
  }, [day, onScored]);
  return (
    <ModeFrame activity="daily-goal" place="ground" title="Today's goal" sub={`${scorerShort(goal)} v ${concededBy(goal)} · ${minuteOf(goal)}'`}
      canStop onStop={onClose} engine
      result={won ? (
        <div data-daily-won className="mx-3 mb-3 px-4 pb-4 pt-5 text-center" style={{ borderRadius: 10, background: "linear-gradient(180deg,#14532d,#07180e)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.2), 0 14px 34px rgba(0,0,0,.6)" }}>
          <div className="sk-display text-[38px] uppercase leading-none">You scored it</div>
          <div className="mt-2 text-[14px] font-bold text-white/90">{tries <= 1 ? "First try" : `In ${tries} tries`}{streak > 1 ? ` · ${streak} days in a row` : ""}</div>
          {first ? (
            <div className="mt-3 flex items-center justify-center gap-3">
              <KibCanIcon can={KIB_CANS[0]} className="h-16 w-10" />
              <div className="text-left"><div className="text-[18px] font-black leading-tight">+{DAILY_GOAL_CANS} energy can</div><div className="text-[13px] font-bold text-white/80">New goal tomorrow</div></div>
            </div>
          ) : <div className="mt-2 text-[13px] font-bold text-white/80">Today&apos;s can is already yours. New goal tomorrow.</div>}
          <button type="button" data-daily-done onClick={onClose} className="dd-main kib-press mt-4 w-full">Done</button>
        </div>
      ) : undefined}
    >
      <Match3DLayer key={`${goal.id}-${seg}`}>
        <EnginePlay bare inGame seed={7} settings={SETTINGS} openOn={openOn} scene={{ ownFrame: true }} realGoal={view} onChanceResolved={onResolved} />
      </Match3DLayer>
      {/* Beside Stop, clear of the pitch: nothing lies over the goal or the ball. */}
      {onWatch && !won && <button type="button" data-daily-rewatch onClick={onWatch} className="dd-ghost kib-press px-3 text-[12px]" style={{ position: "absolute", zIndex: 45, left: 88, top: "max(10px, env(safe-area-inset-top))", height: 34, borderRadius: 999, background: "rgba(0,0,0,.45)" }}>Watch again</button>}
    </ModeFrame>
  );
}
