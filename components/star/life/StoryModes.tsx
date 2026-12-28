"use client";
/**
 * FOUR GAMES THE STORIES WERE WAITING FOR (story world plan part 5a, D1-D4),
 * opened by the activity host (ActivityHost.tsx) when a talk's reply plays one.
 * Each hands back the same result as every other mode: {score, tens, won, abandoned}.
 *
 *  - penalties    "Miss it" (ten-minutes). One penalty on the REAL match engine:
 *                 EngineFeature with the match's own penalty picture (the trial
 *                 shootout's way: buildScenario "penalty", the spot, no wall), a
 *                 real keeper, your run-up. You aim it; missing on purpose is your
 *                 own aim. No loop or physics here (one-engine skill, RUL-ENG-002).
 *  - gym          "The board" (the-gym-board). The gym's plank or bench press
 *                 (lib/star/gym/games.ts) against his record (lib/star/life/gymBoard.ts).
 *  - two-touch    "Bet you can't do fifty" (keep-ups). Keep-ups in 3D on the 3D
 *                 engine (Play3D + lib/star/play3d/keepUps.ts; the 3D exception, RUL-3D-001).
 *  - pace-sprint  "Fastest in the squad" (the-race). Forty metres on your legs
 *                 (lib/star/life/sprint.ts on lib/star/legs.ts).
 *
 * The gym and the sprint are not football: plain page elements moved each frame,
 * no canvas, no ball.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CareerState } from "@/lib/star/types";
import { buildScenario, initDefenders, type Scenario } from "@/lib/star/canvasEngine";
import type { LifeActivity } from "@/lib/star/life/types";
import type { ActivityResult, BeatLive } from "@/lib/star/life/arcs";
import { personInfo } from "@/lib/star/life/people";
import { mulberry32 } from "@/lib/star/season";
import { CX, PEN_SPOT_Y } from "@/lib/star/pitch";
import { clearForShootout } from "@/lib/star/penaltyTaking";
import { careerPenaltyRunup } from "@/lib/star/runupStyles";
import { startGame, stepGame, resultOf, BENCH, HOW_TO, type GameState } from "@/lib/star/gym/games";
import { PLANK } from "@/lib/star/gym/games2";
import { BOARD_RECORD, beatsBoard, boardLevel, boardLiftFor, boardWords, type BoardLift } from "@/lib/star/life/gymBoard";
import { sprintStart, sprintStep, sprintResult, type SprintSetup, type SprintState } from "@/lib/star/life/sprint";
import { keepUpsDrill, type KeepUpsState } from "@/lib/star/play3d/keepUps";
import { EngineFeature } from "../EnginePlay";
import type { ChanceResolved } from "../CanvasMatch";
import Play3D from "../Play3D";
import ModeFrame, { ResultCard, seedOf, useFrames, useHold } from "./ModeFrame";
import StoryMode2, { isStoryMode2 } from "./StoryModes2";
import "./decision.css";

export type ModeProps = {
  career: CareerState;
  live: BeatLive;
  activity: LifeActivity;
  onDone: (r: ActivityResult) => void;
  allowDice?: boolean;
  onDice?: () => void;
  fill: (s: string) => string;
};

/** The modes this file plays (D1-D4), and StoryModes2.tsx's six (D5-D10). */
export const STORY_MODES = ["penalties", "gym", "two-touch", "pace-sprint"] as const;
export const isStoryMode = (m: string): boolean => (STORY_MODES as readonly string[]).includes(m) || isStoryMode2(m);

export default function StoryMode(p: ModeProps) {
  if (isStoryMode2(p.activity.mode)) return <StoryMode2 {...p} />;
  switch (p.activity.mode) {
    case "penalties": return <PenaltyMode {...p} />;
    case "gym": return <GymBoardMode {...p} />;
    case "two-touch": return <KeepUpsMode {...p} />;
    case "pace-sprint": return <SprintMode {...p} />;
    default: return null;
  }
}

// ── shared pieces ──────────────────────────────────────────────────────────

