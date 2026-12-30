"use client";

/**
 * CROSSBAR CHALLENGE, IN 3D — the first game on the 3D training pitch
 * (Harry, 8 Oct 2026: "full 3D training area … actually utilising the 3D
 * model in 3D games … starting game can be crossbar challenge — you vs one
 * teammate").
 *
 * You and one real team-mate, five shots each from the edge of the box at an
 * empty goal. Only the crossbar scores (a post scores nothing). Level or
 * better wins. Rules: lib/star/training3d/crossbar.ts.
 *
 * ONE ENGINE (.claude/skills/one-engine): YOUR shot is the real match —
 * EngineFeature's ball, drag, contact screen and flight. You aim on the
 * engine's own pitch; as the ball is struck the 3D pitch fades in over it and
 * draws the engine's ball, step by step (onBallStep), from behind you. The
 * engine keeps running underneath and decides the result.
 * HIS shot is a cut-scene: rolled from his rating when the challenge starts
 * and shown along a scripted path. You watch it; you don't play it.
 *
 * The 3D scene is lib/star/training3d/scene.ts (the 3D shop and garden's own
 * people, in a training kit).
 */
import Reload3dPill from "./Reload3d";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CareerState } from "@/lib/star/types";
import type { Scenario } from "@/lib/star/canvasEngine";
import { mulberry32 } from "@/lib/star/season";
import { PITCH_W } from "@/lib/star/pitch";
import { FRAME_TOP_FOR_GOAL } from "@/lib/star/goalFrame";
import { fakeFaceFor } from "@/lib/star/fakeFaces";
import { kitsOf } from "@/lib/star/kits";
import LoadingCurtain from "./loading/LoadingCurtain";
import { skinToneHex, resolveHairStyle, hairColourHex } from "@/lib/star/playerIdentity";
import { fitFace } from "@/lib/star/faceFit";
import type { FacePic } from "@/lib/star/people3d";
import {
  CROSSBAR_SHOTS, CROSSBAR_SPOT, touchingBar, touchingPost, rollMateShots, crossbarReward, crossbarWinner,
  type MateShot,
} from "@/lib/star/training3d/crossbar";
import { KICK_DELAY_S, type TrainingController } from "@/lib/star/training3d/scene";
import { EngineFeature, useRealMatchWidth } from "./EnginePlay";
import { buildStrike, DRILL_SCENE } from "./TrainingMinigame";
import type { ChanceResolved } from "./CanvasMatch";
import { ResultPanel, unpaid, NO_PAY_LINE, type GameResult } from "./relgames/Shell";
import { drillPays } from "@/lib/star/week";
import { getTuning } from "@/lib/star/tuningStore";
import { PLACE_BACKDROP } from "./life/ModeFrame";
import BackPill3D from "./BackPill3D";
import DrillViewButton, { useDrillView } from "./DrillViewButton";
import { ALL_DRILL_VIEWS } from "@/lib/star/three3d/drillView";
import Play3D from "./Play3D";
import { drillSkillWord, withTraining } from "@/lib/star/drillSkill";
import { DRILLS, drillById, pickRandomDrill, type DrillDef, type DrillId, type DrillTrain } from "@/lib/star/play3d/drills";
import { makeRng } from "@/lib/star/play3d/rng";
import { afterLoss, healReset, newHealState } from "@/lib/star/three3d/autoHeal";
import DrawnFace from "./FacePic";
import { PHOTO_FACES } from "@/lib/star/faceStyle";
import { surnameOf } from "@/lib/surname";

export interface Training3DResult extends GameResult {
  you: number;
  him: number;
  mate: string;
}

type Step = "you-aim" | "you-flight" | "you-after" | "mate" | "mate-after" | "done";

const SKINS = ["#8d5524", "#c68642", "#e0ac69", "#5c3a1e", "#f1c27d"];
const HAIRS = ["#1b120c", "#2b1b10", "#4a2e1c", "#0f0b08"];

