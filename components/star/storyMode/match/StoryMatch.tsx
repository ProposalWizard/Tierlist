"use client";

/**
 * A STORY MATCH: a few kicks out of ninety minutes, each one a picture and a line of the story.
 *
 *   score card → a kick → what came of it → a cut → the next kick → … → onDone(results, the card if the score changed)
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
import type { ChanceResolved } from "@/components/star/CanvasMatch";
import type { Scenario } from "@/lib/star/canvasEngine";
import type { EngineFrame } from "@/lib/star/engineFrame";
import type { ScenePicture } from "@/lib/star/scenePicture";
import { MATCH_VIEW_3D_KEY, matchView3d, matchView3dStored, setMatchView3d } from "@/lib/star/matchView3d";
import { setMssFlags } from "@/lib/star/style3d/mss/flags";
import { resetMssHud } from "@/lib/star/style3d/mss/hud";
import { kickThump } from "@/lib/star/style3d/mss/impact";
import { activeFoot, setActiveFoot } from "@/lib/star/kickFoot";
import { quality3dTier } from "@/lib/star/three3d/quality";
import { POST_L, POST_R } from "@/lib/star/pitch";
import type { FlagValue, StoryMatch as Match, StoryMoment } from "@/lib/star/storyMode/types";
import { dressFrame, wallHeight } from "@/lib/star/storyMode/match/dress";
import { footOf as footOfPlan, goodSpots, helpTurn, numberAt, powerFor, sideOf, whoIs, type Foot, type Spots, type Side as FootSide } from "@/lib/star/storyMode/match/foot";
import { behindYou, cameraGround, setPlaceLive, setStoryGround } from "@/lib/star/storyMode/match/ground";
import { planFor } from "@/lib/star/storyMode/match/moments";
import { CAST, setStoryMen, setStoryYou, type CastId } from "@/lib/star/storyMode/match/people";
import { fetchParty, hasParty } from "@/lib/star/storyMode/match/party";
import { noJoy } from "@/lib/star/storyMode/match/joy";
import { loadPictures, pictureFor } from "@/lib/star/storyMode/match/pictures";
import { cameOf, cornerOf, lineAfter } from "@/lib/star/storyMode/match/came";
import type { Tale } from "@/lib/star/storyMode/run";
import { boardAfterKick, boardAt, counted, type Kick, type Score } from "@/lib/star/storyMode/match/score";
import { endOf, nameless, numberOf, placeFor, setupFor } from "@/lib/star/storyMode/match/teams";
import { Boots, CutCard, ScoreBoard, ScoreCard, type CardWords } from "./Cards";
import { pitchFont } from "@/components/star/ui/pitchFont";
import { attachFinger, letItGo, type Finger } from "./finger";
import Party from "./Party";
import { FrameTap, type Picture, type Tap } from "./frameTap";
import { later } from "./later";
import { storySound } from "../storySound";
import { hush, isSmall, react, unhush, warm } from "./sounds";
import "./storyMatch.css";

export interface StoryMatchProps {
  match: Match;
  /** What the story remembers so far (the score of a later match can depend on an earlier one). */
  flags?: Record<string, FlagValue>;
  /** By moment id: did it go in, or get to him? And the score card to show on the way back, when the score has changed. `tale`: what the last kick really did, so the script's next line can be true. */
  onDone: (results: Record<string, boolean>, back?: BackCard, tale?: Tale) => void;
  /** The test page only: play this one kick, then stop on it. */
  only?: string;
}

export interface BackCard { card: CardWords; was: Score }

type Stage = "card" | "live" | "after" | "cut";
interface View {
  stage: Stage;
  i: number;
  score: Score;
  /** The line under the picture after a kick. */
  line?: string;
  won?: boolean;
  /** Go again, or carry on? */
  ask?: boolean;
  /** On the cut. */
  said?: string;
}