// ── D1: penalties (the real match engine) ──────────────────────────────────

/** A typical keeper (the match's default: 62). */
const PEN_KEEPER = 62;

function PenaltyMode({ career, live, activity, onDone, allowDice, onDice, fill }: ModeProps) {
  const n = activity.dials.shots ?? activity.dials.balls ?? 1;
  const seed0 = seedOf(career, live);
  const keeper = activity.dials.keeper !== false;
  const careerSeen = useMemo(() => ({ ...career, careerStats: { ...career.careerStats, appearances: Math.max(1, career.careerStats?.appearances ?? 0) } }), [career]);
  const kitFixture = useMemo(() => ({ week: career.week, opponent: (career.league?.find((t) => t.name !== career.player.club)?.name) ?? "Visitors", home: true, played: false }), [career.week, career.league, career.player.club]);
  const [kicks, setKicks] = useState<{ scored: boolean; how: string }[]>([]);
  const [flash, setFlash] = useState<{ text: string; good: boolean } | null>(null);
  const [over, setOver] = useState<null | { score: number }>(null);
  const kick = kicks.length;

  const openOn = useCallback((): Scenario => {
    const rng = mulberry32(seed0 * 7 + kick * 13);
    const sc = buildScenario("penalty", rng, PEN_KEEPER, 60, 55);
    initDefenders(sc, rng);
    sc.ball = { x: CX, y: PEN_SPOT_Y };
    clearForShootout(sc);
    return sc;
  }, [seed0, kick]);

  const onChanceResolved = useCallback((info: ChanceResolved) => {
    if (over) return;
    const scored = (info.outcome === "goal" || info.outcome === "rebound") && !info.teammateShot;
    const saved = info.outcome === "saved" || info.outcome === "tipped" || info.outcome === "caught";
    const how = scored ? "SCORED" : saved ? "SAVED" : info.outcome === "post" ? "OFF THE POST" : info.ball && info.ball.z > 2.44 ? "OVER THE BAR" : "WIDE";
    const list = [...kicks, { scored, how }];
    setKicks(list);
    setFlash({ text: how, good: scored });
    window.setTimeout(() => setFlash(null), 1100);
    if (list.length >= n) window.setTimeout(() => setOver({ score: list.filter((k) => k.scored).length }), 1300);
  }, [over, kicks, n]);

  const finish = (abandoned: boolean) => {
    const score = kicks.filter((k) => k.scored).length;
    onDone({ score, tens: score * 10, won: !abandoned && score >= Math.ceil(n / 2), abandoned });
  };

  return (
    <ModeFrame activity="penalties" place="ground" engine title={fill(activity.name)} sub={`${n === 1 ? "One penalty" : `${n} penalties`} · ${keeper ? "a keeper" : "an empty goal"}`}
      canStop={activity.canAbandon && !over && kick === 0} onStop={() => finish(true)} allowDice={allowDice} onDice={onDice}
      line={kick ? undefined : activity.intro ? fill(activity.intro) : "Drag back from the ball, let go, and pick your corner."} energy={kick ? undefined : activity.cost?.energy}
      flash={flash ? { text: flash.text, good: flash.good } : null}
      result={over ? <ResultCard good={over.score > 0} big={kicks.map((k) => k.how).join(" · ")} lines={[n === 1 ? (over.score ? "It's in." : "It didn't go in.") : `${over.score} of ${n} in.`]} onContinue={() => finish(false)} /> : null}>
      {!over && (
        <EngineFeature
          key={kick}
          openOn={openOn}
          onChanceResolved={onChanceResolved}
          skills={{ power: career.skills.power, technique: career.skills.technique }}
          setPieceSkill={career.skills.freeKick}
          keeperStrength={PEN_KEEPER}
          seed={seed0 * 7 + kick * 13}
          scene={{ teammates: false, keeper }}
          penaltyRunup={careerPenaltyRunup(career)}
          career={kick > 0 ? careerSeen : career}
          fixture={kitFixture}
        />
      )}
    </ModeFrame>
  );
}

