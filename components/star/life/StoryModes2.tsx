"use client";
/**
 * SIX MORE GAMES THE STORIES WERE WAITING FOR (story world plan 5a, D5-D10), opened by the activity
 * host (ActivityHost.tsx → StoryModes.tsx) when a talk's reply plays one. Each hands back the same
 * result as every other mode: {score, tens, won, abandoned}. Every one fills the phone (ModeFrame.tsx).
 *
 * With a ball, on the REAL match engine (EngineFeature: the match's own pictures, kick, flight and
 * keeper; no loop or physics here; one-engine skill, RUL-ENG-002). What is around the kicks (the score,
 * his goes, the rest of the game) is lib/star/life/storyGames.ts:
 *  - duel-1v1           "First to three" (legends-boots), on the training pitch.
 *  - head-tennis        "Over the physio bed" (head-tennis), in the dressing room.
 *  - testimonial-match  "The charity match" (the-charity-match), at the ground.
 *  - five-a-side        "Wednesday fives" (wednesday-fives), the five-a-side profile, in the cage.
 * Without a ball, plain page elements moved each frame (no canvas):
 *  - karting            "Ten laps" (the-karting): lib/star/life/kart.ts.
 *  - drive              "The drive in" (the-lift): lib/star/life/drive.ts.
 */
import { useCallback, useMemo, useRef, useState, useEffect } from "react";
import type { CareerState } from "@/lib/star/types";
import { buildScenario, initDefenders, type Scenario } from "@/lib/star/canvasEngine";
import type { ActivityResult, BeatLive } from "@/lib/star/life/arcs";
import type { LifeActivity } from "@/lib/star/life/types";
import { personInfo } from "@/lib/star/life/people";
import { mulberry32 } from "@/lib/star/season";
import { CX } from "@/lib/star/pitch";
import {
  BED, CHARITY_KINDS, CHARITY_MINUTES, DUEL_TO, FIVES, HEAD_TENNIS_TO, HEADER_WORDS,
  callHeader, charityRest, charitySides, duelHisGo, duelPicture, duelYourGo, fivesKicked, fivesOurs, fivesPicture, fivesTheirs,
  headTennisOver, headTennisPicture, hisReturn,
} from "@/lib/star/life/storyGames";
import { buildTrack, kartGap, kartResult, kartStart, kartStep, KART, trackAt, wantsThrottle, type KartSetup, type KartState } from "@/lib/star/life/kart";
import { DRIVE, driveResult, driveStart, driveStep, lightAt, passengerLines, type DriveState } from "@/lib/star/life/drive";
import { EngineFeature } from "../EnginePlay";
import type { ChanceResolved, CanvasMarker } from "../CanvasMatch";
import { buildStrike } from "../TrainingMinigame";
import ModeFrame, { FootHint, ResultCard, ScoreBoard, seedOf, useFrames, useHold } from "./ModeFrame";
import type { ModeProps } from "./StoryModes";

export const STORY_MODES_2 = ["duel-1v1", "head-tennis", "testimonial-match", "karting", "drive", "five-a-side"] as const;
export const isStoryMode2 = (m: string): boolean => (STORY_MODES_2 as readonly string[]).includes(m);

export default function StoryMode2(p: ModeProps) {
  switch (p.activity.mode) {
    case "duel-1v1": return <DuelMode {...p} />;
    case "head-tennis": return <HeadTennisMode {...p} />;
    case "testimonial-match": return <CharityMode {...p} />;
    case "five-a-side": return <FivesMode {...p} />;
    case "karting": return <KartMode {...p} />;
    case "drive": return <DriveMode {...p} />;
    default: return null;
  }
}

// ── shared: your kit and look on the engine, a flash that clears itself ─────

function useKit(career: CareerState, opponent = "Visitors") {
  const careerSeen = useMemo(() => ({ ...career, careerStats: { ...career.careerStats, appearances: Math.max(1, career.careerStats?.appearances ?? 0) } }), [career]);
  const fixture = useMemo(() => ({ week: career.week, opponent: (career.league?.find((t) => t.name !== career.player.club)?.name) ?? opponent, home: true, played: false }), [career.week, career.league, career.player.club, opponent]);
  return { careerSeen, fixture };
}