/** A photo, fitted for the 3D head (null if it can't be read). Gives up after 3 s. */
async function faceFrom(url: string | undefined): Promise<{ face: FacePic; skin: string } | null> {
  if (!PHOTO_FACES) return null; // photo faces are off: the drawn head (faceStyle.ts)
  if (!url || typeof createImageBitmap !== "function") return null;
  const job = fetch(url, { mode: "cors" })
    .then((r) => (r.ok ? r.blob() : null))
    .then((b) => (b ? createImageBitmap(b, { resizeHeight: 320, resizeQuality: "medium" }) : null))
    .then((bmp) => {
      if (!bmp) return null;
      const fit = fitFace(bmp, 320, url);
      bmp.close();
      return fit ? { face: { canvas: fit.canvas, chinX: fit.chinX, chinY: fit.chinY, faceH: fit.faceH }, skin: fit.skin } : null;
    })
    .catch(() => null);
  return Promise.race([job, new Promise<null>((res) => setTimeout(() => res(null), 3000))]);
}

/**
 * THE TRAINING GATE (Harry, 8 Oct 2026: "random chance of different training
 * drills (or a choice)"): a picker — Random drill, or choose one — then the
 * drill. Crossbar Challenge is the screen below, exactly as before; the fully
 * 3D drills run on lib/star/play3d (components/star/Play3D.tsx). The list is
 * lib/star/play3d/drills.ts. `startDrill` skips the picker (the dev page).
 */
export type TrainingGateResult = GameResult & Partial<Pick<Training3DResult, "you" | "him" | "mate">> & { drill?: string; /** Pace Sprint: the level and stars to bank (page.tsx, applyLevelResult). */ train?: DrillTrain };

export default function Training3D({ career, onExit, onFinish, startDrill, startMode }: {
  career: CareerState;
  onExit: () => void;
  onFinish: (result: TrainingGateResult) => void;
  startDrill?: DrillId;
  /** With startDrill: the picker row's mode (Wembley: "normal" | "doubles"). */
  startMode?: string;
}) {
  const [pick, setPick] = useState<DrillId | null>(startDrill ?? null);
  const [mode, setMode] = useState<string | undefined>(startMode);
  /** The pre-screen's answers; null until it's been through (drills with no options skip it). */
  const [opts, setOpts] = useState<Record<string, string> | null>(null);
  const seed = career.season * 7919 + career.week * 131;
  // no energy or no weekly actions left: you can still play, for no points
  const pays = drillPays(career, getTuning("energy.trainingCost"));
  const back = startDrill ? onExit : () => { setPick(null); setOpts(null); };
  if (pick === "crossbar") return <CrossbarChallenge career={career} pays={pays} onExit={back} onFinish={onFinish} />;
  const d = pick ? drillById(pick) : null;
  if (d?.start) {
    const m = mode ?? d.modes?.[0]?.id;
    const asks = d.options?.(m) ?? [];
    if (asks.length && !opts) return <DrillSetup team={career.relationships.team} drill={d} mode={m} onStart={setOpts} onBack={back} />;
    return <Play3D key={`${pick}-${m}`} career={career} pays={pays} drill={d} seed={seed} mode={m} options={opts ?? undefined} onExit={back} onFinish={onFinish} />;
  }
  return <DrillPicker pays={pays} team={career.relationships.team} seed={seed} onPick={(id, md) => { setPick(id); setMode(md); }} onExit={onExit} />;
}