// ── D2: the gym board ──────────────────────────────────────────────────────

function GymBoardMode({ career, live, activity, onDone, allowDice, onDice, fill }: ModeProps) {
  const lift: BoardLift = boardLiftFor(live.lastReply?.id);
  const rec = BOARD_RECORD[lift];
  const holder = activity.caller?.slot ? personInfo(career, live.cast[activity.caller.slot] ?? "") : null;
  const his = holder?.short ?? "Him";
  const seed0 = seedOf(career, live);
  const [count, setCount] = useState(3);
  const [g, setG] = useState<GameState>(() => startGame(lift, boardLevel(career.skills.power), seed0));
  const gRef = useRef(g);
  const [ended, setEnded] = useState(false);
  const { held, pad } = useHold(!ended);
  // 3, 2, 1, then the set starts
  useEffect(() => {
    if (count <= 0) return;
    const t = window.setTimeout(() => setCount((c) => c - 1), 700);
    return () => window.clearTimeout(t);
  }, [count]);
  useFrames(count <= 0 && !ended, (dt) => {
    const s = stepGame(gRef.current, dt, held.current);
    gRef.current = s;
    setG(s);
    if ((s as { done: boolean }).done) setEnded(true);
  });
  const beat = ended && beatsBoard(lift, g);
  const finish = (abandoned: boolean) => onDone({ score: !abandoned && beatsBoard(lift, gRef.current) ? 1 : 0, tens: 0, won: !abandoned && beatsBoard(lift, gRef.current), abandoned });

  // the meter: the plank's shake (low is calm, high is breaking), the bench's bar height
  const plank = g.kind === "plank" ? g : null;
  const bench = g.kind === "bench" ? g : null;
  const marker = plank ? Math.min(1, plank.shake) : bench ? bench.bar : 0;
  const cue = count > 0 ? `${count}` : plank ? (held.current ? "BRACE" : "BREATHE") : bench ? (bench.phase === "down" ? "LOWER IT SLOWLY" : "PUSH") : "";
  const big = plank ? `${Math.floor(plank.braced)} s` : bench ? `${bench.reps}/${BENCH.reps}` : "";
  const clock = plank ? Math.max(0, PLANK.secs - plank.t) : bench ? Math.max(0, BENCH.maxSecs - bench.t) : 0;
  const bad = plank ? plank.strikes : bench ? bench.strikes : 0;

  return (
    <ModeFrame activity="gym" place="gym" title={fill(activity.name)} sub={`${lift === "plank" ? "Plank" : "Bench press"} · beat ${rec.words}`}
      canStop={activity.canAbandon && !ended} onStop={() => finish(true)} allowDice={allowDice} onDice={onDice}
      line={activity.intro ? fill(activity.intro) : "One go at his record."} energy={activity.cost?.energy}
      result={ended ? <ResultCard good={beat} big={beat ? "On the board" : "Not this time"} lines={[`You: ${boardWords(g)}.`, `${his}: ${rec.words}.`, resultOf(g).headline]} onContinue={() => finish(false)} /> : null}>
      <div style={{ position: "absolute", inset: 0, paddingTop: 104, display: "flex", flexDirection: "column" }}>
        {/* The whiteboard */}
        <div data-board style={{ margin: "0 12px", padding: "10px 12px", borderRadius: 8, background: "#f4f4ef", color: "#1e293b", boxShadow: "0 6px 18px rgba(0,0,0,.4)", fontFamily: "'Comic Sans MS','Marker Felt',cursive" }}>
          <div style={{ fontWeight: 900, fontSize: 12, letterSpacing: ".12em", color: "#b91c1c" }}>CLUB RECORDS</div>
          {(["BENCH", "SQUAT", "ROW", "PLANK"] as const).map((row) => {
            const mine = row.toLowerCase() === lift;
            const name = mine && beat ? "YOU" : his.toUpperCase();
            const val = row === "BENCH" ? BOARD_RECORD.bench.words : row === "PLANK" ? BOARD_RECORD.plank.words : row === "SQUAT" ? "140 kg" : "9 min 41";
            return (
              <div key={row} style={{ display: "flex", justifyContent: "space-between", fontSize: 14, marginTop: 3, fontWeight: mine ? 900 : 600, color: mine ? "#1d4ed8" : "#334155", background: mine ? "rgba(250,204,21,.25)" : "none", borderRadius: 4, padding: "0 4px" }}>
                <span>{row}</span><span>{mine && beat ? boardWords(g) : val}</span><span>{name}</span>
              </div>
            );
          })}
        </div>
      <div {...pad} data-hold-pad style={{ flex: 1, minHeight: 0, margin: "10px 12px 12px", borderRadius: 16, background: "radial-gradient(80% 60% at 50% 30%, #1b2433, #0b0f16)", position: "relative", touchAction: "none", userSelect: "none", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.08)" }}>
        <div style={{ position: "absolute", top: 14, left: 16 }}>
          <div className="dd-kick" style={{ color: "rgba(255,255,255,.6)", fontSize: 9 }}>{lift === "plank" ? "Braced" : "Reps"}</div>
          <div className="dd-anton" style={{ fontSize: 54, lineHeight: 0.9 }} data-gym-big>{big}</div>
          {bench && <div className="dd-kick" style={{ color: "#86efac", fontSize: 10, marginTop: 4 }}>{bench.clean} lowered slowly</div>}
        </div>
        <div style={{ position: "absolute", top: 14, right: 16, textAlign: "right" }}>
          <div className="dd-kick" style={{ color: "rgba(255,255,255,.6)", fontSize: 9 }}>Time</div>
          <div className="dd-anton" style={{ fontSize: 28 }}>{clock.toFixed(0)} s</div>
          <div style={{ marginTop: 4, display: "flex", gap: 4, justifyContent: "flex-end" }}>{Array.from({ length: plank ? PLANK.strikesOut : BENCH.strikesOut }, (_, i) => <span key={i} style={{ width: 10, height: 10, borderRadius: 9, background: i < bad ? "#ef4444" : "rgba(255,255,255,.15)" }} />)}</div>
        </div>
        {/* The meter, upright in the middle */}
        <div style={{ position: "absolute", left: "50%", top: 120, bottom: 110, width: 46, transform: "translateX(-50%)", borderRadius: 12, background: "rgba(255,255,255,.07)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.15)", overflow: "hidden" }}>
          {plank && <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: "30%", background: "rgba(239,68,68,.35)" }} />}
          {bench && <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "10%", background: "rgba(239,68,68,.35)" }} />}
          <div data-gym-marker style={{ position: "absolute", left: -2, right: -2, height: 12, borderRadius: 6, bottom: `calc(${(marker * 100).toFixed(1)}% - 6px)`, background: plank && marker > 0.7 ? "#ef4444" : "#facc15", boxShadow: "0 0 12px rgba(250,204,21,.7)" }} />
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 64, textAlign: "center" }}>
          <div className="dd-anton" style={{ fontSize: count > 0 ? 64 : 26, color: "#f5b942" }}>{cue}</div>
        </div>
        <div style={{ position: "absolute", left: 16, right: 16, bottom: 14, textAlign: "center", fontSize: 12, color: "rgba(255,255,255,.7)" }}>{HOW_TO[lift]} {rec.need}.</div>
      </div>
      </div>
    </ModeFrame>
  );
}

