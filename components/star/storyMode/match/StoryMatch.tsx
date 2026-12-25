"use client";

/**
 * A STORY MATCH: a few kicks out of ninety minutes, each one a picture and a line of the story.
 *
 *   kick-off card → a kick → what came of it → a cut → the next kick → … → the final score → onDone(results)
 *
 * Football is the real match (EngineFeature, RUL-ENG-002) in its 3D view. This file only decides which picture it is
 * handed, whose foot it is, and what is written over it:
 *   lib/star/storyMode/match/moments.ts   each kick: its picture, its people, its words
 *   lib/star/storyMode/match/foot.ts      what each foot does to your thumb
 *   lib/star/storyMode/match/score.ts     the score, which never argues with the script
 *   lib/star/storyMode/match/teams.ts     who plays whom, where, in what light
 *   ./frameTap.tsx                        looks at each frame and dresses it (shirts, faces, people watching)
 *   ./finger.ts                           sits between your thumb and the match
 *
 * Nobody can fail here. Once a match, after a miss, you may go again; the story goes on either way.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Match3DLayer from "@/components/star/Match3DLayer";
import { EngineFeature } from "@/components/star/EnginePlay";
import type { ChanceResolved, Scenario } from "@/lib/star/canvasEngine";
import type { EngineFrame, EngineFrameFigure } from "@/lib/star/engineFrame";
import type { ScenePicture } from "@/lib/star/scenePicture";
import { MATCH_VIEW_3D_KEY, matchView3d, matchView3dStored, setMatchView3d } from "@/lib/star/matchView3d";
import { setMssFlags } from "@/lib/star/style3d/mss/flags";
import { resetMssHud } from "@/lib/star/style3d/mss/hud";
import { kickThump } from "@/lib/star/style3d/mss/impact";
import { activeFoot, setActiveFoot } from "@/lib/star/kickFoot";
import { setToonYou, toonYou } from "@/lib/star/style3d/toon/bodies";
import { POST_L, POST_R } from "@/lib/star/pitch";
import type { FlagValue, StoryMatch as Match, StoryMoment } from "@/lib/star/storyMode/types";
import { footFor, sideOf, sweetTurn, type Foot, type Side as FootSide } from "@/lib/star/storyMode/match/foot";
import { cameraGround, setStoryGround } from "@/lib/star/storyMode/match/ground";
import { planFor } from "@/lib/star/storyMode/match/moments";
import { CAST, setStoryYou, viewAsksWho, type CastId } from "@/lib/star/storyMode/match/people";
import { extraSid, loadPictures, namesOf, pictureFor } from "@/lib/star/storyMode/match/pictures";
import { boardAfterKick, boardAt, NOT_COUNTED, type Kick, type Score } from "@/lib/star/storyMode/match/score";
import { numberOf, setupFor } from "@/lib/star/storyMode/match/teams";
import { Boots, CutCard, EndCard, KickOffCard, ScoreBoard } from "./Cards";
import { attachFinger, letItGo, type Finger } from "./finger";
import { FrameTap, type Picture, type Tap } from "./frameTap";
import { hush, isSmall, react, unhush, warm, weather } from "./sounds";
import "./storyMatch.css";

export interface StoryMatchProps {
  match: Match;
  /** What the story remembers so far (the score of a later match can depend on an earlier one). */
  flags?: Record<string, FlagValue>;
  /** By moment id: did it go in, or get to him? */
  onDone: (results: Record<string, boolean>) => void;
  /** The test page only: play this one kick, then stop on it. */
  only?: string;
}

type Stage = "card" | "live" | "after" | "cut" | "end";
interface View {
  stage: Stage;
  i: number;
  score: Score;
  /** The line under the picture after a kick. */
  line?: string;
  won?: boolean;
  /** Go again, or carry on? */
  ask?: boolean;
  /** On the cut, or under the final score. */
  said?: string;
}

const CARD_MS = 2000, CUT_MS = 560, CUT_SAID_MS = 2100, WHO_MS = 1500, END_MS = 3200;
const NO_FLAGS: Record<string, FlagValue> = {};
const whoOf = (q: StoryMoment): CastId => (q.as === "marv" ? "marv" : q.as === "ellis" ? "ellis" : "jamie");
/** What a result means, whoever finished it. */
const isIn = (r: ChanceResolved) => r.outcome === "goal" || r.outcome === "rebound";

