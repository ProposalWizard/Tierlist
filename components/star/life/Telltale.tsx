"use client";
/**
 * TELLTALE — a talk, one exchange at a time (Harry, 20 Nov 2026: "telltale for actual conversing … random events where
 * the other person forces the interaction with you or something happens"; 25 Dec 2026: "the line first", words that
 * wait for the scene, a bubble by his head on a phone and a film subtitle on a computer).
 *
 * What is said is put on the screen by the shared talk screen (components/star/talk/TalkUI.tsx). This file keeps the
 * talk's logic: which line is next, the clock, your answer being said, his reaction, what came of it, who will
 * remember it. One exchange, in order:
 *  1. the page's words, cut into lines (talkLines.ts): what happens as captions, what he says as his line;
 *  2. your answers. The clock, when there is one, picks silence when it runs out;
 *  3. your own words, in your own bubble, on you; then, with no words up, how he takes them (about a second, on him);
 *  4. `onChoose`. Then the next exchange comes in as a new `live`, or `picked` and what came of it is told the same
 *     way, with a small panel at the end: what changed, "X will remember that." (only when a memory was written) and
 *     Continue.
 *
 * `stage` (talkStage.ts) links the words to the 3D place in `world`: with `waits`, nothing is readable before the
 * place is on the screen; every line is cued to it, so the man who says it acts it.
 *
 * A moment with a clock (not a story) greys the still behind, the speaker keeps his colour, as before.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CareerState } from "@/lib/star/types";
import type { LiveEvent } from "@/lib/star/life/director";
import type { ChoiceResult } from "@/lib/star/life/resolve";
import { clockSecondsFor, silentChoice, speakerId, spokenChoices, squadVerdict, TONE_LOOK, type ClockSetting } from "@/lib/star/life/decision";
import { personInfo, roleOf } from "@/lib/star/life/people";
import { isWomanPerson } from "@/lib/star/life/women";
import { doneBy, feelingOf, reactionTo, type FeelNote, type TalkFeel } from "@/lib/star/life/talkFeel";
import TalkUI, { type TalkAnswer, type TalkLine } from "../talk/TalkUI";
import { answerWords, cutLines, type Piece, type Speaker } from "../talk/talkLines";
import { countWords, readSeconds, type HeadOnStage } from "../talk/talkText";
import { useWordsMay, type TalkStage } from "../talk/talkStage";
import LifeFace from "./LifeFace";
import { ChangeList, PLACE } from "./EventCard";
import { placeStill, pointOn, RememberToast, useReducedMotion, useStageSize, type DecisionBackdrop } from "./DecisionParts";
import "./life.css";
import "./decision.css";

export interface TelltalePicked { choiceId: string; result: ChoiceResult; timedOut: boolean }

interface Props {
  career: CareerState;
  live: LiveEvent;
  clock: ClockSetting;
  onChoose: (choiceId: string, timedOut: boolean) => void;
  /** Set once the answer is played: the screen turns into its result. */
  picked?: TelltalePicked | null;
  onContinue: () => void;
  backdrop?: DecisionBackdrop;
  world?: ReactNode;
  onSlowMo?: (scale: number) => void;
  /** Events v2: the story strip over a talk ("A hundred balls in the dark · Beat 1 of 7 · Round 2"),
   *  the no-clock words ("He's in no hurry") and how the talk is going. */
  story?: StoryStrip;
  /** Events v2: cards under the result (the promise made, what happens next). */
  afterExtra?: ReactNode;
  /** A face for the no-picture case (a phone call) instead of the drawn head. */
  face?: ReactNode;
  /** How far the still is pushed in (default 1.18). A two-shot still uses 1, so you stay in it. */
  backdropZoom?: number;
  /** Keep the world in colour (a two-shot still: greying all but his face made it read as a mask). */
  keepColour?: boolean;
  /** The link to the 3D place behind (talkStage.ts): cues out, heads and "I am on the screen" back. */
  stage?: TalkStage;
  /** There is a 3D place to wait for: no words before it is up (or the wait runs out). */
  waits?: boolean;
  /** What the story knows about an answer: how he takes it (his mood), how it is said. */
  replyFeel?: (choiceId: string) => { mood?: number; feel?: FeelNote } | undefined;
  /** How he says this exchange's words, when the story chose it. */
  nodeFeel?: FeelNote;
  /** Job P: the world draws its own asking part (the story phone: the messages and replies on the 3D
   *  phone's glass, a call's transcript): Telltale keeps only the strip on top and the result after. */
  hideAsk?: boolean;
}