/** The card is up at least this long, and never longer than the match needs. */
const CARD_MS = 1200, CUT_MS = 560, CUT_SAID_MS = 2100, WHO_MS = 1500;
/** The net has moved and he has turned away: then his face. */
const PARTY_IN_MS = 900, PARTY_WAIT_MS = 7000;
const NO_FLAGS: Record<string, FlagValue> = {};
const whoOf = (q: StoryMoment): CastId => { const w = whoIs(q.as); return w === "you" ? "jamie" : w; };
/** What a result means, whoever finished it. */
const isIn = (r: ChanceResolved) => r.outcome === "goal" || r.outcome === "rebound";

/** A side on the score bar: a dark shirt's mark is lifted until it reads on the dark bar (the same hue; the shirts on the grass are not touched). */
const onBar = <S extends { shirt: string }>(s: S): S => {
  const n = parseInt(s.shirt.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255], top = Math.max(...c, 1);
  if (s.shirt.length !== 7 || top >= 205) return s;
  return { ...s, shirt: `#${c.map((x) => Math.round(Math.min(255, 28 + (x * 192) / top)).toString(16).padStart(2, "0")).join("")}` };
};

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

  const built = picture !== "loading";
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
  /** How near it has come to the bar and to a post (came.ts), and what became of the last kick. */
  const near = useRef({ bar: 9, post: 9 });
  const tale = useRef<Tale | undefined>(undefined);

  const q = moments[Math.min(view.i, moments.length - 1)] as StoryMoment | undefined;
  const who: CastId = q ? whoOf(q) : "jamie";
  const you = numberOf(whoIs(q?.as ?? "you"), match.id, match.number);
  const either = q?.kind === "either" && planFor(match.id, q.id).finish === undefined;

  // ── what the match is asked to play with: one object each, changed in place as each picture is handed over ──
  const scene = useRef<ScenePicture>({ banners: false });
  const skills = useRef({ power: 68, technique: 72 });
  const footOf = useCallback((i: number, s?: FootSide): Foot => { const m = moments[i]; return footOfPlan(m, s ?? sideOf(m), planFor(match.id, m.id)); }, [moments, match.id]);
  const foot = useRef<Foot | null>(null);
  /** Where a good foot puts this one, and how often you have got to your own touch on a run. */
  const lookAt = useRef<Spots>((x) => x);
  const caught = useRef(0);

  const setUp = useCallback((i: number) => {
    const m = moments[i];
    if (!m) return;
    const plan = planFor(match.id, m.id), s = sideOf(m), f = footOf(i, s), w = whoOf(m);
    foot.current = f;
    skills.current.power = f.skills.power; skills.current.technique = f.skills.technique;
    scene.current.banners = false;
    scene.current.keeper = plan.keeper === "off" ? false : undefined;
    const stood = pictureFor(match.id, m.id)?.player;
    setPlaceLive({ end: endOf(match.id, m.id), ...(stood ? { wide: behindYou(stood) } : {}) });
    lookAt.current = goodSpots([POST_L, POST_R], { number: plan.number, ...(plan.keeper !== "off" ? { away: pictureFor(match.id, m.id)?.keeper.x ?? 34, sure: f.help >= 1, still: plan.rooted } : {}) });
    caught.current = 0;
    setActiveFoot(s);
    setStoryYou({ key: w, number: numberOf(whoIs(m.as), match.id, match.number) });
  }, [moments, match, footOf]);
  // before the first picture is asked for (the match asks while it mounts)
  const first = useRef(false);
  if (!first.current && moments.length) { first.current = true; foot.current = footOf(0); skills.current = { ...foot.current.skills }; scene.current.keeper = planFor(match.id, moments[0].id).keeper === "off" ? false : undefined; }

  const cardOf = useCallback((minute: string, score: Score, said?: string): CardWords => ({ board: setup.board, us: setup.us, them: setup.them, where: setup.where, title: match.title, place: match.place, mood: match.mood, minute, score, said }), [setup, match]);
  const finish = useCallback((end?: { score: Score; said?: string }) => {
    if (finished.current) return;
    finished.current = true;
    const out: Record<string, boolean> = {};
    for (const m of moments) out[m.id] = !!kicks.current[m.id]?.ok;
    const turned = end && (setup.board === "score" || setup.board === "pens") && end.score.some((n, i) => n !== firstBoard.score[i]);
    doneRef.current(out, turned ? { was: firstBoard.score, card: { ...cardOf(moments[moments.length - 1].minute, end.score, end.said), words: setup.end || undefined } } : undefined, tale.current);
  }, [moments, setup, firstBoard, cardOf]);

  /** On from kick `i`: the cut to the next one, or the end. */
  const moveOn = useCallback(() => {
    const i = at.current, n = i + 1;
    if (n >= moments.length) {
      const b = boardAt(match, kicks.current, null, flags);
      finish(only ? undefined : b);
      return;
    }
    const b = boardAt(match, kicks.current, moments[n].id, flags);
    at.current = n; partyWait.current = 0; setParty(null);
    setUp(n);
    setSide(sideOf(moments[n]));
    setView({ stage: "cut", i: n, score: b.score, said: b.said });
  }, [moments, match, flags, only, finish, setUp]);

  // ── the match asks for a picture: at the start, and a second or two after every result ──
  const openOn = useCallback((): Scenario => {
    if (small) hush(20); // its whistle
    // (his close-up has the screen: a match taken off it can still ask once, on a timer of its own, and that ended him after 3 s)
    if (settled.current && partyRef.current !== "on") {
      settled.current = false;
      crossed.current = null; lastBall.current = null; near.current = { bar: 9, post: 9 }; strikeT.current = -1;
      if (skipping.current) skipping.current = false;
      else if (choice.current === "ask") redealt.current = true;
      else if (choice.current === "again") { choice.current = null; setUp(at.current); setView((v) => ({ ...v, stage: "live", ask: false, line: undefined })); }
      else moveOn();
    }
    served.current++;
    const m = moments[Math.min(at.current, moments.length - 1)];
    const sc = pictureFor(match.id, m.id)!;
    manInWay.current = sc.defenders.length ? sc.defenders.reduce((p, d) => (Math.hypot(d.x - sc.ball.x, d.y - sc.ball.y) < Math.hypot(p.x - sc.ball.x, p.y - sc.ball.y) ? d : p)).y : null;
    sc.keeperStrength = foot.current?.keeper ?? 60;
    return sc;
  }, [moments, match.id, small, moveOn, setUp]);

  /** Did the ball go in at the number? (the cage) */
  const onNumber = useCallback((n: number): boolean => {
    const c = crossed.current;
    if (!c) return false;
    const at = numberAt(n, [POST_L, POST_R]), grace = 0.4;
    return Math.abs(c.x - at.x) < at.hw + grace && Math.abs(c.z - at.z) < at.hh + grace;
  }, []);
  const onBallStep = useCallback((b: { x: number; y: number; z: number }) => {
    const p = lastBall.current, n = near.current;
    if (b.y < 1.2) { if (b.x > POST_L && b.x < POST_R) n.bar = Math.min(n.bar, Math.hypot(b.y, b.z - 2.44)); if (b.z < 2.5) n.post = Math.min(n.post, Math.hypot(b.y, b.x - POST_L), Math.hypot(b.y, b.x - POST_R)); }
    if (p && p.y > 0 && b.y <= 0 && !crossed.current) { const k = p.y / (p.y - b.y); crossed.current = { x: p.x + (b.x - p.x) * k, z: p.z + (b.z - p.z) * k }; if (crossed.current.z < wallHeight(setup.ground)) storySound().hit(); }
    lastBall.current = { x: b.x, y: b.y, z: b.z };
  }, [setup.ground]);

  const leave = useRef(() => {});
  /** How far out the man you have to beat stood as you set off. */
  const manInWay = useRef<number | null>(null);
  const onChanceResolved = useCallback((r: ChanceResolved) => {
    const m = moments[at.current];
    if (small) hush();
    if (!m || skipping.current) { settled.current = true; return; }
    // A run: you caught your own touch. Past him, it is done; short of him, the match lets you knock it on once more.
    const ran = m.kind === "dribble" && r.outcome === "touchOn";
    if (r.outcome === "touchOn") {
      caught.current++;
      const man = manInWay.current, y = lastFrame.current?.ball?.y ?? 99;
      if (!ran || (man !== null && y > man - 0.3 && caught.current < 2)) return;
    }
    settled.current = true;
    const plan = planFor(match.id, m.id);
    const goal = isIn(r), ok = m.kind === "dribble" ? ran && (lastFrame.current?.ball?.y ?? 99) < (manInWay.current ?? 0) : m.kind === "pass" ? goal || r.outcome === "delivered" || r.teammateShot : plan.number ? onNumber(plan.number) : goal;
    const kick: Kick = { ok, goal: goal || (plan.number ? ok : false) };
    kicks.current[m.id] = kick;
    const saved = r.outcome === "saved" || r.outcome === "caught" || r.outcome === "tipped";
    const how = cameOf({ outcome: r.outcome, goal, crossed: crossed.current, ...near.current, posts: [POST_L, POST_R] }, setup.ground);
    tale.current = { how, ...(goal ? { at: cornerOf(crossed.current) } : {}) };
    const good = m.kind === "pass" ? ok && (goal || plan.finish === 0) : ok;
    const line = lineAfter(plan, how, { good, pass: m.kind === "pass" && ok, mate: r.teammateShot });
    const counts = counted(match.id, m.id);
    react(setup.ground, good ? ((m.kind === "pass" || ran) && !goal ? "pass" : "goal") : r.outcome === "post" ? "post" : saved ? "saved" : "miss", counts);
    if (good) buzz(goal ? [18, 40, 28] : 14);
    const ask = !good && !only && !ran && goAgainLeft.current;
    choice.current = ask ? "ask" : null; redealt.current = false;
    setView((v) => ({ ...v, stage: "after", line, won: good, ask, score: boardAfterKick(v.score, kick, match.id, m.id) }));
    // the match would play on from here: the story does not. The next picture comes on a fresh match behind the cut.
    if (good && goal && partyRef.current === "ready") later(() => { if (!finished.current && at.current === moments.indexOf(m) && settled.current) setParty((p) => (p === "ready" ? "on" : p)); }, PARTY_IN_MS);
    if (ran) later(() => { if (finished.current || at.current !== moments.indexOf(m)) return; settled.current = false; const more = at.current + 1 < moments.length; moveOn(); if (more) setMount((k) => k + 1); }, good ? 1500 : 1900);
  }, [moments, match.id, small, setup.ground, only, onNumber, moveOn]);

  /** His celebration is over: on to the cut there and then, before the camera turns back to an empty pitch. */
  const inJoy = useRef(false);
  /** The big ones: his close-up is built behind the cut before the kick ("ready"; "gone": it could not be, the match plays its own), and takes the screen a moment after the net. */
  const [party, setParty] = useState<null | "gone" | "ready" | "on">(null);
  const partyRef = useRef(party); partyRef.current = party;
  leave.current = () => {
    // (after the last kick he stays on the screen until the story takes it)
    settled.current = false; const more = at.current + 1 < moments.length; moveOn(); if (more) setMount((k) => k + 1); };

  /** The same kick, on a fresh match. */
  const startOver = useCallback(() => {
    settled.current = false; skipping.current = false; choice.current = null; redealt.current = false;
    crossed.current = null; lastBall.current = null; near.current = { bar: 9, post: 9 }; strikeT.current = -1;
    setUp(at.current);
    setView((v) => ({ ...v, stage: "live", ask: false, line: undefined }));
    setMount((k) => k + 1);
  }, [setUp]);
  const again = useCallback(() => {
    if (choice.current !== "ask") return;
    goAgainLeft.current = false;
    if (redealt.current) { choice.current = null; redealt.current = false; setUp(at.current); setView((v) => ({ ...v, stage: "live", ask: false, line: undefined })); }
    else {
      choice.current = "again"; setView((v) => ({ ...v, ask: false }));
      // the match hands over the next picture a moment after a miss; if it does not, a fresh one does
      const n = served.current;
      later(() => { if (served.current === n && choice.current === "again" && !finished.current) startOver(); }, 3500);
    }
  }, [setUp, startOver]);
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
    later(() => { if (served.current === n && !finished.current) { skipping.current = false; settled.current = false; setMount((k) => k + 1); } }, 2600);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moments.length, moveOn]);

  const played = useRef({ s: 0, t: 0 }), stuck = useRef(() => {});
  stuck.current = startOver;

  // ── the frame: looked at, then dressed ──
  const tap = useRef<Tap>(null as unknown as Tap);
  if (!tap.current) tap.current = { seen: () => {}, dress: (f) => f, rate: () => undefined, canvas: null };
  tap.current.seen = (f) => {
    const was = lastFrame.current?.phase;
    lastFrame.current = f;
    finger.current?.tick();
    const joy = !!f.celebrating;
    if (partyRef.current === "on") return;
    if (inJoy.current && !joy && settled.current && !choice.current && f.phase === "result") { inJoy.current = false; leave.current(); }
    else inJoy.current = joy;
    // a kick that is neither being taken nor over for 12 seconds OF THE MATCH (a ball stuck behind the goal; a slow phone is only slow): the same kick again
    // (f.t is the clock on the wall: a frame counts for what the match itself moves on in it, a twentieth of a second at most)
    const go = played.current, step = Math.max(0, Math.min(0.05, f.t - go.t));
    go.t = f.t; go.s = f.phase === was ? go.s + step : 0;
    if (f.phase !== "aim" && f.phase !== "contact" && !settled.current && viewRef.current.stage === "live" && go.s > 12) { go.s = 0; stuck.current(); }
    if (f.phase === was) return;
    setPhase(f.phase);
    if (f.phase === "flight") {
      strikeT.current = f.t;
      const best = !!foot.current?.best;
      buzz(best ? [40, 30, 90] : 12);
      if (best) { kickThump(1); window.setTimeout(() => kickThump(0.8), 90); }
    }
  };
  tap.current.rate = () => {
    if (!foot.current?.best || strikeT.current < 0) return undefined;
    const t = (lastFrame.current?.t ?? 0) - strikeT.current; // Marv's left: one long beat, then it goes
    return t < 0.5 ? 0.22 : t < 0.8 ? 0.22 + ((t - 0.5) / 0.3) * 0.68 : 0.9;
  };
  tap.current.dress = (f) => { const m = moments[at.current]; if (!m) return f; const k = settled.current || choice.current ? kicks.current[m.id] : undefined; return dressFrame(f.celebrating && k && !k.goal ? { ...f, celebrating: false } : f, match.id, m, !!k?.ok && viewRef.current.stage === "after"); };

  // ── while it is open ──
  useEffect(() => {
    let dead = false;
    const had = matchView3dStored(), prev = matchView3d(), kicker = activeFoot();
    document.documentElement.setAttribute("data-story-match", "");
    setMatchView3d("on");
    setStoryGround(placeFor(match.id));
    setPlaceLive({ shot: "match" }); // (the wide look at the ground is the card's: a still of it)
    setMssFlags({ impactFx: true, flightSlow: true, aimHud: true, keeperFx: true, celebCam: !small || setup.ground === "rec", goal: !small, weather: "clear", kickScreen: window.innerHeight > window.innerWidth * 1.2 });
    warm(["crowd-cheer-small", "match-pass", "keeper-save", "kick-hard", "kick-soft", "goal-net", "crowd-groan"]);
    if (partyWanted()) fetchParty(match.id, moments.map((m) => m.id));
    void Promise.all([loadPictures(), import("three"), import("@/lib/star/storyMode/match/castMen")]).then(async ([, T, c]) => { if (dead) return; await c.putStoryMen(T, match.id, match.number, setup.ground); if (dead) return; if (moments.length) setUp(0); setOpen(true); });
    return () => {
      dead = true;
      document.documentElement.removeAttribute("data-story-match");
      setMssFlags(null); resetMssHud(); setStoryGround(null); setStoryYou(null); noJoy(); setStoryMen(null); setActiveFoot(kicker); unhush();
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
      lean: () => {
        const a = lastFrame.current?.aim, k = foot.current, b = lastFrame.current?.ball;
        if (!a || !k || !b) return 0;
        // where the arrow would point without us: the same turn the test gives it, eased in
        const t = (-lean.deg * Math.PI) / 180, x = a.to.x - a.from.x, y = a.to.y - a.from.y;
        const want = helpTurn(k, b, { x: x * Math.cos(t) - y * Math.sin(t), y: x * Math.sin(t) + y * Math.cos(t) }, lookAt.current);
        lean.deg += (Math.max(-30, Math.min(30, want)) - lean.deg) * 0.25;
        return lean.deg;
      },
      gain: () => {
        const p = lastFrame.current?.aim?.power, k = foot.current;
        if (!p || !k || p < 0.02) return lean.gain;
        const mine = p >= 0.995 && lean.gain > 1 ? 1 / lean.gain : p / lean.gain;
        const want = powerFor(k, Math.min(1, mine));
        if (Math.abs(want - mine) < 0.001) lean.gain = 1; else lean.gain += (want / Math.max(0.05, mine) - lean.gain) * 0.35;
        return lean.gain;
      },
      onHold: (h) => { lean.deg = 0; lean.gain = 1; setPulling(h); },
    });
    finger.current = f;
    return () => { f.detach(); finger.current = null; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const lean = useRef({ deg: 0, gain: 1 }).current;

  // a run: the match's own Touch Mode, on by itself (its button is hidden)
  useEffect(() => {
    if (q?.kind !== "dribble" || !built) return;
    const t = window.setInterval(() => box.current?.querySelector<HTMLButtonElement>('[aria-label="Turn on Touch Mode"]')?.click(), 120);
    return () => window.clearInterval(t);
  });

  // which foot: yours to choose, on the ones where the script says so
  const pick = useCallback((s: FootSide) => {
    setSide(s); setActiveFoot(s);
    const f = footOf(at.current, s);
    foot.current = f; skills.current.power = f.skills.power; skills.current.technique = f.skills.technique;
  }, [footOf]);

  // ── the clock of the cards ──
  const newPerson = view.stage === "cut" && view.i > 0 && moments[view.i - 1] && moments[view.i - 1].as !== q?.as;
  const partyWait = useRef(0);
  /** Its close-up is still being built: a little longer on the card, so the kick itself never stutters. */
  const partyLate = () => {
    const m = moments[at.current];
    if (partyRef.current || !built || !m || !hasParty(match.id, m.id) || !partyWanted()) return false;
    if (!partyWait.current) partyWait.current = performance.now();
    if (performance.now() - partyWait.current < ((window as { __smPartyWait?: number }).__smPartyWait ?? PARTY_WAIT_MS)) return true; // (a slow test machine asks for longer)
    setParty("gone"); // never still building under the aim
    return false;
  };
  const [tick, setTick] = useState(0);
  const [cardUp, setCardUp] = useState(false); // it has been read, or it was tapped
  useEffect(() => { if (view.stage !== "card") return; const t = later(() => setCardUp(true), CARD_MS); return t; }, [view.stage]);
  useEffect(() => { if (view.stage === "card" && cardUp && open && built) { if (partyLate()) { const t = window.setTimeout(() => setTick((n) => n + 1), 80); return () => window.clearTimeout(t); } setView((v) => ({ ...v, stage: "live" })); } }, [view.stage, cardUp, open, built, tick]);
  const [cutUp, setCutUp] = useState(false);
  useEffect(() => {
    if (view.stage !== "cut") { setCutUp(false); return; }
    const t = later(() => setCutUp(true), newPerson ? WHO_MS : view.said ? CUT_SAID_MS : CUT_MS);
    return t;
  }, [view.stage, view.i, view.said, newPerson]);
  // the cut lifts when its time is up, the 3D is there, and the match has the next picture on
  useEffect(() => {
    if (view.stage !== "cut" || !cutUp) return;
    if (!built || skipping.current || partyLate()) { const t = window.setTimeout(() => setTick((n) => n + 1), 80); return () => window.clearTimeout(t); }
    setView((v) => ({ ...v, stage: "live", said: undefined }));
  }, [view.stage, cutUp, built, tick]);
  // the last kick has been taken and the match never asks again: the story still goes on
  useEffect(() => {
    if (view.stage !== "after" || view.ask) return;
    const t = later(() => { if (viewRef.current === view && settled.current && partyRef.current !== "on") { settled.current = false; choice.current = null; if (at.current + 1 < moments.length) { moveOn(); setMount((k) => k + 1); } else moveOn(); } }, 11000);
    return t;
  }, [view, moments.length, moveOn]);
  // nobody answers: the story carries on
  useEffect(() => { if (!view.ask) return; const t = later(carryOn, 20000); return t; }, [view.ask, carryOn]);
  // the question waits a beat, so nobody answers it by accident
  useEffect(() => { if (!view.ask) { setAsked(false); return; } const t = later(() => setAsked(true), 550); return t; }, [view.ask]);

  if (!q) return <div className="sm" data-story-match-root />;

  const live = view.stage === "live", aim = phase === "aim", plan = planFor(match.id, q.id), man = CAST[who];
  const marks = moments.map((m, i): "in" | "out" | null => (kicks.current[m.id] && (i < view.i || view.stage === "after") ? (kicks.current[m.id].ok ? "in" : "out") : null));
  const quiet = nameless(match.id);
  return (
    <div className={`sm ${pitchFont.variable}`} data-story-match-root data-match={match.id} data-moment={q.id} data-stage={view.stage} data-phase={phase} data-picture={picture} data-as={q.as}>
      <div className="sm-game" ref={box} data-story-match="">
        {open && party !== "on" ? (
          <Match3DLayer key={mount} tod={setup.tod} ground={cameraGround(setup.ground)}>
            <FrameTap tap={tap} onPicture={setPicture}>
              <EngineFeature openOn={openOn} onChanceResolved={onChanceResolved} onBallStep={onBallStep} skills={skills.current} setPieceSkill={foot.current?.skills.technique}
                keeperStrength={foot.current?.keeper ?? 60} scene={scene.current} career={null} seed={11 + view.i} canExtraTouch={q.kind === "dribble"}
                pressure={q.kind === "either" ? (side === "right" ? plan.press ?? 0 : 0) : plan.press ?? 0} />
            </FrameTap>
          </Match3DLayer>
        ) : null}
      </div>
      {built && hasParty(match.id, q.id) && party !== "gone" && partyWanted() ? <Party key={`${match.id}.${q.id}`} matchId={match.id} momentId={q.id} as={whoIs(q.as)} yours={match.number} play={party === "on"} onReady={() => setParty((p) => p ?? "ready")} onFail={() => setParty("gone")} onDone={() => leave.current()} /> : null}
      <div className="sm-top"><ScoreBoard us={onBar(setup.us)} them={onBar(setup.them)} score={view.score} minute={q.minute} board={setup.board} marks={marks} name={quiet ? "" : you ? `${man.last} ${you}` : man.first} /></div>
      <div className="sm-foot" data-show={live && aim && !pulling} data-won={view.won}>
        {live && (q.kind === "left" || q.kind === "right" || q.kind === "penalty") ? <Boots foot={side} /> : null}
        {live && either ? <Boots foot={side} onPick={pick} /> : null}
        {live && plan.number ? <b className="sm-number" data-sm-number>{plan.number}</b> : null}
        {live ? <p key={q.id}>{q.what}</p> : null}
      </div>
      {view.stage === "after" ? (
        <div className="sm-after" data-won={view.won}>
          {view.line ? <p>{view.line}</p> : null}
          {asked && view.ask ? (
            <div className="sm-ask">
              <button type="button" className="sm-go" onClick={again} data-sm="again">Go again</button>
              <button type="button" className="sm-second" onClick={carryOn} data-sm="on">Carry on</button>
            </div>
          ) : null}
        </div>
      ) : null}
      {view.stage === "card" ? <ScoreCard kind="kickoff" card={cardOf(q.minute, view.score, firstBoard.said)} onSkip={() => setCardUp(true)} /> : null}
      {view.stage === "cut" ? <CutCard card={cardOf(q.minute, view.score, view.said)} onSkip={() => setCutUp(true)}
        who={newPerson ? { name: man.first, number: you, colour: setup.board === "duel" && q.as === "marv" ? setup.them.shirt : setup.us.shirt, line: q.what } : undefined} /> : null}
    </div>
  );
}

/** Not on a phone that is already on its lowest picture, nor for somebody who asked for less movement. */
const partyWanted = () => quality3dTier() !== "low" && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
function buzz(p: number | number[]) { try { navigator.vibrate?.(p); } catch { /* not on this phone */ } }
