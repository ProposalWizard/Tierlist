"use client";

/**
 * WOODWORK CHALLENGE — the team-mates' game. After training, you and two
 * team-mates take five shots each at an empty goal. Hitting the post or the
 * bar scores a point. Beat (or match) the best of them to win.
 *
 * Played on the real match engine (EngineFeature, .claude/skills/one-engine):
 * the real ball, drag, contact and flight. This file only builds each shot's
 * picture (Training's own buildStrike, open goal, no keeper) and watches the
 * ball for the frame.
 */
import { useCallback, useMemo, useRef, useState } from "react";
import type { CareerState } from "@/lib/star/types";
import type { Scenario } from "@/lib/star/canvasEngine";
import { mulberry32 } from "@/lib/star/season";
import { gameReward, touchingFrame } from "@/lib/star/relationships";
import { CX, PITCH_W } from "@/lib/star/pitch";
import { FRAME_TOP_FOR_GOAL } from "@/lib/star/goalFrame";
import { EngineFeature } from "../EnginePlay";
import { buildStrike, DRILL_SCENE } from "../TrainingMinigame";
import type { ChanceResolved } from "../CanvasMatch";
import { PitchShell, PitchFlash, useOnPitch, type GameResult } from "./Shell";
import FacePic from "../FacePic";
import { skinToneHex } from "@/lib/star/playerIdentity";
import { surnameOf } from "@/lib/surname";

const SHOTS = 5;

export default function WoodworkChallenge({ career, onFinish, onCancel }: { career: CareerState; onFinish: (r: GameResult) => void; onCancel: () => void }) {
  const current = career.relationships.team;
  // Two team-mates and their scores, fixed when the challenge starts. A
  // better player hits the frame a bit more often (about 1 in 4 to 1 in 3).
  const mates = useMemo(() => {
    const rng = mulberry32(career.season * 991 + career.week * 37);
    const pool = (career.squad ?? []).filter((p) => p.position !== "GK");
    const pick = [pool[Math.floor(rng() * pool.length)], pool[Math.floor(rng() * pool.length)]].filter(Boolean);
    return pick.slice(0, 2).map((p, i) => {
      const chance = 0.16 + Math.min(99, p.overall ?? 60) / 600;
      let hits = 0;
      for (let s = 0; s < SHOTS; s++) if (rng() < chance) hits++;
      return { id: p.id ?? String(i), name: surnameOf(p.name), image: p.imageUrl, hits };
    });
  }, [career.season, career.week, career.squad]);
  const best = Math.max(1, ...mates.map((m) => m.hits));

  const onPitch = useOnPitch(career);
  const [shot, setShot] = useState(0);
  const [hits, setHits] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const hitRef = useRef(false);

  const openOn = useCallback((): Scenario => {
    const setup = buildStrike("power", 1, shot, mulberry32(career.season * 131 + career.week * 17 + shot), { trainingLevel: 1, power: career.skills.power });
    // A close camera on the goal: training's frame is the match's (42 m tall),
    // far too wide to see the posts and the bar you're aiming at.
    const ball = setup.scenario.ball;
    const h = Math.max(22, ball.y + 10);
    const w = h * (5 / 8);
    const cx = Math.max(w / 2, Math.min(PITCH_W - w / 2, (ball.x + CX) / 2));
    setup.scenario.viewport = { x1: cx - w / 2, x2: cx + w / 2, y1: FRAME_TOP_FOR_GOAL, y2: FRAME_TOP_FOR_GOAL + h };
    hitRef.current = false;
    return setup.scenario;
  }, [shot, career.season, career.week, career.skills.power]);

  const onBallStep = useCallback((b: { x: number; y: number; z: number }) => {
    if (!hitRef.current && touchingFrame(b)) hitRef.current = true;
  }, []);

  const onChanceResolved = useCallback((_info: ChanceResolved) => {
    const hit = hitRef.current;
    const total = hits + (hit ? 1 : 0);
    setHits(total);
    setFlash(hit ? "OFF THE WOODWORK!" : "MISSED THE FRAME");
    window.setTimeout(() => setFlash(null), 900);
    const next = shot + 1;
    if (next >= SHOTS) {
      const won = total >= best;
      window.setTimeout(() => setResult({ won, gain: gameReward(won, current, Math.random(), "team"), line: `You hit the frame ${total} of ${SHOTS}. Best of the lads: ${best}.` }), 900);
    } else window.setTimeout(() => setShot(next), 900);
  }, [hits, shot, best, current]);

  return (
    <PitchShell title="Woodwork challenge" sub={`Shot ${Math.min(shot + 1, SHOTS)} of ${SHOTS} · Team ${Math.round(current)}`} who="Team" current={current}
      onBack={shot === 0 && !result ? onCancel : undefined} result={result} onContinue={() => result && onFinish(result)}
      row={
        <>
          <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${mates.length + 1}, minmax(0, 1fr))` }}>
            <Score name="You" score={hits} you face={<FacePic id="you" src={career.player.portrait} club={career.player.club} skin={skinToneHex(career.player.skinTone)} className={FACE} />} />
            {mates.map((m) => <Score key={m.id} name={m.name} score={m.hits} face={<FacePic id={m.id} src={m.image} club={career.player.club} className={FACE} />} />)}
          </div>
          <div className="mt-1.5 text-center text-[13px] font-bold text-white" style={{ textShadow: "0 1px 3px rgba(0,0,0,.6)" }}>Hit the post or the bar. Beat the lads.</div>
        </>
      }>
      <EngineFeature
        key={shot}
        openOn={openOn}
        onChanceResolved={onChanceResolved}
        onBallStep={onBallStep}
        skills={{ power: career.skills.power, technique: career.skills.technique }}
        keeperStrength={0}
        seed={career.season * 131 + career.week * 17 + shot}
        scene={{ ...DRILL_SCENE.power, keeper: false, ownFrame: true }}
        {...onPitch}
        fitParent
      />
      {flash && <PitchFlash text={flash} />}
    </PitchShell>
  );
}

const FACE = "h-[30px] w-[30px] shrink-0 rounded-full bg-slate-700 ring-1 ring-white/30";

/** One man and how often he has hit the frame. */
function Score({ name, score, face, you }: { name: string; score: number; face: React.ReactNode; you?: boolean }) {
  return (
    <div className={`flex items-center gap-1.5 px-1.5 py-1 ${you ? "bg-black/50 ring-1 ring-amber-300/70" : "bg-black/35"}`} style={{ borderRadius: 4 }} data-score={you ? "you" : "mate"}>
      {face}
      <div className="min-w-0 flex-1 truncate text-[11px] font-black uppercase text-white">{name}</div>
      <div className="text-[20px] font-black leading-none text-white">{score}</div>
    </div>
  );
}