function useFlash() {
  const [flash, set] = useState<{ text: string; good?: boolean } | null>(null);
  const timer = useRef(0);
  const show = useCallback((text: string, good?: boolean, ms = 1300) => {
    window.clearTimeout(timer.current);
    set({ text, good });
    timer.current = window.setTimeout(() => set(null), ms);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return { flash, show };
}

/** Someone in the story by a dial's slot (his name and a rating to roll with). */
function who(career: CareerState, live: BeatLive, slot: string | undefined, fallback: string, rating = 68) {
  const p = slot ? personInfo(career, live.cast[slot] ?? "") : null;
  return { name: p?.short ?? fallback, rating: p?.player?.overall ?? rating };
}

/** A goal the match counts for your side: yours, or a team-mate's off your pass. */
const sideScored = (i: ChanceResolved) => i.outcome === "goal" || i.outcome === "rebound";

/** A row of number chips for the HUD (the lap, the speed, the time left). */
function Chips({ items }: { items: [string, string][] }) {
  return (
    <div data-chips style={{ display: "flex", justifyContent: "center", gap: 6 }}>
      {items.map(([big, small]) => (
        <div key={small} style={{ padding: "4px 10px", borderRadius: 10, background: "rgba(0,0,0,.6)", textAlign: "center", minWidth: 70 }}>
          <div className="dd-anton" style={{ fontSize: 20, lineHeight: 1 }}>{big}</div>
          <div className="dd-kick" style={{ fontSize: 8, color: "rgba(255,255,255,.7)" }}>{small}</div>
        </div>
      ))}
    </div>
  );
}

// ── D5: the 1v1 duel (legends-boots) ────────────────────────────────────────

function DuelMode({ career, live, activity, onDone, allowDice, onDice, fill }: ModeProps) {
  const to = activity.dials.goals ?? DUEL_TO;
  const him = who(career, live, activity.dials.opponent?.slot, "Him", 72);
  const seed0 = seedOf(career, live);
  const { careerSeen, fixture } = useKit(career);
  const [goes, setGoes] = useState<{ you: boolean; scored: boolean; how: string }[]>([]);
  const [hisGo, setHisGo] = useState<string | null>(null);
  const { flash, show } = useFlash();
  const you = goes.filter((g) => g.you && g.scored).length;
  const his = goes.filter((g) => !g.you && g.scored).length;
  const over = you >= to || his >= to;
  const yours = goes.filter((g) => g.you).length;

  // his go: rolled against your legs, shown as words over the pitch
  const busy = useRef(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  useEffect(() => {
    if (over || duelYourGo(goes.length) || busy.current) return;
    busy.current = true;
    const r = duelHisGo(mulberry32(seed0 * 3 + goes.length), him.rating, career.skills.pace, career.skills.power);
    setHisGo(`${him.name.toUpperCase()}'S GO`);
    timers.current.push(window.setTimeout(() => setHisGo(r.how + (r.scored ? "." : "!")), 900));
    timers.current.push(window.setTimeout(() => { setGoes((g) => [...g, { you: false, scored: r.scored, how: r.how }]); setHisGo(null); busy.current = false; }, 2600));
  }, [goes.length, over, seed0, him.rating, him.name, career.skills.pace, career.skills.power]);

  const openOn = useCallback((): Scenario => {
    const rng = mulberry32(seed0 * 7 + yours * 13);
    const sc = buildScenario("one_on_one", rng, 55, 60, 55);
    initDefenders(sc, rng);
    return duelPicture(sc);
  }, [seed0, yours]);

  const onChanceResolved = useCallback((info: ChanceResolved) => {
    if (over || !duelYourGo(goes.length)) return;
    const scored = sideScored(info) && !info.teammateShot;
    show(scored ? "GOAL" : info.outcome === "saved" || info.outcome === "caught" || info.outcome === "tipped" ? "SAVED" : info.outcome === "tackled" ? "HE'S HAD IT OFF YOU" : "MISSED", scored);
    window.setTimeout(() => setGoes((g) => [...g, { you: true, scored, how: scored ? "You scored" : "You missed" }]), 1200);
  }, [over, goes.length, show]);

  const finish = (abandoned: boolean) => onDone({ score: you, tens: you * 10, won: !abandoned && you >= to, abandoned, oppScore: his });
  const yourTurn = !over && duelYourGo(goes.length) && !hisGo;

  return (
    <ModeFrame activity="duel-1v1" place="training-ground" engine title={fill(activity.name)} sub={`You v ${him.name} · first to ${to}`}
      canStop={activity.canAbandon && !over} onStop={() => finish(true)} allowDice={allowDice} onDice={onDice}
      line={activity.intro ? fill(activity.intro) : undefined} energy={activity.cost?.energy}
      board={<ScoreBoard left="You" right={him.name} a={you} b={his} note={over ? "" : yourTurn ? "your go" : "his go"} />}
      flash={hisGo ? { text: hisGo } : flash}
      result={over ? <ResultCard good={you >= to} big={you >= to ? "You won" : `${him.name} won`} lines={[`${you}–${his}.`, goes.filter((g) => !g.you).map((g) => (g.scored ? "●" : "○")).join(" ") ? `His goes: ${goes.filter((g) => !g.you).map((g) => (g.scored ? "●" : "○")).join(" ")}` : ""].filter(Boolean)} onContinue={() => finish(false)} /> : null}>
      {!over && (
        <div style={{ position: "relative" }}>
          <EngineFeature key={yours} openOn={openOn} onChanceResolved={onChanceResolved}
            skills={{ power: career.skills.power, technique: career.skills.technique }} keeperStrength={55}
            seed={seed0 * 7 + yours * 13} scene={{ teammates: false, box: true }} career={yours > 0 ? careerSeen : career} fixture={fixture} />
          {/* his go: the pitch waits under a veil (no kick of yours counts) */}
          {!yourTurn && <div data-his-go style={{ position: "absolute", inset: 0, zIndex: 20, background: "rgba(3,7,12,.45)" }} />}
        </div>
      )}
    </ModeFrame>
  );
}

// ── D6: head tennis (head-tennis) ───────────────────────────────────────────

function HeadTennisMode({ career, live, activity, onDone, allowDice, onDice, fill }: ModeProps) {
  const mate = who(career, live, activity.caller?.slot, "Him", 66);
  const seed0 = seedOf(career, live);
  const { careerSeen, fixture } = useKit(career);
  const [pts, setPts] = useState({ you: 0, him: 0, headers: 0, rally: 0 });
  const { flash, show } = useFlash();
  const overBed = useRef<number | null>(null);
  const prevY = useRef<number | null>(null);
  const over = headTennisOver(pts.you, pts.him);

  const openOn = useCallback((): Scenario => {
    // training's own header (the match's header picture: the ball in the air off a feed), no marker
    const s = buildStrike("aerial", 40, pts.headers * 2, mulberry32(seed0 * 11 + pts.headers * 17));
    s.scenario.viewport = { ...s.viewport };
    overBed.current = null; prevY.current = null;
    return headTennisPicture(s.scenario);
  }, [seed0, pts.headers]);

  const onBallStep = useCallback((b: { x: number; y: number; z: number }) => {
    const py = prevY.current;
    if (py !== null && py > BED.y && b.y <= BED.y && overBed.current === null) overBed.current = b.z;
    prevY.current = b.y;
  }, []);

  const onChanceResolved = useCallback((info: ChanceResolved) => {
    if (over) return;
    const call = callHeader(overBed.current, info.ball);
    const n = pts.headers + 1;
    if (call !== "in") { show(HEADER_WORDS[call], false); window.setTimeout(() => setPts((p) => ({ ...p, him: p.him + 1, headers: n, rally: 0 })), 1100); return; }
    const back = hisReturn(mulberry32(seed0 * 5 + n), mate.rating, info.ball?.x ?? null);
    show(back ? `OVER · ${mate.name.toUpperCase()} HEADS IT BACK` : "OVER · POINT", !back);
    window.setTimeout(() => setPts((p) => back ? { ...p, headers: n, rally: p.rally + 1 } : { ...p, you: p.you + 1, headers: n, rally: 0 }), 1100);
  }, [over, pts.headers, seed0, mate.rating, mate.name, show]);

  // the bed across the pitch, and him on the far side of it (decoration only: CanvasMarker)
  const markers = useMemo<CanvasMarker[]>(() => [
    { x: CX, y: BED.y, shape: "skip", r: BED.halfLen * 1.9, l: BED.halfW, z: BED.h, color: "#1e3a8a" },
    { x: CX + 1.6, y: BED.y - 1.8, shape: "man", color: "#334155", trim: "#e2e8f0", label: mate.name },
  ], [mate.name]);

  const finish = (abandoned: boolean) => onDone({ score: pts.you, tens: pts.you * 10, won: !abandoned && pts.you >= HEAD_TENNIS_TO, abandoned, oppScore: pts.him });

  return (
    <ModeFrame activity="head-tennis" place="dressing-room" engine title={fill(activity.name)} sub={`You v ${mate.name} · first to ${HEAD_TENNIS_TO}`}
      canStop={activity.canAbandon && !over} onStop={() => finish(true)} allowDice={allowDice} onDice={onDice}
      line={activity.intro ? fill(activity.intro) : undefined} energy={activity.cost?.energy}
      board={<ScoreBoard left="You" right={mate.name} a={pts.you} b={pts.him} note={pts.rally ? `rally ${pts.rally + 1}` : ""} />}
      flash={flash}
      foot={<FootHint text="Head it over the bed and keep it in. Drag back from the ball and let go." />}
      result={over ? <ResultCard good={pts.you >= HEAD_TENNIS_TO} big={pts.you >= HEAD_TENNIS_TO ? "Your game" : `${mate.name}'s game`} lines={[`${pts.you}–${pts.him}.`, `${pts.headers} headers.`]} onContinue={() => finish(false)} /> : null}>
      {!over && (
        <div style={{ marginBottom: 46 }}>
          <EngineFeature key={pts.headers} openOn={openOn} onChanceResolved={onChanceResolved} onBallStep={onBallStep} markers={markers}
            skills={{ power: career.skills.power, technique: career.skills.technique }} keeperStrength={20}
            seed={seed0 * 11 + pts.headers * 17} scene={{ keeper: false, goal: false, box: false, banners: false, ownFrame: true }}
            career={pts.headers > 0 ? careerSeen : career} fixture={fixture} />
        </div>
      )}
    </ModeFrame>
  );
}

// ── D7: the charity match (the-charity-match) ──────────────────────────────

function CharityMode({ career, live, activity, onDone, allowDice, onDice, fill }: ModeProps) {
  const seed0 = seedOf(career, live);
  const minutes = activity.dials.minutes ?? 40;
  const [ours, theirs] = charitySides(activity.dials.teams);
  const { careerSeen, fixture } = useKit(career, theirs);
  const rest = useMemo(() => charityRest(seed0, minutes), [seed0, minutes]);
  const [mine, setMine] = useState<boolean[]>([]);
  const { flash, show } = useFlash();
  const n = mine.length;
  const over = n >= CHARITY_KINDS.length;
  const now = over ? minutes : CHARITY_MINUTES[n];
  const us = mine.filter(Boolean).length + rest.ours.filter((m) => m <= now).length;
  const them = rest.theirs.filter((m) => m <= now).length;

  const openOn = useCallback((): Scenario => {
    const rng = mulberry32(seed0 * 7 + n * 13);
    const sc = buildScenario(CHARITY_KINDS[n % CHARITY_KINDS.length], rng, 52, 60, 55);
    initDefenders(sc, rng);
    return sc;
  }, [seed0, n]);

  const onChanceResolved = useCallback((info: ChanceResolved) => {
    if (over) return;
    const scored = sideScored(info);
    show(scored ? (info.teammateShot ? "GOAL · YOUR PASS" : "GOAL") : info.outcome === "saved" || info.outcome === "caught" || info.outcome === "tipped" ? "SAVED" : "NOT THIS TIME", scored);
    window.setTimeout(() => setMine((m) => [...m, scored]), 1300);
  }, [over, show]);

  const won = us > them;
  const finish = (abandoned: boolean) => onDone({ score: us, tens: us * 10, won: !abandoned && won, abandoned, oppScore: them });

  return (
    <ModeFrame activity="testimonial-match" place="ground" engine title={fill(activity.name)} sub={`${minutes} minutes · your chances`}
      canStop={activity.canAbandon && !over} onStop={() => finish(true)} allowDice={allowDice} onDice={onDice}
      line={activity.intro ? fill(activity.intro) : undefined} energy={activity.cost?.energy}
      board={<ScoreBoard left={`${ours} (C)`} right={theirs} a={us} b={them} note={over ? "FT" : `${now}'`} />}
      flash={flash}
      result={over ? <ResultCard good={won} big={won ? "Won it" : us === them ? "A draw" : "Beaten"} lines={[`${ours} ${us}–${them} ${theirs}.`, `Your chances: ${mine.map((g) => (g ? "●" : "○")).join(" ")}`]} onContinue={() => finish(false)} /> : null}>
      {!over && (
        <EngineFeature key={n} openOn={openOn} onChanceResolved={onChanceResolved}
          skills={{ power: career.skills.power, technique: career.skills.technique }} keeperStrength={52}
          seed={seed0 * 7 + n * 13} career={n > 0 ? careerSeen : career} fixture={fixture} />
      )}
    </ModeFrame>
  );
}

// ── D10: five-a-side (wednesday-fives), the five-a-side profile ────────────

function FivesMode({ career, live, activity, onDone, allowDice, onDice, fill }: ModeProps) {
  const seed0 = seedOf(career, live);
  const ourName = activity.dials.team ? fill(activity.dials.team).replace(/^your /i, "").replace(/\b\w/g, (c) => c.toUpperCase()) : "You";
  const theirName = (activity.dials.against ?? "the others").replace(/^the /i, "").replace(/\b\w/g, (c) => c.toUpperCase());
  const { careerSeen, fixture } = useKit(career, theirName);
  const per = FIVES.chancesPerHalf, total = per * FIVES.halves;
  const [mine, setMine] = useState<boolean[]>([]);
  const { flash, show } = useFlash();
  const n = mine.length;
  const over = n >= total;
  const half = Math.min(FIVES.halves - 1, Math.floor(n / per));
  // the rest of each half, rolled, counted in once that half is played
  const halvesDone = over ? FIVES.halves : half;
  let us = mine.filter(Boolean).length, them = 0;
  for (let h = 0; h < halvesDone; h++) { us += fivesOurs(seed0, h); them += fivesTheirs(seed0, h); }
  const kicks = Array.from({ length: n }, (_, i) => fivesKicked(seed0, i)).filter(Boolean).length;

  const openOn = useCallback((): Scenario => {
    const rng = mulberry32(seed0 * 7 + n * 13);
    const sc = buildScenario(FIVES.kinds[n % FIVES.kinds.length], rng, 48, 60, 55);
    initDefenders(sc, rng);
    return fivesPicture(sc);
  }, [seed0, n]);

  const onChanceResolved = useCallback((info: ChanceResolved) => {
    if (over) return;
    const scored = sideScored(info);
    const kicked = fivesKicked(seed0, n);
    show(scored ? "GOAL" : kicked ? "KICKED · NO FOUL" : info.outcome === "saved" || info.outcome === "caught" || info.outcome === "tipped" ? "SAVED" : "OFF TARGET", scored);
    window.setTimeout(() => setMine((m) => [...m, scored]), 1300);
  }, [over, show, seed0, n]);

  const won = us > them;
  const finish = (abandoned: boolean) => onDone({ score: us, tens: us * 10, won: !abandoned && won, abandoned, oppScore: them });

  return (
    <ModeFrame activity="five-a-side" place="cage" engine title={fill(activity.name)} sub={`5 a side · two halves`}
      canStop={activity.canAbandon && !over} onStop={() => finish(true)} allowDice={allowDice} onDice={onDice}
      line={activity.intro ? fill(activity.intro) : undefined} energy={activity.cost?.energy}
      board={<ScoreBoard left={ourName} right={theirName} a={us} b={them} note={over ? "FT" : `${half === 0 ? "1st" : "2nd"} half · ${(n % per) + 1}/${per}`} />}
      flash={flash}
      result={over ? <ResultCard good={won} big={won ? "Won it" : us === them ? "A draw" : "Beaten"} lines={[`${ourName} ${us}–${them} ${theirName}.`, kicks ? `Kicked ${kicks} time${kicks === 1 ? "" : "s"}. Shins are fine.` : "Nobody laid a glove on you."]} onContinue={() => finish(false)} /> : null}>
      {!over && (
        <EngineFeature key={n} openOn={openOn} onChanceResolved={onChanceResolved}
          skills={{ power: career.skills.power, technique: career.skills.technique }} keeperStrength={48}
          seed={seed0 * 7 + n * 13} scene={FIVES.scene} career={n > 0 ? careerSeen : career} fixture={fixture} />
      )}
    </ModeFrame>
  );
}

// ── D8: karting (the-karting) ──────────────────────────────────────────────

const TRACK = buildTrack();
const TRACK_BOX = (() => {
  const xs = TRACK.pts.map((p) => p.x), ys = TRACK.pts.map((p) => p.y);
  return { x: Math.min(...xs) - 4, y: Math.min(...ys) - 4, w: Math.max(...xs) - Math.min(...xs) + 8, h: Math.max(...ys) - Math.min(...ys) + 8 };
})();

function KartMode({ career, live, activity, onDone, allowDice, onDice, fill }: ModeProps) {
  const mate = who(career, live, activity.caller?.slot, "Him", 65);
  const laps = activity.dials.laps ?? KART.laps;
  const setup = useMemo<KartSetup>(() => ({ seed: seedOf(career, live), laps, his: mate.rating }), [career, live, laps, mate.rating]);
  const [s, setS] = useState<KartState>(() => kartStart());
  const sRef = useRef(s);
  const done = s.done;
  const { held, pad } = useHold(!done);
  useFrames(!done, (dt) => { const nx = kartStep(sRef.current, TRACK, dt, held.current, setup); sRef.current = nx; setS(nx); });
  const r = kartResult(s);
  const finish = (abandoned: boolean) => onDone({ score: !abandoned && r.won ? 1 : 0, tens: 0, won: !abandoned && r.won, abandoned, oppScore: r.hisTime ?? undefined });
  const kart = (k: KartState["you"], colour: string, label: string) => {
    const p = trackAt(TRACK, k.s);
    const spin = k.spin > 0 ? (KART.spinSecs - k.spin) * 720 : 0;
    return (
      <g transform={`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${((p.heading * 180) / Math.PI + spin).toFixed(1)})`} data-kart={label}>
        <rect x={-0.95} y={-0.6} width={1.9} height={1.2} rx={0.3} fill={colour} stroke="#111" strokeWidth={0.15} />
        <circle cx={0.12} cy={0} r={0.32} fill="#111" />
      </g>
    );
  };
  const lapNow = Math.min(laps, s.you.lap + 1);
  const ahead = s.you.time !== null ? r.won : kartGap(s) >= 0;
  const word = s.count > 0 ? `${Math.ceil(s.count)}` : s.t < 0.8 ? "GO!" : s.flash && s.t - s.flash.at < 1.2 ? s.flash.text : "";
  // the braking marker: a bend ahead needs less speed than you have (lift now)
  const lift = !done && s.count <= 0 && s.you.spin <= 0 && !wantsThrottle(s.you, TRACK, 0.97);

  return (
    <ModeFrame activity="karting" place="kart-track" title={fill(activity.name)} sub={`${laps} laps · you v ${mate.name}`}
      canStop={activity.canAbandon && !done} onStop={() => finish(true)} allowDice={allowDice} onDice={onDice}
      line={activity.intro ? fill(activity.intro) : undefined} energy={activity.cost?.energy}
      board={<Chips items={[[`${lapNow}/${laps}`, "lap"], [ahead ? "P1" : "P2", ahead ? "you lead" : `${mate.name} leads`], [`${Math.abs(kartGap(s)).toFixed(0)} m`, ahead ? "ahead" : "behind"]]} />}
      flash={word ? { text: word, good: word === "GO!" ? true : word === "SPUN" ? false : undefined } : null}
      foot={<FootHint text="Hold to go. Let go before a bend, or you'll spin." />}
      result={done ? <ResultCard good={r.won} big={r.won ? "You won" : `${mate.name} won`} lines={[
        `You: ${r.yourTime !== null ? `${r.yourTime.toFixed(1)} s` : "didn't finish"} · ${mate.name}: ${r.hisTime !== null ? `${r.hisTime.toFixed(1)} s` : "still going"}`,
        r.spins ? `You spun ${r.spins} time${r.spins === 1 ? "" : "s"}.` : "Not one spin.",
      ]} onContinue={() => finish(false)} /> : null}>
      <div {...pad} data-hold-pad data-lift={lift ? 1 : 0} style={{ position: "absolute", inset: 0, touchAction: "none", userSelect: "none", display: "flex", alignItems: "center", justifyContent: "center", paddingTop: 110, paddingBottom: 52 }}>
        {lift && <div className="dd-anton" style={{ position: "absolute", right: 16, top: 150, zIndex: 5, padding: "4px 10px", borderRadius: 8, background: "#f59e0b", color: "#111", fontSize: 18 }}>LIFT</div>}
        <svg viewBox={`${TRACK_BOX.x} ${TRACK_BOX.y} ${TRACK_BOX.w} ${TRACK_BOX.h}`} style={{ width: "100%", height: "100%" }} preserveAspectRatio="xMidYMid meet" data-kart-track>
          {/* tyre walls, the tarmac, the kerbs, the start line */}
          <path d={TRACK.path} fill="none" stroke="#0f172a" strokeWidth={6.2} strokeLinejoin="round" />
          <path d={TRACK.path} fill="none" stroke="#e5e7eb" strokeWidth={5.4} strokeDasharray="1.2 1.2" strokeLinejoin="round" />
          <path d={TRACK.path} fill="none" stroke="#dc2626" strokeWidth={5.4} strokeDasharray="1.2 1.2" strokeDashoffset={1.2} strokeLinejoin="round" />
          <path d={TRACK.path} fill="none" stroke="#3f444c" strokeWidth={4.4} strokeLinejoin="round" />
          <path d={TRACK.path} fill="none" stroke="rgba(255,255,255,.18)" strokeWidth={0.12} strokeDasharray="1 1.5" />
          {(() => { const p = TRACK.pts[0]; return <line x1={p.x} y1={p.y - 2.2} x2={p.x} y2={p.y + 2.2} stroke="#fff" strokeWidth={0.6} strokeDasharray="0.55 0.55" />; })()}
          {kart(s.him, "#60a5fa", "him")}
          {kart(s.you, "#facc15", "you")}
        </svg>
      </div>
    </ModeFrame>
  );
}

// ── D9: the drive (the-lift) ───────────────────────────────────────────────

function DriveMode({ career, live, activity, onDone, allowDice, onDice, fill }: ModeProps) {
  const kid = who(career, live, activity.dials.passenger?.slot, "He");
  const lines = useMemo(() => passengerLines(activity.dials.talk), [activity.dials.talk]);
  const [s, setS] = useState<DriveState>(() => driveStart(seedOf(career, live)));
  const sRef = useRef(s);
  const steer = useRef<-1 | 0 | 1>(0);
  const done = s.done;
  const { held, pad } = useHold(!done);
  useEffect(() => {
    if (done) return;
    const k = (e: KeyboardEvent) => { if (e.key === "ArrowLeft") steer.current = -1; if (e.key === "ArrowRight") steer.current = 1; };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [done]);
  useFrames(!done, (dt) => { const nx = driveStep(sRef.current, dt, held.current, steer.current, lines.length); steer.current = 0; sRef.current = nx; setS(nx); });
  const r = driveResult(s);
  const finish = (abandoned: boolean) => onDone({ score: r.lines, tens: 0, won: !abandoned && r.won, abandoned });
  const PX = 10; // pixels a metre
  const carY = 0.72; // your car sits this far down the screen
  const lastLine = s.said.length ? lines[s.said[s.said.length - 1]] : null;
  const showLine = lastLine && s.t - s.lastLine < DRIVE.talkGap + 1.5;
  const mph = Math.round(s.v * 2.237);
  const left = Math.max(0, DRIVE.onTime - s.t);

  // world → screen: metres ahead of you go up the screen
  const yOf = (d: number) => `calc(${carY * 100}% - ${((d - s.d) * PX).toFixed(1)}px)`;
  const laneX = (x: number) => `calc(50% + ${(-28 + x * 56).toFixed(1)}px)`;
  const tapSteer = (dir: -1 | 1) => (e: React.PointerEvent) => { e.stopPropagation(); steer.current = dir; };

  return (
    <ModeFrame activity="drive" place="road" title={fill(activity.name)} sub={`${kid.name} in the passenger seat`}
      canStop={activity.canAbandon && !done} onStop={() => finish(true)} allowDice={allowDice} onDice={onDice}
      line={activity.intro ? fill(activity.intro) : undefined} energy={activity.cost?.energy}
      board={<Chips items={[[`${mph}`, "mph"], [`${Math.max(0, Math.round(DRIVE.length - s.d))} m`, "to go"], [`${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, "0")}`, "to be on time"]]} />}
      flash={s.flash && s.t - s.flash.at < 1.3 ? { text: s.flash.text, good: s.flash.good } : null}
      result={done ? <ResultCard good={r.won} big={r.won ? "Dropped him off" : r.onTime ? "Got there" : "Late in"} lines={[
        r.time !== null ? `${Math.floor(r.time / 60)}:${String(Math.floor(r.time % 60)).padStart(2, "0")}${r.onTime ? ", on time" : ", late"}${r.reds ? ` · ${r.reds} red light${r.reds === 1 ? "" : "s"}` : ""}${r.bumps ? " · a bump" : ""}` : "Never got there.",
        r.lines ? `${kid.name} talked: ${r.lines} thing${r.lines === 1 ? "" : "s"}.` : `${kid.name} barely said a word.`,
      ]} onContinue={() => finish(false)} /> : null}>
      <div {...pad} data-hold-pad data-d={s.d.toFixed(1)} data-v={s.v.toFixed(2)} data-lane={s.lane} style={{ position: "absolute", inset: 0, overflow: "hidden", touchAction: "none", userSelect: "none" }}>
        {/* the verges and the road */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, #4d7c3a 0 calc(50% - 76px), #9ca3af calc(50% - 76px) calc(50% - 64px), #374151 calc(50% - 64px) calc(50% + 64px), #9ca3af calc(50% + 64px) calc(50% + 76px), #4d7c3a calc(50% + 76px))" }} />
        {/* the middle line, moving */}
        <div style={{ position: "absolute", top: 0, bottom: 0, left: "calc(50% - 1.5px)", width: 3, backgroundImage: "repeating-linear-gradient(180deg, #f8fafc 0 30px, transparent 30px 60px)", backgroundPositionY: `${((s.d * PX) % 60).toFixed(1)}px` }} />
        {/* hedges and lamp posts going by */}
        {Array.from({ length: 14 }, (_, i) => Math.floor(s.d / 30) * 30 - 60 + i * 30).map((d) => (
          <div key={d} style={{ position: "absolute", top: yOf(d), left: d % 60 === 0 ? "calc(50% - 98px)" : "calc(50% + 84px)", width: 14, height: 14, borderRadius: 99, background: "#2f5a28", boxShadow: "0 0 0 3px #3c6e31" }} />
        ))}
        {/* the training ground gate */}
        <div style={{ position: "absolute", top: yOf(DRIVE.length + 4), left: "calc(50% - 76px)", width: 152, height: 10, background: "repeating-linear-gradient(90deg,#f59e0b 0 12px,#111 12px 24px)" }} />
        <div className="dd-kick" style={{ position: "absolute", top: `calc(${yOf(DRIVE.length + 12)} - 4px)`, left: 0, right: 0, textAlign: "center", fontSize: 10, color: "#fff", textShadow: "0 1px 3px #000" }}>TRAINING GROUND</div>
        {/* the lights: the stop line across your lane, the head on the verge */}
        {DRIVE.lights.map((at, i) => {
          const c = lightAt(s, i);
          return (
            <div key={at} data-light={c}>
              <div style={{ position: "absolute", top: yOf(at), left: "calc(50% - 64px)", width: 64, height: 4, background: "#f8fafc" }} />
              <div style={{ position: "absolute", top: `calc(${yOf(at + 1)} - 40px)`, left: "calc(50% - 104px)", width: 18, height: 42, borderRadius: 5, background: "#111", display: "grid", gap: 2, padding: 2 }}>
                {(["red", "amber", "green"] as const).map((k) => <span key={k} style={{ borderRadius: 99, background: c === k ? (k === "red" ? "#ef4444" : k === "amber" ? "#f59e0b" : "#22c55e") : "#262626", boxShadow: c === k ? `0 0 8px ${k === "red" ? "#ef4444" : k === "amber" ? "#f59e0b" : "#22c55e"}` : undefined }} />)}
              </div>
            </div>
          );
        })}
        {/* the parked van in your lane */}
        <div data-van style={{ position: "absolute", top: `calc(${yOf(DRIVE.van.at + DRIVE.van.len)})`, left: laneX(0), transform: "translateX(-50%)", width: 30, height: DRIVE.van.len * PX, borderRadius: 4, background: "#e5e7eb", boxShadow: "inset 0 -10px 0 #9ca3af" }} />
        {/* your car */}
        <div data-car style={{ position: "absolute", top: `calc(${carY * 100}% - ${DRIVE.car * PX}px)`, left: laneX(s.x), transform: "translateX(-50%)", width: 24, height: DRIVE.car * PX, borderRadius: 7, background: "#facc15", boxShadow: "inset 0 7px 0 #facc15, inset 0 14px 0 #1f2937, inset 0 -5px 0 #1f2937, 0 4px 10px rgba(0,0,0,.4)" }} />
        {/* what he says, by the passenger window */}
        {showLine && <div data-said style={{ position: "absolute", left: 14, right: 14, bottom: 150, padding: "8px 12px", borderRadius: 12, background: "rgba(255,255,255,.95)", color: "#0f172a", fontSize: 14, fontWeight: 700, boxShadow: "0 6px 18px rgba(0,0,0,.35)" }}><span className="dd-kick" style={{ color: "#64748b", fontSize: 9 }}>{kid.name}</span><div>{lastLine}</div></div>}
        {/* steering: pull out, pull back in */}
        <div style={{ position: "absolute", left: 12, right: 12, bottom: 70, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <button type="button" data-steer="left" onPointerDown={tapSteer(-1)} style={{ width: 64, height: 64, borderRadius: 99, background: "rgba(0,0,0,.55)", color: "#fff", fontSize: 24, fontWeight: 900, border: "2px solid rgba(255,255,255,.4)" }}>◀</button>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#fff", textShadow: "0 1px 4px #000", textAlign: "center" }}>Hold to drive · let go to brake</div>
          <button type="button" data-steer="right" onPointerDown={tapSteer(1)} style={{ width: 64, height: 64, borderRadius: 99, background: "rgba(0,0,0,.55)", color: "#fff", fontSize: 24, fontWeight: 900, border: "2px solid rgba(255,255,255,.4)" }}>▶</button>
        </div>
      </div>
    </ModeFrame>
  );
}