export interface StoryStrip { title: string; beat: string; round?: number | string; when?: string; noClock?: string; note?: string }

/** The strip over a story's screens (Telltale, the dial, the card). */
export function StoryBar({ story }: { story: StoryStrip }) {
  return (
    <>
      <div className="dd-story" data-story>
        <span className="t">◆ {story.title}</span>
        <span className="b">{story.beat}{story.round !== undefined && story.round !== "" ? ` · ${typeof story.round === "number" ? `Round ${story.round}` : story.round}` : ""}</span>
      </div>
      {story.when && <div className="dd-when" data-when>{story.when}</div>}
    </>
  );
}


/** What the words may call the person you talk to, so his words are known from somebody else's. */
const CALLED: Record<string, string[]> = {
  manager: ["the gaffer", "your gaffer", "the manager", "your manager", "the boss"], dad: ["your dad", "dad"], mum: ["your mum", "mum"], brother: ["your brother"], sister: ["your sister"],
  partner: ["your partner", "your girlfriend", "your wife"], agent: ["your agent", "the agent"], chairman: ["the chairman", "the owner"], physio: ["the physio"], kitman: ["the kit man"], coach: ["the coach"],
  groundsman: ["the groundsman"], canteen: ["the chef", "the cook"], legend: ["the old man"], referee: ["the referee", "the ref"], tabloid: ["the reporter"], fan: ["the fan"],
};
function speakerOf(career: CareerState, id: string): Speaker {
  const i = id && !id.startsWith("oneoff:") ? personInfo(career, id) : null;
  return { names: [i?.name, i?.short, i?.name?.split(" ")[0], ...(CALLED[roleOf(id)] ?? [])].filter((x): x is string => !!x), she: id ? isWomanPerson(career, id) : undefined };
}

/** The strip over a talk: the story and how it is going, small and quiet. */
function TalkStrip({ story, kick, pay }: { story?: StoryStrip; kick?: string; pay?: ReactNode }) {
  const note = story?.note ?? "";
  return (
    <>
      {(story || kick) && (
        // (the name of the story is a title, not a counter: two seconds and it is gone; no player knows what a "beat" is)
        <div className="tk-story" key={story ? story.title : kick} data-story={story ? "" : undefined}>
          <span className="t">{story ? story.title : kick}</span>
        </div>
      )}
      {story?.when && <div className="tk-note gold" key={story.when} data-when>{story.when}</div>}
      {note && !story?.when && <div key={note} className={`tk-note ${/cold|▼|nothing/i.test(note) ? "bad" : ""}`} data-talk-mood>{note}</div>}
      {pay}
    </>
  );
}