// ── D3: keep-ups (the 3D engine) ───────────────────────────────────────────

function KeepUpsMode({ career, live, activity, onDone }: ModeProps) {
  const opp = activity.dials.opponent ? personInfo(career, live.cast[activity.dials.opponent.slot] ?? "") : null;
  const kidName = opp?.short ?? "She";
  const target = activity.dials.target ?? 50;
  const stateRef = useRef<KeepUpsState | null>(null);
  const drill = useMemo(() => keepUpsDrill({ kidName, target, onState: (s) => { stateRef.current = s; } }), [kidName, target]);
  const seed = seedOf(career, live) * 7 + 3;
  return (
    <div data-activity="two-touch" data-mode-stage="training-ground">
      <Play3D career={career} drill={drill} seed={seed} place="training"
        onExit={() => { const s = stateRef.current; onDone({ score: s?.count ?? 0, tens: 0, won: false, abandoned: true, oppScore: s?.kid }); }}
        onFinish={(r) => { const s = stateRef.current; onDone({ score: s?.count ?? 0, tens: 0, won: r.won, abandoned: false, oppScore: s?.kid }); }} />
    </div>
  );
}

// ── D4: the sprint race ────────────────────────────────────────────────────

function SprintMode({ career, live, activity, onDone, allowDice, onDice, fill }: ModeProps) {
  const opp = activity.dials.opponent ? personInfo(career, live.cast[activity.dials.opponent.slot] ?? "") : null;
  const his = opp?.short ?? "Him";
  const metres = activity.dials.metres ?? 40;
  const setup = useMemo<SprintSetup>(() => ({
    metres, seed: seedOf(career, live),
    you: { pace: career.skills.pace, energy: career.energy ?? 100 },
    him: { pace: opp?.player?.pace ?? opp?.player?.overall ?? 65, physical: opp?.player?.physical ?? undefined },
  }), [metres, career, live, opp?.player?.pace, opp?.player?.overall, opp?.player?.physical]);
  const [s, setS] = useState<SprintState>(() => sprintStart(setup));
  const sRef = useRef(s);
  const done = s.phase === "done";
  const { held, pad } = useHold(!done);
  useFrames(!done, (dt) => {
    const n = sprintStep(sRef.current, dt, held.current, setup);
    sRef.current = n;
    setS(n);
  });
  const r = sprintResult(s);
  const finish = (abandoned: boolean) => onDone({ score: !abandoned && r.won ? 1 : 0, tens: 0, won: !abandoned && r.won, abandoned, oppScore: undefined });
  const since = s.t - s.goAt;
  const word = s.flash.what === "false-start" && s.flash.age < 1.4 ? "FALSE START" : s.phase === "marks" ? "ON YOUR MARKS" : s.phase === "set" ? "SET" : s.phase === "race" && since < 0.8 ? "GO!" : "";
  const bar = s.you.legs.stamina.v, cap = s.you.legs.cap;
  const lane = (who: "you" | "him") => {
    const rr = s[who];
    const pct = (rr.d / metres) * 100;
    return (
      <div style={{ position: "relative", flex: 1, borderLeft: "2px solid rgba(255,255,255,.55)", borderRight: who === "him" ? "2px solid rgba(255,255,255,.55)" : undefined }}>
        <div data-runner={who} style={{ position: "absolute", left: "50%", bottom: `calc(${pct.toFixed(2)}% * 0.74 + 7%)`, transform: "translate(-50%, 50%)", textAlign: "center" }}>
          <div style={{ width: 30, height: 30, borderRadius: 99, margin: "0 auto", background: who === "you" ? "#facc15" : "#60a5fa", boxShadow: `0 0 0 3px rgba(0,0,0,.35), 0 0 16px ${who === "you" ? "rgba(250,204,21,.7)" : "rgba(96,165,250,.6)"}`, display: "grid", placeItems: "center", fontSize: 11, fontWeight: 900, color: "#111" }}>{who === "you" ? "YOU" : his.slice(0, 3).toUpperCase()}</div>
          {rr.time !== null && <div className="dd-kick" style={{ marginTop: 4, fontSize: 10, color: "#fff", textShadow: "0 1px 3px #000" }}>{rr.time.toFixed(2)} s</div>}
        </div>
      </div>
    );
  };

  return (
    <ModeFrame activity="pace-sprint" place="training-ground" title={fill(activity.name)} sub={`${metres} m · you v ${his}`}
      canStop={activity.canAbandon && !done} onStop={() => finish(true)} allowDice={allowDice} onDice={onDice}
      line={activity.intro ? fill(activity.intro) : "Forty metres."} energy={activity.cost?.energy}
      result={done ? <ResultCard good={r.won} big={r.won ? "You won" : `${his} won`} lines={[
          `You: ${r.yourTime !== null ? `${r.yourTime.toFixed(2)} s` : "didn't finish"} · ${his}: ${r.hisTime !== null ? `${r.hisTime.toFixed(2)} s` : "didn't finish"}`,
          r.reaction !== null ? `Your start: ${r.reaction.toFixed(2)} s after GO${r.falseStarts ? ` · ${r.falseStarts} false start${r.falseStarts === 1 ? "" : "s"}` : ""}` : "",
        ].filter(Boolean)} onContinue={() => finish(false)} /> : null}>
      <div {...pad} data-hold-pad style={{ position: "absolute", inset: 0, overflow: "hidden", touchAction: "none", userSelect: "none", background: "repeating-linear-gradient(180deg,#2f7a3b 0 47px,#2a7035 47px 94px)" }}>
        {/* metre marks every ten, the finish at the top, the start at the bottom */}
        {Array.from({ length: Math.floor(metres / 10) + 1 }, (_, i) => i * 10).map((m) => (
          <div key={m} style={{ position: "absolute", left: 0, right: 0, bottom: `${(m / metres) * 74 + 7}%`, borderTop: m === metres ? "6px dashed #fff" : m === 0 ? "3px solid #fff" : "1px solid rgba(255,255,255,.35)" }}>
            <span className="dd-kick" style={m === metres ? { position: "absolute", right: 10, top: -18, fontSize: 9, color: "#fff" } : { position: "absolute", left: 6, top: -16, fontSize: 9, color: "rgba(255,255,255,.75)" }}>{m === metres ? "FINISH" : `${m} m`}</span>
          </div>
        ))}
        <div style={{ position: "absolute", left: "22%", right: "22%", top: 0, bottom: 0, display: "flex" }}>
          {lane("you")}
          {lane("him")}
        </div>
        {word && <div className="dd-anton" data-sprint-word style={{ position: "absolute", left: 0, right: 0, top: "38%", textAlign: "center", fontSize: word === "GO!" ? 64 : 34, color: word === "FALSE START" ? "#fca5a5" : word === "GO!" ? "#86efac" : "#fff", textShadow: "0 3px 12px rgba(0,0,0,.7)" }}>{word}</div>}
        {/* your bar: the sprint left in you, never past your energy */}
        <div style={{ position: "absolute", left: 12, top: 112, width: 120 }}>
          <div className="dd-kick" style={{ fontSize: 8, color: "rgba(255,255,255,.8)" }}>Sprint left</div>
          <div style={{ position: "relative", height: 8, borderRadius: 6, background: "rgba(0,0,0,.4)", marginTop: 3, overflow: "hidden" }}>
            <div style={{ position: "absolute", left: `${cap * 100}%`, right: 0, top: 0, bottom: 0, background: "repeating-linear-gradient(45deg,rgba(255,255,255,.1) 0 4px,transparent 4px 8px)" }} />
            <div data-stamina style={{ width: `${bar * 100}%`, height: "100%", background: s.you.legs.stamina.tired ? "#ef4444" : bar < 0.3 ? "#f59e0b" : "#86efac" }} />
          </div>
        </div>
        <div style={{ position: "absolute", right: 12, top: 104, textAlign: "right" }}>
          <div className="dd-anton" style={{ fontSize: 26, color: "#fff", textShadow: "0 2px 6px #000" }}>{s.phase === "race" ? Math.max(0, since).toFixed(2) : "0.00"}</div>
        </div>
        <div style={{ position: "absolute", left: 10, right: 10, bottom: 14, textAlign: "center", fontSize: 12, fontWeight: 700, color: "#fff", textShadow: "0 1px 4px #000" }}>
          {s.you.went === null ? "Press on GO. Before it is a false start." : "Hold to sprint. Let go to run."}
        </div>
      </div>
    </ModeFrame>
  );
}