/** The pre-screen: a drill's choices (Wembley: how many players), then Start. */
function DrillSetup({ team, drill, mode, onStart, onBack }: { team: number; drill: DrillDef; mode?: string; onStart: (o: Record<string, string>) => void; onBack: () => void }) {
  const asks = drill.options?.(mode) ?? [];
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(asks.map((a) => [a.key, a.default])));
  const modeName = drill.modes?.find((x) => x.id === mode)?.label;
  return (
    <TrainingFrame title={modeName ? `${drill.name} · ${modeName}` : drill.name} team={team} onBack={onBack}>
      <div className="mb-3 text-[14px] font-bold" data-drill-setup={drill.id} style={{ textShadow: "0 1px 4px #000" }}>{drill.blurb}</div>
      {asks.map((a) => (
        <div key={a.key} className="mb-3">
          <div className="mb-1 text-[12px] font-black uppercase tracking-wide text-sky-200">{a.label}</div>
          <div className="flex gap-2">
            {a.choices.map((c) => (
              <button
                key={c.value}
                data-drill-choice={c.value}
                onClick={() => setVals((v) => ({ ...v, [a.key]: c.value }))}
                className={`kib-press flex-1 rounded py-3 text-[15px] font-black ring-1 ${vals[a.key] === c.value ? "bg-sky-500 text-white ring-sky-200" : "bg-[#07140c]/80 ring-white/25"}`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      ))}
      <button data-drill-start onClick={() => onStart(vals)} className="kib-press mt-2 w-full rounded bg-green-500 py-4 text-[18px] font-black uppercase text-white ring-2 ring-green-200">
        Start
      </button>
    </TrainingFrame>
  );
}

function DrillPicker({ team, pays, seed, onPick, onExit }: { team: number; pays: boolean; seed: number; onPick: (id: DrillId, mode?: string) => void; onExit: () => void }) {
  return (
    <TrainingFrame title="Training pitch" team={team} onBack={onExit}>
      <div className="mb-2 text-[14px] font-bold" style={{ textShadow: "0 1px 4px #000" }}>Pick a drill, or let the coach pick one.</div>
      {!pays && <div data-drill-no-pay className="mb-2 text-[13px] font-bold text-amber-200" style={{ textShadow: "0 1px 4px #000" }}>{NO_PAY_LINE}</div>}
      <button
        data-drill-random
        onClick={() => onPick(pickRandomDrill(makeRng(seed + 7)).id)}
        className="kib-press mb-3 w-full rounded bg-sky-500 px-4 py-5 text-left text-[20px] font-black uppercase text-white ring-2 ring-sky-200"
      >
        🎲 Random drill
        <div className="text-[12px] font-bold normal-case text-sky-50">One of the ready drills below, picked for you.</div>
      </button>
      <div className="flex flex-col gap-2">
        {DRILLS.filter((d) => d.status !== "hidden").map((d) => d.modes && d.status === "ready" ? (
          // a drill with modes: the row shows them as its buttons (Wembley: Normal / Doubles)
          <div key={d.id} data-drill={d.id} className="w-full rounded bg-[#07140c]/80 px-3 py-3 text-left ring-1 ring-white/25">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[15px] font-black uppercase">{d.name}</span>
              {pays && <span className="shrink-0 text-[12px] font-black text-emerald-300">{drillSkillWord(d.id)} ▲</span>}
            </div>
            <div className="text-[12px] font-bold text-white">{d.blurb}</div>
            <div className="mt-2 flex gap-2">
              {d.modes.map((m) => (
                <button key={m.id} data-drill-mode={m.id} onClick={() => onPick(d.id, m.id)} className="kib-press flex-1 rounded bg-sky-500/80 py-2 text-[13px] font-black uppercase text-white ring-1 ring-sky-200">
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <button
            key={d.id}
            data-drill={d.id}
            disabled={d.status !== "ready"}
            onClick={() => onPick(d.id)}
            className={`kib-press w-full rounded px-3 py-3 text-left ring-1 ${d.status === "ready" ? "bg-[#07140c]/80 ring-white/25" : "bg-[#07140c]/50 opacity-60 ring-white/10"}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[15px] font-black uppercase">{d.name}</span>
              {d.status === "ready" && pays && <span className="shrink-0 text-[12px] font-black text-emerald-300">{drillSkillWord(d.id)} ▲</span>}
              {d.status !== "ready" && <span className="text-[11px] font-black uppercase text-sky-200">Coming next</span>}
            </div>
            <div className="text-[12px] font-bold text-white">{d.blurb}</div>
          </button>
        ))}
      </div>
    </TrainingFrame>
  );
}

/**
 * The training ground's own frame for the picker and a drill's pre-screen (Harry, 3 Dec 2026: "even in the 3D
 * training area, I don't want any area like this to not be full screen"). The same pattern as the story games'
 * components/star/life/ModeFrame.tsx: fixed to the whole phone, the training ground edge to edge behind (its
 * `training-ground` backdrop: sky, tree line, hedge, grass; CSS only, nothing to load), Back and the title laid
 * over the top, the choices laid over the grass. It was a dark page with a list on it.
 */
function TrainingFrame({ title, team, onBack, children }: { title: string; team: number; onBack: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[70] overflow-hidden text-white" style={{ background: PLACE_BACKDROP["training-ground"] }} data-relgame={title} data-training-full>
      <BackPill3D onBack={onBack} />
      <div className="pointer-events-none absolute inset-x-0 top-0 px-3 pb-6 text-right" style={{ paddingTop: "max(14px, env(safe-area-inset-top))", background: "linear-gradient(180deg, rgba(3,7,12,.72), rgba(3,7,12,0))", textShadow: "0 2px 6px #000" }}>
        <div className="text-[18px] font-black uppercase leading-none tracking-wide text-sky-300">{title}</div>
        <div className="mt-1 text-[11px] font-black uppercase tracking-[0.16em]" data-training-team>Team {Math.round(team)}</div>
      </div>
      <div className="absolute inset-x-0 bottom-0 overflow-y-auto px-3" style={{ top: "calc(max(14px, env(safe-area-inset-top)) + 58px)", paddingBottom: "max(14px, env(safe-area-inset-bottom))" }}>
        <div className="mx-auto flex min-h-full w-full max-w-sm flex-col justify-end">{children}</div>
      </div>
    </div>
  );
}

export function CrossbarChallenge({ career, pays = true, onExit, onFinish }: {
  career: CareerState;
  /** false: nothing left this week, it moves no points (lib/star/week.ts drillPays). */
  pays?: boolean;
  onExit: () => void;
  onFinish: (result: Training3DResult) => void;
}) {
  const team = career.relationships.team;
  const seed = career.season * 7919 + career.week * 131;

  // His name, face and five shots: fixed when the challenge starts.
  const mate = useMemo(() => {
    const rng = mulberry32(seed);
    const pool = (career.squad ?? []).filter((p) => p.position !== "GK");
    const p = pool.length ? pool[Math.floor(rng() * pool.length)] : null;
    const id = p?.id ?? "mate";
    return {
      name: p ? surnameOf(p.name) : "Team-mate",
      id,
      face: p?.imageUrl ?? fakeFaceFor(id),
      overall: p?.overall ?? 65,
      shots: rollMateShots(p?.overall, rng),
      skin: SKINS[Math.floor(rng() * SKINS.length)],
      hair: HAIRS[Math.floor(rng() * HAIRS.length)],
    };
  }, [seed, career.squad]);

  const [round, setRound] = useState(0);
  const [step, setStep] = useState<Step>("you-aim");
  const [yourScore, setYourScore] = useState(0);
  const [hisScore, setHisScore] = useState(0);
  const [marks, setMarks] = useState<{ you: (boolean | null)[]; him: (boolean | null)[] }>({ you: [], him: [] });
  const [flash, setFlash] = useState<{ text: string; good: boolean } | null>(null);
  const [result, setResult] = useState<Training3DResult | null>(null);
  const [three, setThree] = useState<"loading" | "ready" | "off">("loading");
  const [retry3d, setRetry3d] = useState(0);
  // how the shots are watched: first person | over the shoulder | wide (lib/star/three3d/drillView.ts); the aim is the match engine's own pitch
  const [view, setView] = useDrillView("crossbar", ALL_DRILL_VIEWS);
  const viewRef = useRef(view);
  viewRef.current = view;
  useEffect(() => { ctrl.current?.setView(view); }, [view, three]);

  const holder = useRef<HTMLDivElement>(null);
  const ctrl = useRef<TrainingController | null>(null);
  const stepRef = useRef<Step>("you-aim");
  stepRef.current = step;
  const barRef = useRef(false);
  const postRef = useRef(false);
  const timers = useRef<number[]>([]);
  const later = (f: () => void, ms: number) => { timers.current.push(window.setTimeout(f, ms)); };
  useEffect(() => () => { timers.current.forEach((t) => clearTimeout(t)); }, []);
  /** On the 3D scene's own clock when it's there (a slow phone then keeps the
   *  celebration behind the ball); the wall's when the 3D is off. */
  const sceneLater = (f: () => void, ms: number) => { const c = ctrl.current; if (c) c.after(ms / 1000, f); else later(f, ms); };

  // ── The 3D pitch ──
  // The phone can take the 3D away (3D places audit P2, 28 Nov 2026): rebuilt silently (Low after
  // the first), up to autoHeal.ts AUTO_REBUILDS times a minute; only then "Tap to reload 3D".
  // What waited on the old scene's clock carries on by the wall's, so the challenge never sticks.
  const heal = useRef(newHealState());
  const [restarts3d, setRestarts3d] = useState(0);
  useEffect(() => {
    let dead = false;
    const el = holder.current;
    if (!el) return;
    const lost = () => {
      const pend = ctrl.current?.takePending() ?? [];
      ctrl.current?.dispose(); ctrl.current = null;
      pend.forEach((f) => later(f, 600));
      if (afterLoss(heal.current, Date.now()) === "rebuild") {
        setThree("loading");
        void import("@/lib/star/three3d/perf").then((m) => { if (!dead) { m.dropSharedRenderer(); el.replaceChildren(); setRestarts3d((n) => n + 1); } });
      } else setThree("off");
    };
    (async () => {
      try {
        const fitted = await faceFrom(mate.face);
        if (dead) return;
        const { createTrainingScene } = await import("@/lib/star/training3d/scene");
        if (dead) return; // left while its code downloaded: build nothing
        const kit = kitsOf(career.player.club).home;
        const c = await createTrainingScene(el, {
          // a training top: the club's colour, with the trim for the shorts
          kit: { shirt: kit.shirt, trim: kit.trim },
          you: {
            skin: skinToneHex(career.player.skinTone),
            hair: hairColourHex(career.player.hairColour),
            hairStyle: resolveHairStyle(career.player.hairStyle),
          },
          mate: { skin: fitted?.skin ?? mate.skin, hair: mate.hair, hairStyle: "short", face: fitted?.face ?? null },
        }, {
          ...(restarts3d > 0 ? { quality: "low" as const } : {}),
          view: viewRef.current,
          isDead: () => dead,
          onContextLost: () => { if (dead) return; console.error("3D training pitch: the phone took the 3D away"); lost(); },
        });
        if (dead) { c.dispose(); return; }
        ctrl.current = c;
        c.setShooter("you");
        c.setActive(stepRef.current !== "you-aim" && stepRef.current !== "done");
        setThree("ready");
      } catch (e) {
        if (dead) return; // closed mid-load (three3d/perf.ts isAbandonedScene)
        console.error("3D training pitch failed to load", e);
        lost();
      }
    })();
    return () => { dead = true; ctrl.current?.dispose(); ctrl.current = null; };
    // built once per visit (again after a lost 3D, and on "Tap to reload 3D")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retry3d, restarts3d]);
  // still loading after 20 s (a slow phone, a stuck download): offer the reload rather than "Loading…" for ever
  const [slow3d, setSlow3d] = useState(false);
  useEffect(() => {
    if (three !== "loading") { setSlow3d(false); return; }
    const t = window.setTimeout(() => setSlow3d(true), 20000);
    return () => clearTimeout(t);
  }, [three, retry3d]);

  // While you aim, the engine's own pitch is on screen and the 3D rests.
  useEffect(() => { ctrl.current?.setActive(step !== "you-aim" && step !== "done"); }, [step]);

  const showFlash = (text: string, good: boolean, ms = 1300) => { setFlash({ text, good }); later(() => setFlash(null), ms); };

  const finish = useCallback((you: number, him: number) => {
    const r = crossbarReward(you, him, team, Math.random());
    const w = crossbarWinner(you, him);
    const line = w === "level" ? `Level at ${you}-${him} with ${mate.name}. Honours even.` : w === "you" ? `You beat ${mate.name} ${you}-${him}.` : `${mate.name} beat you ${him}-${you}.`;
    const res = withTraining(career, "crossbar", { ...r, line, you, him, mate: mate.name }, pays);
    setResult(pays ? res : unpaid(res));
    setStep("done");
  }, [team, mate.name, pays]);

  // ── His turn (the cut-scene) ──
  const hisTurn = useCallback((r: number, you: number, him: number) => {
    setStep("mate");
    const shot: MateShot = mate.shots[r];
    const c = ctrl.current;
    const after = () => {
      const total = him + (shot.hit ? 1 : 0);
      setHisScore(total);
      setMarks((m) => ({ ...m, him: [...m.him, shot.hit] }));
      setStep("mate-after");
      if (shot.hit) { c?.play("mate", "celebrate"); showFlash(`${mate.name.toUpperCase()} HITS THE BAR!`, false); }
      else c?.play("mate", "frustrated");
      if (!shot.hit) showFlash(shot.miss === "post" ? "Off the post — doesn't count" : shot.miss === "under" ? "Under it — into the net" : shot.miss === "over" ? "Over the bar" : "Wide", true);
      sceneLater(() => {
        c?.play("mate", "watch");
        if (r + 1 >= CROSSBAR_SHOTS) finish(you, total);
        else { c?.resetBall(); c?.setShooter("you"); c?.setCamera("behind"); setRound(r + 1); setStep("you-aim"); }
      }, 2100);
    };
    if (!c) { later(after, 600); return; }
    c.setShooter("mate");
    c.play("you", "watch");
    c.playMateShot(shot, after);
  }, [mate, finish]);

  // ── Your turn (the real engine) ──
  const openOn = useCallback((): Scenario => {
    const setup = buildStrike("power", 1, round, mulberry32(seed + round * 17), { trainingLevel: 1, power: career.skills.power });
    const sc = setup.scenario;
    sc.ball = { x: CROSSBAR_SPOT.x, y: CROSSBAR_SPOT.y };
    sc.player = { x: CROSSBAR_SPOT.x, y: CROSSBAR_SPOT.y + 0.8 };
    sc.defenders = [];
    // the woodwork challenge's close camera on the goal
    const h = Math.max(22, sc.ball.y + 10);
    const w = h * (5 / 8);
    const cx = Math.max(w / 2, Math.min(PITCH_W - w / 2, sc.ball.x));
    sc.viewport = { x1: cx - w / 2, x2: cx + w / 2, y1: FRAME_TOP_FOR_GOAL, y2: FRAME_TOP_FOR_GOAL + h };
    barRef.current = false;
    postRef.current = false;
    return sc;
  }, [round, seed, career.skills.power]);

  const onBallStep = useCallback((b: { x: number; y: number; z: number }) => {
    if (stepRef.current === "you-aim") {
      // struck: the 3D pitch takes over the picture
      stepRef.current = "you-flight";
      setStep("you-flight");
      ctrl.current?.resetBall();
      ctrl.current?.play("you", "kick");
      // the 3D kick has a run-up: cut to the goal just after his foot meets the ball
      sceneLater(() => ctrl.current?.setCamera("goal"), ((ctrl.current?.kickDelayS ?? KICK_DELAY_S) + 0.2) * 1000);
    }
    ctrl.current?.feedEngineBall(b);
    if (!barRef.current && touchingBar(b)) barRef.current = true;
    if (!postRef.current && touchingPost(b)) postRef.current = true;
  }, []);

  const onChanceResolved = useCallback((_info: ChanceResolved) => {
    if (stepRef.current === "you-after") return;
    const hit = barRef.current;
    const total = yourScore + (hit ? 1 : 0);
    stepRef.current = "you-after";
    setStep("you-after");
    // the 3D ball runs behind the engine's (the run-up): say it as it gets there
    const lag = (ctrl.current?.kickDelayS ?? KICK_DELAY_S) * 1000;
    sceneLater(() => {
      setYourScore(total);
      setMarks((m) => ({ ...m, you: [...m.you, hit] }));
      if (hit) { ctrl.current?.play("you", "celebrate"); showFlash("CROSSBAR!", true); }
      else { ctrl.current?.play("you", "frustrated"); showFlash(postRef.current ? "Off the post — doesn't count" : "Missed the bar", false); }
    }, lag + 250);
    sceneLater(() => { ctrl.current?.play("you", "watch"); hisTurn(round, total, hisScore); }, lag + 2700);
  }, [yourScore, hisScore, round, hisTurn]);

  const w = useRealMatchWidth();
  const show3d = three === "ready" && step !== "you-aim" && step !== "done";
  const engineOn = step === "you-aim" || step === "you-flight" || step === "you-after";

  return (
    // Full screen (Harry, 28 Nov 2026: "for the 3D training areas, make it FULL SCREEN"): the 2D aim and
    // the 3D replay fill the phone; the score strips and the round are laid over the top.
    <div className="fixed inset-0 z-[70] overflow-hidden bg-[#0b1220] text-white" data-relgame="Crossbar challenge" data-crossbar-full>
      <BackPill3D onBack={onExit} />
      {/* the camera for the shots in the air (under the score strips, clear of them) */}
      {three === "ready" && !result && <DrillViewButton view={view} views={ALL_DRILL_VIEWS} onChange={setView} style={{ top: "calc(max(12px, env(safe-area-inset-top)) + 150px)" }} />}
      <div className="absolute inset-0 flex flex-col items-center justify-end" data-training3d-step={step}>
        {engineOn && !result ? (
          <EngineFeature
            key={round}
            openOn={openOn}
            onChanceResolved={onChanceResolved}
            onBallStep={onBallStep}
            skills={{ power: career.skills.power, technique: career.skills.technique }}
            keeperStrength={0}
            seed={seed + round}
            scene={{ ...DRILL_SCENE.power, keeper: false, ownFrame: true }}
          />
        ) : (
          <div style={{ width: w, maxWidth: "100%", height: "100%" }} />
        )}
        {/* The 3D pitch: over the engine's from the strike on; never takes a tap. */}
        <div
          ref={holder}
          data-training3d={three}
          className="pointer-events-none absolute inset-0 z-40 overflow-hidden transition-opacity duration-300"
          style={{ opacity: show3d ? 1 : 0 }}
        />
        {/* the loading screen: the coach's drill board (components/star/loading); while you aim, the 2D pitch is the screen */}
        <LoadingCurtain section="training" box loading={three === "loading" && step !== "you-aim"} ctx={{ drill: { name: "Crossbar Challenge" }, shirt: kitsOf(career.player.club, career.clubKits?.[career.player.club]).home.shirt }} />
        {flash && (
          <div className="pointer-events-none absolute inset-x-0 top-[30%] z-50 px-2 text-center text-[24px] font-black uppercase leading-tight" style={{ color: flash.good ? "#fde047" : "#fff", textShadow: "0 2px 8px #000" }}>
            {flash.text}
          </div>
        )}
      </div>
      {/* the score, laid over the top (clear of Back) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[60] px-3 pb-6" style={{ paddingTop: 56, background: "linear-gradient(180deg, rgba(3,7,12,.8), rgba(3,7,12,0))" }}>
        <div className="mb-1 text-[13px] font-bold" style={{ textShadow: "0 1px 4px #000" }}>Hit the crossbar. Five shots each. A post doesn&apos;t count.</div>
        <div className="mb-1 grid grid-cols-2 gap-1 text-center" data-crossbar-score>
          <Strip name="You" score={yourScore} marks={marks.you} active={engineOn && !result} />
          <Strip name={mate.name} face={<DrawnFace id={mate.id} src={mate.face} club={career.player.club} className="h-[28px] w-[28px] shrink-0 rounded-full" />} score={hisScore} marks={marks.him} active={(step === "mate" || step === "mate-after") && !result} />
        </div>
        <div className="text-center text-[12px] font-black uppercase tracking-wide text-sky-200" style={{ textShadow: "0 1px 4px #000" }}>
          {result ? "Full time" : `Round ${Math.min(round + 1, CROSSBAR_SHOTS)} of ${CROSSBAR_SHOTS} · ${engineOn ? "your shot" : `${mate.name}'s shot`}`}
        </div>
      </div>
      {(three === "off" || (three === "loading" && slow3d)) && (
        <div className="absolute inset-x-0 bottom-3 z-[60] text-center">
          {three === "off" && <div className="mb-1 text-[12px] font-bold text-amber-200">This phone can&apos;t show the 3D pitch — the game still plays.</div>}
          <Reload3dPill floating={false} onReload={() => { healReset(heal.current); setThree("loading"); setSlow3d(false); setRetry3d((n) => n + 1); }} />
        </div>
      )}
      {result && (
        <div className="absolute inset-0 z-[80] flex flex-col justify-end bg-black/40 px-3" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
          <ResultPanel result={result} who="Team" current={team} onContinue={() => onFinish(result)} />
        </div>
      )}
    </div>
  );
}

function Strip({ name, score, marks, face, active }: { name: string; score: number; marks: (boolean | null)[]; face?: React.ReactNode; active: boolean }) {
  return (
    <div className={`px-2 py-1.5 ${active ? "bg-sky-500/25 ring-1 ring-sky-300" : "bg-white/10"}`} style={{ borderRadius: 4 }}>
      <div className="flex items-center gap-2">
        {face ??  <div className="grid h-[28px] w-[28px] place-items-center text-[18px]">⭐</div>}
        <div className="min-w-0 flex-1 truncate text-left text-[12px] font-black uppercase">{name}</div>
        <div className="text-[22px] font-black leading-none">{score}</div>
      </div>
      <div className="mt-1 flex justify-center gap-1">
        {Array.from({ length: CROSSBAR_SHOTS }, (_, i) => {
          const m = marks[i];
          return <span key={i} className="h-[10px] w-[10px] rounded-full" style={{ background: m === undefined ? "rgba(255,255,255,0.18)" : m ? "#fde047" : "#ef4444" }} />;
        })}
      </div>
    </div>
  );
}