/** The end of the talk: what changed, who remembers, and Continue (always on the screen). */
function EndPanel({ picked, verdict, extra, onContinue }: { picked: TelltalePicked; verdict: ReturnType<typeof squadVerdict> | null; extra?: ReactNode; onContinue: () => void }) {
  const go = useRef(onContinue); go.current = onContinue;
  useEffect(() => {
    // (the press that read the last line is still down: only a new one goes on)
    const on = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLButtonElement) return;
      e.preventDefault(); go.current();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
  const changes = picked.result.changes.filter((c) => c.kind !== "memory");
  const remembers = picked.result.remembered.some((r) => r.marked) || !!picked.result.payoffs?.length;
  return (
    <>
      <div className="tk-scroll">
        {picked.timedOut && <div className="dd-verdict">Time ran out. You said nothing.</div>}
        {remembers && <RememberToast inline remembered={picked.result.remembered} payoffs={picked.result.payoffs} />}
        {changes.length > 0 && <ChangeList changes={changes} />}
        {verdict && (
          <div data-verdict>
            <div className="dd-verdict">{verdict.same} of your {verdict.of} team-mates would have {verdict.phrase}</div>
            <div className="dd-verdict-bar"><i style={{ width: `${(verdict.same / verdict.of) * 100}%`, background: TONE_LOOK[verdict.tone].color }} /></div>
          </div>
        )}
        {extra}
      </div>
      <button type="button" className="dd-main tk-foot" onClick={onContinue} data-continue>Continue <span className="dd-kbd dd-pc-only" style={{ background: "rgba(5,46,22,.2)" }}>Enter</span></button>
    </>
  );
}

/** Your answer on its way: said in your own bubble, then he takes it, then the story hears it. */
type Mine = { key: string; id: string; timedOut: boolean; line: TalkLine | null; /** Your words are over: this is him taking them. */ taken?: boolean; take: () => void };
/** How long the picture stays on him while he takes it (s). */
const TAKES = 0.95;

export default function Telltale({ career, live, clock, onChoose, picked, onContinue, backdrop, world, onSlowMo, story, afterExtra, face, backdropZoom = 1.18, keepColour, hideAsk, stage, waits = false, replyFeel, nodeFeel }: Props) {
  const reduced = useReducedMotion();
  const [stageRef, size] = useStageSize<HTMLDivElement>();
  const may = useWordsMay(stage, waits && !!world);
  const [grey, setGrey] = useState(false);
  const worldRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLElement>(null);
  const faceRef = useRef<HTMLDivElement>(null);
  const anim = useRef<Animation | null>(null);

  const sp = speakerId(live);
  const info = sp && !sp.startsWith("oneoff:") ? personInfo(career, sp) : null;
  const rec = sp ? career.life?.people[sp] : undefined;
  const spoken = spokenChoices(live);
  const silent = silentChoice(live);
  const secs = clockSecondsFor(live.event, clock);
  const name = info?.short ?? (live.event.template === "text-thread" ? "Unknown number" : live.event.template === "phone-call" ? "Withheld number" : "Stranger");
  const speaker = useMemo(() => speakerOf(career, sp), [career, sp]);
  const onCall = live.event.template === "phone-call";

  // ── the lines of this exchange, or of what came of it ──
  const turn = `${live.id}|${story?.round ?? ""}`;
  const key = picked ? `${turn}|end` : turn;
  const text = picked ? picked.result.text : live.lines.filter(Boolean).join("\n\n");
  const pieces = useMemo<Piece[]>(() => (hideAsk && !picked ? [] : text.split("\n\n").flatMap((t) => cutLines(t, speaker))), [text, speaker, hideAsk, picked]);
  const [at, setAt] = useState({ key: "", i: 0 });
  const i = at.key === key ? Math.min(at.i, Math.max(0, pieces.length - 1)) : 0;
  const [mine, setMine] = useState<Mine | null>(null);
  const saying = mine && mine.key === turn && !picked ? mine : null;
  const piece = pieces[i];
  const line = useMemo<TalkLine | null>(() => {
    if (saying) return saying.line;
    if (!piece) return null;
    const id = `${key}/${i}`;
    if (piece.kind === "tell") return { id, who: "", name: "", text: piece.text, how: "narration" };
    if (piece.kind === "you") return { id, who: "you", name: "You", text: piece.text, you: true };
    return { id, who: sp || "oneoff:stranger", name, text: piece.text, how: onCall ? "phone" : "say" };
  }, [saying, piece, key, i, sp, name, onCall]);
  const last = i >= pieces.length - 1;

  // ── each line is acted as it comes up ──
  const warmth = rec ? Math.max(-1, Math.min(1, (rec.b - 50) / 45 - (rec.g ?? 0) / 90)) : 0;
  const names = speaker.names ?? [];
  const cueOf = useRef<() => void>(() => {});
  cueOf.current = () => {
    if (!stage || !line || saying) return;
    const seconds = readSeconds(line.text);
    const prev = pieces[i - 1];
    if (piece?.kind === "tell") {
      const him = doneBy(line.text, "them", names), you = doneBy(line.text, "you");
      stage.cue({ kind: "tell", who: him ? sp : you ? "you" : "", text: line.text, seconds, feel: him ?? you, first: i === 0 });
      return;
    }
    const feel: TalkFeel = feelingOf({ text: line.text, how: piece?.how, before: prev?.kind === "tell" ? prev.text : null, feel: picked ? undefined : nodeFeel, seed: i + live.id.length + Number(story?.round ?? 0) * 3, warmth: piece?.kind === "you" ? 0 : warmth });
    stage.cue({ kind: "say", who: piece?.kind === "you" ? "you" : sp, text: line.text, seconds, feel, first: i === 0, big: picked ? last && feel.amount >= 0.6 : last && (live.event.size === "big" || feel.amount >= 0.65) });
  };
  const shownId = may ? line?.id ?? "" : "";
  useEffect(() => { if (shownId) cueOf.current(); }, [shownId]);

  // ── your answer ──
  const timers = useRef<number[]>([]);
  const chooseRef = useRef(onChoose); chooseRef.current = onChoose;
  const sent = useRef("");
  const commit = useCallback((m: Mine) => {
    const tag = `${m.key}#${m.id}`;
    if (sent.current === tag) return;
    sent.current = tag;
    timers.current.forEach((t) => window.clearTimeout(t)); timers.current = [];
    chooseRef.current(m.id, m.timedOut);
  }, []);
  useEffect(() => () => { timers.current.forEach((t) => window.clearTimeout(t)); }, []);
  useEffect(() => { sent.current = ""; setMine(null); }, [key]);
  const answer = useCallback((id: string, timedOut: boolean) => {
    const c = live.choices.find((x) => x.id === id);
    if (!c) return;
    const quiet = !!c.choice.silent;
    const { said, does } = quiet ? { said: null, does: null } : answerWords(c.label);
    const tone = quiet ? "silent" as const : c.choice.tone ?? "calm";
    const known = replyFeel?.(id);
    const words = said ?? (quiet ? "…" : null);
    const m: Mine = { key: turn, id, timedOut, take: () => {}, line: words ? { id: `${turn}/me/${id}`, who: "you", name: "You", text: words, you: true, how: quiet ? "quiet" : onCall ? "phone" : "say" } : null };
    // you chose these words a second ago: they stay up for less time than new ones
    const up = quiet ? 1.05 : said ? Math.min(3.4, 0.75 + countWords(said) * 0.2) : 0.75;
    // (test pages: __talkFast runs through it, __talkHold keeps your answer up until a tap)
    const w = window as unknown as { __talkFast?: boolean; __talkHold?: boolean };
    const later = (s: number, f: () => void) => { timers.current.push(window.setTimeout(f, w.__talkFast ? 30 : s * 1000)); };
    const seed = id.length + live.id.length;
    const shown = does ? doneBy(`You ${does.charAt(0).toLowerCase()}${does.slice(1)}`, "you") : null;
    // (how he takes it shows on him before you have finished: TalkCue.takes)
    const takes = reactionTo({ tone, text: said ?? "", mood: known?.mood, seed });
    stage?.cue({ kind: "say", who: "you", text: words ?? "", seconds: up, feel: shown ?? feelingOf({ text: said ?? "", tone, feel: known?.feel, seed }), takes: said ? takes : null, first: true });
    // your words first, then him: the picture is on the one who matters, and no line is cut in half by a cut
    const take = () => {
      timers.current.forEach((t) => window.clearTimeout(t)); timers.current = [];
      if (!stage?.acted) { commit(m); return; }
      stage.cue({ kind: "react", who: sp, text: words ?? "", seconds: TAKES + 0.5, feel: takes });
      setMine({ ...m, line: null, taken: true });
      const done = () => { if (w.__talkHold) later(0.2, done); else commit(m); };
      later(TAKES, done);
    };
    m.take = take;
    // (a thing you do has no words: the answer stays lit for that beat, then the page tells it)
    if (m.line) setMine(m);
    const end = () => { if (w.__talkHold && m.line) later(0.2, end); else take(); };
    later(up, end);
  }, [live, onCall, replyFeel, stage, turn, sp, commit]);
  const advance = useCallback(() => {
    if (saying) { if (saying.taken) commit(saying); else saying.take(); return; }
    setAt({ key, i: Math.min(i + 1, pieces.length - 1) });
  }, [saying, commit, key, i, pieces.length]);
  // (while he takes it there is no line to tap away: a tap, Space or Enter goes on)
  const taking = !!saying?.taken;
  const onRef = useRef(advance); onRef.current = advance;
  useEffect(() => {
    if (!taking) return;
    const from = performance.now();
    const on = (e: KeyboardEvent) => { if ((e.key === " " || e.key === "Enter") && !e.repeat && performance.now() - from > 220) { e.preventDefault(); onRef.current(); } };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [taking]);

  const answers = useMemo<TalkAnswer[] | null>(() => {
    if (picked || hideAsk || saying || !last) return null;
    const list: TalkAnswer[] = spoken.map((c) => {
      const look = TONE_LOOK[c.choice.tone ?? "calm"];
      const chips = [...c.costText, ...(c.choice.minigame ? [c.choice.minigame.kind === "horse-race" ? "Your horse runs" : `A test of your ${c.choice.minigame.stat === "freeKick" ? "free kicks" : c.choice.minigame.stat}`] : [])];
      const w = answerWords(c.label);
      return { id: c.id, text: w.said && !w.does ? w.said : c.label, tone: look.word, toneColor: look.color, note: chips.join(" · ") || undefined, locked: c.locked ?? undefined };
    });
    if (silent) list.push({ id: silent.id, text: "Say nothing", silent: true });
    return list;
  }, [picked, hideAsk, saying, last, spoken, silent]);
  const [asked, setAsked] = useState("");
  const waiting = useCallback(() => { setAsked(key); stage?.cue({ kind: picked ? "after" : "ask", who: sp, text: "", seconds: 0, feel: null }); }, [key, picked, sp, stage]);

  // ── the still behind a moment with a clock: in, grey, slow; after the answer colour and speed come back ──
  useEffect(() => {
    const el = worldRef.current;
    if (el && !reduced && !hideAsk && !world && typeof el.animate === "function") {
      anim.current = el.animate([{ transform: "scale(1)" }, { transform: "scale(1.06) translateY(-1%)" }], { duration: 9000, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    }
    const t1 = window.setTimeout(() => setGrey(true), reduced ? 0 : 60);
    const t2 = window.setTimeout(() => { anim.current?.updatePlaybackRate(0.1); onSlowMo?.(0.1); }, reduced ? 0 : 450);
    return () => { window.clearTimeout(t1); window.clearTimeout(t2); anim.current?.cancel(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live.id]);
  useEffect(() => {
    if (!picked) return;
    setGrey(false);
    anim.current?.updatePlaybackRate(1);
    onSlowMo?.(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked]);

  const placed = backdrop ? placeStill(size.w, size.h, backdrop, 0.3, backdropZoom) : null;
  const spot = placed && backdrop ? pointOn(placed, backdrop.focus.x, backdrop.focus.y) : null;
  const focusVars = spot ? ({ "--fpx": `${spot.x}px`, "--fpy": `${spot.y + placed!.height * 0.045}px`, "--fr-x": `${placed!.width * 0.125}px`, "--fr-y": `${placed!.height * 0.11}px`, "--fx": `${spot.x}px`, "--fy": `${spot.y}px` } as React.CSSProperties) : undefined;
  const [placeName, dark, light] = PLACE[live.event.place] ?? [live.event.place.replace(/-/g, " "), "#1e293b", "#94a3b8"];
  const verdict = useMemo(() => (picked && !story ? squadVerdict(career, live, picked.choiceId) : null), [picked, story, career, live]);

  // where the head of whoever speaks is: the 3D place knows; else the face on the still, or the drawn one
  const whoNow = line?.who ?? "", stillR = placed ? placed.height * 0.042 : 0;
  const head = useCallback((): HeadOnStage | null => {
    const s = stage?.head(whoNow);
    if (s) return s;
    if (world || !whoNow || whoNow === "you") return null;
    const root = stageRef.current?.getBoundingClientRect(), el = markRef.current ?? faceRef.current;
    if (!root || !el) return null;
    const b = el.getBoundingClientRect();
    return { x: b.left + b.width / 2 - root.left, y: b.top + b.height / 2 - root.top, r: markRef.current ? stillR : b.width / 2 };
  }, [stage, whoNow, world, stillR, stageRef]);

  const stillLayer = (colour: boolean) => placed && backdrop && (
    <>
      {placed.wide && !colour && <div className="dd-still" style={{ inset: -30, backgroundImage: `url(${backdrop.src})`, backgroundSize: "cover", backgroundPosition: "center", filter: "blur(18px) brightness(.6)" }} />}
      <div className="dd-still" style={{ left: placed.left, top: placed.top, width: placed.width, height: placed.height, backgroundImage: `url(${backdrop.src})`, backgroundSize: "100% 100%" }} />
    </>
  );

  return (
    <div ref={stageRef} className="dd dd-tt" data-grey={grey && !keepColour ? 1 : 0} data-telltale={live.id} data-phase={picked ? "after" : asked === key || (hideAsk && may) ? "ask" : "in"} data-words-may={may ? 1 : 0} style={focusVars}>
      {/* The world */}
      <div ref={worldRef} className="dd-world" style={{ transformOrigin: spot ? `${spot.x}px ${spot.y}px` : "50% 40%" }}>
        {world ?? (backdrop ? stillLayer(false) : (
          <div className="absolute inset-0" style={{ background: `radial-gradient(120% 70% at 50% 18%, ${light}66, transparent 60%), linear-gradient(180deg, ${dark}, #070d18 78%)` }} />
        ))}
        {spot && <i ref={markRef} aria-hidden style={{ position: "absolute", left: spot.x, top: spot.y, width: 0, height: 0 }} />}
      </div>
      {backdrop && !world && <div className="dd-world-focus" aria-hidden>{stillLayer(true)}</div>}
      {!world && <div className="dd-vig" />}
      {/* No picture: the speaker's face stands in, in colour. */}
      {!backdrop && !world && !hideAsk && (
        <div className="dd-portrait" aria-hidden>
          <div ref={faceRef} style={{ boxShadow: grey && !picked ? `0 0 0 3px rgba(255,255,255,.85), 0 0 40px ${light}` : undefined, borderRadius: 999 }}>
            {face ?? <LifeFace career={career} id={sp || "oneoff:stranger"} size={size.w >= 900 ? 168 : 124} />}
          </div>
          <div className="nm">{name}</div>
          <div className="rl">{onCall ? "📞 On the phone" : live.event.template === "text-thread" ? "💬 Messages" : placeName}</div>
        </div>
      )}
      {!story && <><div className="dd-lb top" /><div className="dd-lb bot" /></>}

      <TalkUI
        line={line} head={head} answers={answers} clock={picked ? null : secs} hidden={!may}
        onAdvance={advance} onAnswer={answer} onWaiting={waiting}
        strip={<TalkStrip story={story ? { ...story, when: picked ? undefined : story.when, note: picked ? undefined : story.note } : undefined} kick={story ? undefined : picked ? undefined : live.event.size === "big" ? "Big moment" : "Your call"}
          pay={!picked && live.payoffs?.length ? <div style={{ margin: "0 14px" }}><RememberToast key={`pay-${live.id}`} inline payoffs={live.payoffs} /></div> : undefined} />}
        panel={picked && last ? <EndPanel picked={picked} verdict={verdict} extra={afterExtra} onContinue={onContinue} /> : undefined}
      />
      {picked && <div className="tk-sr" aria-hidden data-result>{picked.result.text}</div>}
    </div>
  );
}