export default function StoryMatch({ match, flags = NO_FLAGS, onDone, only }: StoryMatchProps) {
  const setup = setupFor(match.id);
  const moments = useMemo(() => (only ? match.moments.filter((q) => q.id === only) : match.moments), [match, only]);
  const small = isSmall(setup.ground);
  const firstBoard = useMemo(() => boardAt(match, {}, moments[0]?.id ?? null, flags), [match, moments, flags]);

  const [view, setView] = useState<View>({ stage: "card", i: 0, score: firstBoard.score });
  const [picture, setPicture] = useState<Picture>("loading");
  const [open, setOpen] = useState(false);
  const [mount, setMount] = useState(0);
  const [side, setSide] = useState<FootSide>(moments[0] ? sideOf(moments[0]) : "right");
  const [pulling, setPulling] = useState(false);
  const [phase, setPhase] = useState("aim");
  const [asked, setAsked] = useState(false);

  const box = useRef<HTMLDivElement>(null);
  const at = useRef(0);
  const kicks = useRef<Record<string, Kick>>({});
  /** A result has come in since the last picture was handed over. */
  const settled = useRef(false);
  /** After a miss with a go left: what you chose. */
  const choice = useRef<null | "ask" | "again" | "on">(null);
  /** The same picture is up again under the question. */
  const redealt = useRef(false);
  /** This picture is being thrown away: its result counts for nothing. */
  const skipping = useRef(false);
  const goAgainLeft = useRef(true);
  const served = useRef(0);
  const viewRef = useRef(view); viewRef.current = view;
  const sideRef = useRef(side); sideRef.current = side;
  const doneRef = useRef(onDone); doneRef.current = onDone;
  const finished = useRef(false);
  const lastFrame = useRef<EngineFrame | null>(null);
  const finger = useRef<Finger | null>(null);
  const strikeT = useRef(-1);
  const crossed = useRef<{ x: number; z: number } | null>(null);
  const lastBall = useRef<{ x: number; y: number; z: number } | null>(null);
  const timer = useRef<number | null>(null);

  const q = moments[Math.min(view.i, moments.length - 1)] as StoryMoment | undefined;
  const who: CastId = q ? whoOf(q) : "jamie";
  const you = numberOf(q?.as ?? "you", match.id, match.number);
  const either = q?.kind === "either" && planFor(match.id, q.id).finish === undefined;

  // ── what the match is asked to play with: one object each, changed in place as each picture is handed over ──
  const scene = useRef<ScenePicture>({ banners: false });
  const skills = useRef({ power: 68, technique: 72 });
  const footOf = useCallback((i: number, s?: FootSide): Foot => { const m = moments[i]; return footFor(m.as, s ?? sideOf(m), m.hard); }, [moments]);
  const foot = useRef<Foot | null>(null);

  const setUp = useCallback((i: number) => {
    const m = moments[i];
    if (!m) return;
    const plan = planFor(match.id, m.id), s = sideOf(m), f = footOf(i, s), w = whoOf(m);
    foot.current = f;
    skills.current.power = f.skills.power; skills.current.technique = f.skills.technique;
    scene.current.banners = false;
    scene.current.keeper = plan.keeper === "off" ? false : undefined;
    setActiveFoot(s);
    setStoryYou({ key: w, number: numberOf(m.as, match.id, match.number) });
    setToonYou({ ...CAST[w].look, name: CAST[w].last.toUpperCase(), hairLook: undefined });
  }, [moments, match, footOf]);
  // before the first picture is asked for (the match asks while it mounts)
  const first = useRef(false);
  if (!first.current && moments.length) { first.current = true; foot.current = footOf(0); skills.current = { ...foot.current.skills }; scene.current.keeper = planFor(match.id, moments[0].id).keeper === "off" ? false : undefined; }

  const later = useCallback((ms: number, fn: () => void) => { if (timer.current !== null) window.clearTimeout(timer.current); timer.current = window.setTimeout(() => { timer.current = null; fn(); }, ms); }, []);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const out: Record<string, boolean> = {};
    for (const m of moments) out[m.id] = !!kicks.current[m.id]?.ok;
    doneRef.current(out);
  }, [moments]);

  /** On from kick `i`: the cut to the next one, or the end. */
  const moveOn = useCallback(() => {
    const i = at.current, n = i + 1;
    if (n >= moments.length) {
      const b = boardAt(match, kicks.current, null, flags);
      if (!setup.end || only) { finish(); return; }
      setView({ stage: "end", i, score: b.score, said: b.said });
      return;
    }
    const b = boardAt(match, kicks.current, moments[n].id, flags);
    at.current = n;
    setUp(n);
    setSide(sideOf(moments[n]));
    setView({ stage: "cut", i: n, score: b.score, said: b.said });
  }, [moments, match, flags, setup.end, only, finish, setUp]);

  // ── the match asks for a picture: at the start, and a second or two after every result ──
  const openOn = useCallback((): Scenario => {
    if (small) hush(60); // its whistle
    if (settled.current) {
      settled.current = false;
      crossed.current = null; lastBall.current = null; strikeT.current = -1;
      if (skipping.current) skipping.current = false;
      else if (choice.current === "ask") redealt.current = true;
      else if (choice.current === "again") { choice.current = null; setUp(at.current); setView((v) => ({ ...v, stage: "live", ask: false, line: undefined })); }
      else moveOn();
    }
    served.current++;
    const m = moments[Math.min(at.current, moments.length - 1)];
    const sc = pictureFor(match.id, m.id)!;
    sc.keeperStrength = foot.current?.keeper ?? 60;
    return sc;
  }, [moments, match.id, small, moveOn, setUp]);

  /** Did the ball go in at the number? (the cage) */
  const onNumber = useCallback((n: number): boolean => {
    const c = crossed.current;
    if (!c) return false;
    const w = (POST_R - POST_L) / 3, col = (n - 1) % 3, top = n <= 3, x0 = POST_L + col * w, grace = 0.4;
    return c.x > x0 - grace && c.x < x0 + w + grace && (top ? c.z > 1.22 - grace && c.z < 2.44 + 0.1 : c.z < 1.22 + grace);
  }, []);
  const onBallStep = useCallback((b: { x: number; y: number; z: number }) => {
    const p = lastBall.current;
    if (p && p.y > 0 && b.y <= 0 && !crossed.current) { const k = p.y / (p.y - b.y); crossed.current = { x: p.x + (b.x - p.x) * k, z: p.z + (b.z - p.z) * k }; }
    lastBall.current = { x: b.x, y: b.y, z: b.z };
  }, []);

  const onChanceResolved = useCallback((r: ChanceResolved) => {
    const m = moments[at.current];
    if (small) hush();
    settled.current = true;
    if (!m || skipping.current || r.outcome === "touchOn") return;
    const plan = planFor(match.id, m.id), key = `${match.id}.${m.id}`;
    const goal = isIn(r), ok = m.kind === "pass" ? goal || r.outcome === "delivered" || r.teammateShot : plan.number ? onNumber(plan.number) : goal;
    const kick: Kick = { ok, goal: goal || (plan.number ? ok : false) };
    const first = !(m.id in kicks.current);
    kicks.current[m.id] = kick;
    const x = r.ball?.x ?? crossed.current?.x ?? 34, z = crossed.current?.z ?? r.ball?.z ?? 0;
    const over = r.outcome === "over" || (z > 2.5 && x > POST_L - 3 && x < POST_R + 3 && !goal), saved = r.outcome === "saved" || r.outcome === "caught" || r.outcome === "tipped";
    const good = m.kind === "pass" ? ok && (goal || plan.finish === 0) : ok;
    const line = good ? plan.good : m.kind === "pass" && ok ? plan.got ?? plan.bad : over && plan.over ? plan.over : saved && plan.saved ? plan.saved : r.teammateShot && plan.got ? plan.got : plan.bad;
    const counts = !NOT_COUNTED.has(key);
    react(setup.ground, good ? (m.kind === "pass" && !goal ? "pass" : "goal") : r.outcome === "post" ? "post" : saved ? "saved" : "miss", counts);
    if (good) buzz(goal ? [18, 40, 28] : 14);
    const ask = !good && !only && goAgainLeft.current;
    choice.current = ask ? "ask" : null; redealt.current = false;
    setView((v) => ({ ...v, stage: "after", line, won: good, ask, score: boardAfterKick(v.score, kick, counts) }));
    void first;
  }, [moments, match.id, small, setup.ground, only, onNumber]);

  const again = useCallback(() => {
    if (choice.current !== "ask") return;
    goAgainLeft.current = false;
    if (redealt.current) { choice.current = null; redealt.current = false; setUp(at.current); setView((v) => ({ ...v, stage: "live", ask: false, line: undefined })); }
    else { choice.current = "again"; setView((v) => ({ ...v, ask: false })); }
  }, [setUp]);
  const carryOn = useCallback(() => {
    if (choice.current !== "ask") return;
    const up = redealt.current;
    choice.current = null; redealt.current = false;
    setView((v) => ({ ...v, ask: false }));
    if (!up) return; // the match has not asked yet: it will, and gets the next one
    const last = at.current + 1 >= moments.length;
    moveOn();
    if (last) return;
    // the same picture is already back up: let it go, unseen behind the cut, and the match asks for the next
    skipping.current = true;
    const n = served.current, c = tap.current.canvas, f = lastFrame.current;
    if (c && f?.ball) { const r = c.getBoundingClientRect(), v = f.cam.viewport; letItGo(c, { x: r.left + ((f.ball.x - v.x1) / (v.x2 - v.x1)) * r.width, y: r.top + ((f.ball.y - v.y1) / (v.y2 - v.y1)) * r.height }); }
    window.setTimeout(() => { if (served.current === n && !finished.current) { skipping.current = false; settled.current = false; setMount((k) => k + 1); } }, 2600);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moments.length, moveOn]);

  // ── the frame: looked at, then dressed ──
  const tap = useRef<Tap>(null as unknown as Tap);
  if (!tap.current) tap.current = { seen: () => {}, dress: (f) => f, rate: () => undefined, canvas: null };
  tap.current.seen = (f) => {
    const was = lastFrame.current?.phase;
    lastFrame.current = f;
    finger.current?.tick();
    if (f.phase === was) return;
    setPhase(f.phase);
    if (f.phase === "flight") {
      strikeT.current = f.t;
      const best = (foot.current?.sweet ?? 0) > 0.5;
      buzz(best ? [40, 30, 90] : 12);
      if (best) { kickThump(1); window.setTimeout(() => kickThump(0.8), 90); }
    }
  };
  tap.current.rate = () => {
    if ((foot.current?.sweet ?? 0) <= 0.5 || strikeT.current < 0) return undefined;
    const t = (lastFrame.current?.t ?? 0) - strikeT.current; // Marv's left: one long beat, then it goes
    return t < 0.5 ? 0.22 : t < 0.8 ? 0.22 + ((t - 0.5) / 0.3) * 0.68 : 0.9;
  };
  tap.current.dress = (f) => {
    const m = moments[at.current];
    if (!m) return f;
    const plan = planFor(match.id, m.id), names = namesOf(plan);
    const other = setup.board === "duel" && m.as === "marv";
    const us = other ? setup.them : setup.us, them = other ? setup.us : setup.them;
    const figures: EngineFrameFigure[] = f.figures.map((g) => ({ ...g, shirt: g.team === "us" ? us.shirt : them.shirt, shorts: g.team === "us" ? us.shorts : them.shorts, sid: names[g.sid] ?? g.sid }));
    (plan.extras ?? []).forEach((e, i) => { const k = e.side === "us" ? us : them; figures.push({ sid: extraSid(e, i), x: e.x, y: e.y, shirt: k.shirt, shorts: k.shorts, team: e.side, kick: false, kickFoot: 1, drawn: true }); });
    const gk = plan.keeperKit ?? them.keeper;
    // the run he is making, drawn on the grass while you aim
    const runs = f.phase === "aim" ? (plan.mates ?? []).flatMap((r, i) => { const g = f.figures.find((x) => x.sid === `run${i}`); return r.go && g ? [{ from: { x: g.x, y: g.y }, to: { x: r.go[0], y: r.go[1] } }] : []; }) : [];
    return {
      ...f, figures,
      keeper: f.keeper && { ...f.keeper, shirt: gk.shirt, shorts: gk.shorts },
      ...(runs.length ? { orders: { pickable: [], runs, relay: null, drag: null } } : {}),
    };
  };

  // ── while it is open ──
  useEffect(() => {
    let dead = false;
    const had = matchView3dStored(), prev = matchView3d(), me = toonYou(), kicker = activeFoot();
    document.documentElement.setAttribute("data-story-match", "");
    setMatchView3d("on");
    setStoryGround(setup.ground === "small" || setup.ground === "national" ? null : { id: setup.ground, rain: !!setup.rain, grey: !!setup.grey, gold: setup.tod === "golden", night: setup.tod === "night" });
    setMssFlags({ impactFx: true, flightSlow: true, aimHud: true, keeperFx: true, celebCam: !small || setup.ground === "rec", goal: !small, weather: setup.rain ? "rain" : "clear", kickScreen: window.innerHeight > window.innerWidth * 1.2 });
    warm(["crowd-cheer-small", "match-pass", "keeper-save", "kick-hard", "kick-soft", "goal-net", "crowd-groan"]);
    void loadPictures().then(() => { if (dead) return; if (moments.length) setUp(0); setOpen(true); });
    return () => {
      dead = true;
      if (timer.current !== null) window.clearTimeout(timer.current);
      document.documentElement.removeAttribute("data-story-match");
      setMssFlags(null); resetMssHud(); setStoryGround(null); setStoryYou(null); setActiveFoot(kicker); setToonYou({ ...me }); unhush();
      setMatchView3d(prev);
      if (!had) { try { localStorage.removeItem(MATCH_VIEW_3D_KEY); } catch { /* private window */ } }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (!moments.length) finish(); }, [moments.length, finish]);

  // the foot between your thumb and the match
  useEffect(() => {
    if (!open || !box.current) return;
    const f = attachFinger(box.current, () => tap.current.canvas, {
      foot: () => (viewRef.current.stage === "live" ? foot.current : null),
      phase: () => lastFrame.current?.phase ?? "",
      lean: () => { const a = lastFrame.current?.aim, k = foot.current, b = lastFrame.current?.ball; if (!a || !k || !b || !k.sweet) return 0; return leanTo(lean, sweetTurn(k, b, { x: a.to.x - a.from.x, y: a.to.y - a.from.y }, [POST_L, POST_R])); },
      onHold: (h) => { lean.deg = 0; setPulling(h); },
    });
    finger.current = f;
    return () => { f.detach(); finger.current = null; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const lean = useRef({ deg: 0 }).current;

  // rain on your hood, wind over an open field: from the first tap
  useEffect(() => {
    if (!small || setup.ground === "cage") return;
    let off: (() => void) | null = null;
    const go = () => { if (!off) off = weather(setup.rain ? "rain" : "wind", setup.rain ? 0.05 : 0.07); };
    window.addEventListener("pointerdown", go, { once: true });
    go();
    return () => { window.removeEventListener("pointerdown", go); off?.(); };
  }, [small, setup.ground, setup.rain]);

  // which foot: yours to choose, on the ones where the script says so
  const pick = useCallback((s: FootSide) => {
    setSide(s); setActiveFoot(s);
    const f = footOf(at.current, s);
    foot.current = f; skills.current.power = f.skills.power; skills.current.technique = f.skills.technique;
  }, [footOf]);

  // ── the clock of the cards ──
  const built = picture !== "loading";
  const newPerson = view.stage === "cut" && view.i > 0 && moments[view.i - 1] && moments[view.i - 1].as !== q?.as;
  const [cardUp, setCardUp] = useState(false); // its two seconds are over, or it was tapped
  useEffect(() => { if (view.stage !== "card") return; const t = window.setTimeout(() => setCardUp(true), CARD_MS); return () => window.clearTimeout(t); }, [view.stage]);
  useEffect(() => { if (view.stage === "card" && cardUp && open && built) setView((v) => ({ ...v, stage: "live" })); }, [view.stage, cardUp, open, built]);
  const [cutUp, setCutUp] = useState(false);
  useEffect(() => {
    if (view.stage !== "cut") { setCutUp(false); return; }
    const t = window.setTimeout(() => setCutUp(true), newPerson ? WHO_MS : view.said ? CUT_SAID_MS : CUT_MS);
    return () => window.clearTimeout(t);
  }, [view.stage, view.i, view.said, newPerson]);
  // the cut lifts when its time is up, the 3D is there, and the match has the next picture on
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (view.stage !== "cut" || !cutUp) return;
    if (!built || skipping.current) { const t = window.setTimeout(() => setTick((n) => n + 1), 80); return () => window.clearTimeout(t); }
    setView((v) => ({ ...v, stage: "live", said: undefined }));
  }, [view.stage, cutUp, built, tick]);
  useEffect(() => { if (view.stage === "end") later(END_MS, finish); }, [view.stage, later, finish]);
  // the last kick has been taken and the match never asks again: the story still goes on
  useEffect(() => {
    if (view.stage !== "after" || view.ask) return;
    const t = window.setTimeout(() => { if (viewRef.current === view && settled.current) { settled.current = false; choice.current = null; if (at.current + 1 < moments.length) { moveOn(); setMount((k) => k + 1); } else moveOn(); } }, 11000);
    return () => window.clearTimeout(t);
  }, [view, moments.length, moveOn]);
  // the question waits a beat, so nobody answers it by accident
  useEffect(() => { if (!view.ask) { setAsked(false); return; } const t = window.setTimeout(() => setAsked(true), 550); return () => window.clearTimeout(t); }, [view.ask]);

  if (!q) return <div className="sm" data-story-match-root />;

  const live = view.stage === "live", aim = phase === "aim", plan = planFor(match.id, q.id), man = CAST[who];
  const marks = moments.map((m, i): "in" | "out" | null => (kicks.current[m.id] && (i < view.i || view.stage === "after" || view.stage === "end") ? (kicks.current[m.id].ok ? "in" : "out") : null));
  const layer = viewAsksWho() ? "one" : who;
  return (
    <div className="sm" data-story-match-root data-match={match.id} data-moment={q.id} data-stage={view.stage} data-phase={phase} data-picture={picture} data-as={q.as}>
      <div className="sm-game" ref={box} data-story-match="">
        {open ? (
          <Match3DLayer key={`${layer}-${mount}`} tod={setup.tod} ground={cameraGround(setup.ground)}>
            <FrameTap tap={tap} onPicture={setPicture}>
              <EngineFeature openOn={openOn} onChanceResolved={onChanceResolved} onBallStep={onBallStep} skills={skills.current} setPieceSkill={foot.current?.skills.technique}
                keeperStrength={foot.current?.keeper ?? 60} scene={scene.current} career={null} seed={11 + view.i}
                pressure={q.kind === "either" ? (side === "right" ? plan.press ?? 0 : 0) : plan.press ?? 0} />
            </FrameTap>
          </Match3DLayer>
        ) : null}
      </div>
      <div className="sm-top"><ScoreBoard us={setup.us} them={setup.them} score={view.score} minute={q.minute} board={setup.board} marks={marks} name={you ? `${man.last} ${you}` : man.first} /></div>
      <div className="sm-foot" data-show={live && aim && !pulling} data-won={view.won}>
        {live && (q.kind === "left" || q.kind === "right" || q.kind === "penalty") ? <Boots foot={side} /> : null}
        {live && either ? <Boots foot={side} onPick={pick} /> : null}
        {live && plan.say ? <p key={q.id}>{plan.say}</p> : null}
      </div>
      {view.stage === "after" ? (
        <div className="sm-after" data-won={view.won}>
          <p>{view.line}</p>
          {asked && view.ask ? (
            <div className="sm-ask">
              <button type="button" className="sm-go" onClick={again} data-sm="again">Go again</button>
              <button type="button" className="sm-second" onClick={carryOn} data-sm="on">Carry on</button>
            </div>
          ) : null}
        </div>
      ) : null}
      {view.stage === "card" ? <KickOffCard us={setup.us} them={setup.them} score={view.score} minute={q.minute} where={setup.where} board={setup.board} title={match.title} ready={built && open} onSkip={() => setCardUp(true)} /> : null}
      {view.stage === "cut" ? <CutCard minute={q.minute} said={view.said} score={view.score} us={setup.us} them={setup.them} board={setup.board} onSkip={() => setCutUp(true)}
        who={newPerson ? { name: man.first, number: you, colour: setup.board === "duel" && q.as === "marv" ? setup.them.shirt : setup.us.shirt, line: plan.say } : undefined} /> : null}
      {view.stage === "end" ? <EndCard words={setup.end} us={setup.us} them={setup.them} score={view.score} said={view.said} onSkip={finish} /> : null}
    </div>
  );
}

function buzz(p: number | number[]) { try { navigator.vibrate?.(p); } catch { /* not on this phone */ } }
/** The lean comes in over a few frames, never a jump. `add` is what is still missing after what we already lean. */
function leanTo(l: { deg: number }, add: number): number { l.deg = Math.max(-25, Math.min(25, l.deg + add * 0.25)); return l.deg; }
