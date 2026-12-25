"use client";
/**
 * THE STORY PLAYER — plays Events v2's arcs on the test page (/star-life-dev):
 * the round menu with the story's bubbles, the talk node by node on the
 * Telltale screen or the tone dial, the game a reply opens (ActivityHost on
 * the real engine), the cards (the note in your boot, the letter), the
 * invitation, the notices, and the phone (Promises and Stories).
 *
 * The page owns the career; this hook owns which story screen is up and the
 * queue behind it. Pure state moves come from lib/star/life/{arcs,talk,promises}.ts.
 * Nothing here reaches a real career (LIFE_IN_CAREER is false).
 */
import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { CareerState } from "@/lib/star/types";
import type { ArcNotice, LifeActivity, LifeMoment } from "@/lib/star/life/types";
import type { FactOverride } from "@/lib/star/life/facts";
import type { LiveEvent } from "@/lib/star/life/director";
import type { ChoiceResult } from "@/lib/star/life/resolve";
import { arcById, beatOf } from "@/lib/star/life/arcBook";
import { arcMoment, bubblesFor, endOfDay, forceBeat, openBeat, playEnding, simpleMoment, storyStrip, arcsOf, type ActivityResult, type ArcExtras, type BeatLive } from "@/lib/star/life/arcs";
import { activityDone, autoBeat, cardLive, diceActivity, inviteAnswer, nodeLive, playCard, reply, ringAnswer, talkNode } from "@/lib/star/life/talk";
import { roundMenuFor, playRoundLine, type RoundOffer } from "@/lib/star/life/roundMenu";
import { screenFor, splitLines } from "@/lib/star/life/decision";
import { turnWeek, SEASON_WEEKS } from "@/lib/star/life/sim";
import { personInfo, roleOf } from "@/lib/star/life/people";
import Telltale from "./Telltale";
import ToneDial from "./ToneDial";
import RoundMenu, { type RoundReply } from "./RoundMenu";
import ActivityHost from "./ActivityHost";
import { AfterCards, InviteScreen, NoticeScreen, PhoneLog, StoryCardScreen, StoryFace } from "./StoryCards";
import { placeStill, pointOn, useStageSize, type DecisionBackdrop } from "./DecisionParts";
import { speak, stopVoice, voiceCast } from "@/lib/star/life/voice";
import { gameScreenFor } from "./GameScreens";
import { isVideoCall, placeFor, whereYouAre, type PlaceKind } from "@/lib/star/life/places";
import VideoCall from "./VideoCall";
import StoryPhone, { threadKey } from "./StoryPhone";
import { phoneSceneOfEvent, type PhoneScene } from "@/lib/star/life/phoneScene";
import LivePlace3D from "./LivePlace3D";
import { CALLED } from "../talk/talkLines";
import { useTalkStage, useWordsUp } from "../talk/talkStage";


import { beatCutscene, careerLook, choiceCutscene, isStandalone, sceneCtxFor } from "@/lib/star/life/storyCutscenes";
import type { StorySceneCtx } from "@/lib/star/cutscene/storyScenes";
import type { TalkFrame } from "@/lib/star/cutscene/handover";
import StoryCutscene from "./StoryCutscene";
import RingScreen from "./RingScreen";
import SimpleModeCard from "./SimpleModeCard";
import { livingWorldHere } from "@/lib/star/life/flag";
import { simpleModeOn, simpleModeTold } from "@/lib/star/life/simpleMode";
import { midSceneFrom } from "@/lib/star/life/shapes";

const K = "/star/life/kitman/";
/** The stills behind the story's talks (the 3D compound goes here later): him and you drawn in one
 *  frame by the game's toon renderer (/star-life-dev/portrait?scene=…), the same scale and ground. */
export const STORY_STILLS: Record<string, DecisionBackdrop> = {
  "pitch2-den": { src: `${K}pitch2-den.webp`, w: 780, h: 1688, focus: { x: 0.639, y: 0.313 } },
  "pitch2-kid": { src: `${K}pitch2-kid.webp`, w: 780, h: 1688, focus: { x: 0.665, y: 0.291 } },
  "van-den": { src: `${K}van-den.webp`, w: 780, h: 1688, focus: { x: 0.639, y: 0.313 } },
  "stadium-den": { src: `${K}stadium-den.webp`, w: 780, h: 1688, focus: { x: 0.639, y: 0.313 } },
};

function stillFor(b: BeatLive, career: CareerState, kind: PlaceKind): DecisionBackdrop | undefined {
  if (b.event.template === "phone-call") return undefined;
  // The kit man's stills are drawn only for the man they show (pool.ts), and only for the place they
  // show (Harry, 28 Nov: no more garden tree behind everything). Anyone else: the drawn place.
  const st = b.cast.kitman ? personInfo(career, b.cast.kitman)?.pool?.stills : undefined;
  if (b.beat === "b7-your-turn" && kind === "training-ground") return STORY_STILLS["pitch2-kid"];
  if (b.beat === "b4-the-door") return undefined;
  const speaker = b.cast[b.event.speaker ?? ""] ?? "";
  if (!st || roleOf(speaker) !== "kitman") return undefined;
  const at = (src: string): DecisionBackdrop => ({ src, w: 780, h: 1688, focus: { x: 0.639, y: 0.313 } });
  if (kind === "training-ground" && st.pitch) return at(st.pitch);
  if (kind === "stadium" && st.stadium) return at(st.stadium);
  return undefined;
}

/** The back of the kit room door: forty years of chalk, and your best. */
function ChalkDoor({ career, best, nights, cut }: { career: CareerState; best: number; nights: number; cut?: string }) {
  const rows: [string, string, string][] = [["94", "No. 9", "2009"], ["88", "No. 7", "1996"], ["86", "No. 10", "2014"], ["85", "No. 9", "1987"]];
  return (
    <div className="absolute inset-0" style={{ background: "radial-gradient(90% 60% at 50% 30%, #2c3a2a, #0c120c)" }} data-door>
      <div style={{ position: "absolute", left: "7%", right: "12%", top: 70, bottom: "30%", background: "linear-gradient(180deg,#2f3d2d,#1f2a1e)", borderRadius: 6, boxShadow: "inset 0 0 40px rgba(0,0,0,.6), 0 0 0 6px #3a2a1c", padding: "18px 20px", fontFamily: "Georgia, serif", color: "rgba(240,236,220,.86)" }}>
        <div style={{ fontFamily: "system-ui", fontSize: 9, fontWeight: 900, letterSpacing: ".16em", color: "rgba(240,236,220,.55)" }}>{nights} THURSDAYS · BEST {best}</div>
        {rows.map(([s, n, y], i) => (
          <div key={i} style={{ display: "flex", gap: 18, alignItems: "baseline", marginTop: i ? 10 : 14, opacity: i ? 0.62 : 1, fontSize: i ? 17 : 26 }}><b style={{ fontWeight: 400, minWidth: 40 }}>{s}</b><span>{n}</span><span style={{ fontSize: 13 }}>{y}</span></div>
        ))}
        <div style={{ display: "flex", gap: 18, alignItems: "baseline", marginTop: 26, fontSize: 24, color: "#f5d06f" }}><b style={{ fontWeight: 400, minWidth: 40 }}>{best}</b><span>No. {career.squadNumber ?? 9} (you)</span></div>
        <div style={{ fontSize: 11, opacity: 0.4, marginTop: 10 }}>a lot of other numbers, rubbed out</div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {cut && <img src={cut} alt="" style={{ position: "absolute", right: "2%", bottom: "28%", height: "30%", filter: "brightness(.85) drop-shadow(0 12px 12px rgba(0,0,0,.6))" }} />}
    </div>
  );
}

export type StoryView =
  | { k: "menu"; id: string; reply?: RoundReply | null }
  | { k: "talk"; b: BeatLive; live: LiveEvent; before: CareerState; picked?: { choiceId: string; result: ChoiceResult; timedOut: boolean }; extras?: ArcExtras }
  | { k: "activity"; b: BeatLive; activity: LifeActivity; before: CareerState }
  | { k: "card"; b: BeatLive; live: LiveEvent; picked?: { choiceId: string; result: ChoiceResult }; extras?: ArcExtras; post?: "empty-chair" }
  | { k: "invite"; b: BeatLive }
  /** Story shapes (job L): a phone story's first call or text, before you pick up. */
  | { k: "ring"; b: BeatLive }
  | { k: "notices"; list: ArcNotice[] }
  /** The first time anything happens: what these are and how to switch them off (SimpleModeCard). `go` plays it, `no` leaves it. */
  | { k: "simple"; go: () => void; no: () => void }
  | { k: "phone"; tab: "promises" | "stories" }
  /** A short cut scene a choice (or a beat's opening) leads to, then `then` (job I, 28 Nov 2026). */
  | { k: "cutscene"; id: string; ctx: StorySceneCtx; then: StoryView | null; /** The live 3D talk's frame to hand over from (job H's TalkWorld3D). */ from?: TalkFrame | null;
      /** Story shapes (job L): a mid-scene story drops you this far into its opening cut scene (0-1). */ startAt?: number | null;
      /** A standalone cut-scene beat: after the scene its one outcome lands (playCard), then its result shows. */ play?: BeatLive };

export interface StoryOpts {
  career: CareerState | null;
  setCareer: (c: CareerState) => void;
  rng: () => number;
  facts: FactOverride;
  /** A short message on the page ("Nothing happened"). */
  toast: (t: string) => void;
  /** Free driving is on: a beat with a place on the driving map waits for you to drive there (arcs.ts MomentOpts.mapOn). */
  mapOn?: boolean;
  /** Test page: offer "Roll it instead" on the drill. */
  allowDice?: boolean;
  /** Follow the player's Simple mode setting, and explain it before the first thing that happens.
   *  Default: in a career that has the living world; never on a test page. */
  asCareer?: boolean;
}

/** The caller's lines for a game: its own, or the ones it borrows (Thursdays use the first night's). */
function callerLines(arcId: string, a: LifeActivity): string[] | undefined {
  if (a.caller?.lines) return a.caller.lines;
  const from = a.caller?.useLinesOf;
  if (!from) return undefined;
  for (const b of arcById(arcId)?.beats ?? []) if (b.event.id === from) for (const n of Object.values(b.event.talk?.nodes ?? {})) if (n.activity?.caller?.lines) return n.activity.caller.lines;
  return undefined;
}

export function useStory({ career, setCareer, rng, facts, toast, mapOn, asCareer }: StoryOpts) {
  const [view, setView] = useState<StoryView | null>(null);
  const [queue, setQueue] = useState<StoryView[]>([]);

  const viewForBeat = useCallback((c: CareerState, b: BeatLive): StoryView => {
    // a phone story's first call rings first (shapes.ts); picking up comes back here as a talk
    if (b.stage === "ring") return { k: "ring", b };
    const v: StoryView = b.stage === "invite" ? { k: "invite", b } : b.stage === "card" ? { k: "card", b, live: cardLive(c, b, facts) } : { k: "talk", b, live: nodeLive(c, b, facts), before: c };
    // a beat that opens on a cut scene plays it first (once)
    const cs = beatCutscene(b);
    if (!cs) return v;
    // a standalone cut-scene beat (no talk, one choice): the scene is the beat; its outcome lands after it
    if (isStandalone(b)) return { k: "cutscene", id: cs, ctx: sceneCtxFor(c, b, cs), then: null, play: b };
    return { k: "cutscene", id: cs, ctx: sceneCtxFor(c, b, cs), then: v, startAt: midSceneFrom(arcById(b.arc), b.beat) };
  }, [facts]);
  /** The screen after a choice, behind its cut scene if the choice leads to one. */
  const behindCut = (c: CareerState, b: BeatLive, cs: string | null, then: StoryView, text?: string): StoryView => (cs ? { k: "cutscene", id: cs, ctx: sceneCtxFor(c, b, cs, text), then } : then);

  const open = useCallback((c: CareerState, arc: string, beat: string): StoryView | null => {
    const o = openBeat(c, arc, beat);
    if (!o) return null;
    setCareer(o.career);
    return viewForBeat(o.career, o.live);
  }, [setCareer, viewForBeat]);

  /** Show a list of screens: the first now, the rest on Continue. */
  const show = useCallback((list: StoryView[]) => {
    if (!list.length) { setView(null); setQueue([]); return; }
    setView(list[0]);
    setQueue(list.slice(1));
  }, []);

  const next = useCallback(() => {
    if (queue.length) { setView(queue[0]); setQueue(queue.slice(1)); return; }
    setView(null);
  }, [queue]);

  /** A moment: notices first, then the beat that wants a screen, else the offer (his round menu). */
  const moment = useCallback((c0: CareerState, m: LifeMoment, f: FactOverride = facts, pre: ArcNotice[] = [], force?: string): boolean => {
    const real = asCareer ?? livingWorldHere();
    // Simple mode: nothing plays and his stories wait (lib/star/life/pause.ts)
    if (real && simpleModeOn()) { setCareer(simpleMoment(c0, m)); return false; }
    const r = arcMoment(c0, m, { rng, facts: f, force, mapOn });
    let c = r.career;
    const list: StoryView[] = [];
    const notes = [...pre, ...r.notices];
    if (notes.length) list.push({ k: "notices", list: notes });
    const s = r.screens[0];
    if (s) {
      const o = openBeat(c, s.arc, s.beat);
      if (o) { c = o.career; list.push(viewForBeat(c, o.live)); }
    } else if (r.offers[0]) list.push({ k: "menu", id: r.offers[0].person });
    const go = () => { setCareer(c); show(list); };
    // The very first one: say what these are first. Nothing has started until he says go, so "Just the football" loses nothing.
    if (list.length && real && !simpleModeTold()) { setView({ k: "simple", go, no: () => { setCareer(simpleMoment(c0, m)); show([]); } }); setQueue([]); return true; }
    go();
    return list.length > 0;
  }, [facts, rng, setCareer, show, viewForBeat, mapOn, asCareer]);

  const act = {
    arrive: () => { if (career && !moment(career, "arrive:training")) toast("Training: nothing for you today."); },
    /** Arrive at training on a career that is not on screen yet (the Start button). */
    arriveWith: (c: CareerState, force?: string) => { if (!moment(c, "arrive:training", facts, [], force)) toast("Training: nothing for you today."); },
    nextMorning: () => {
      if (!career) return;
      const e = endOfDay(career, rng);
      if (!moment(e.career, "arrive:training", facts, e.notices)) toast("Next morning: a normal day.");
    },
    saturday: (scored: boolean) => {
      if (!career) return;
      const f = { ...facts, lastGoals: scored ? 1 : 0, lastRating: scored ? 7.6 : 6.4, lastWon: scored, lastLost: !scored };
      const e = endOfDay(career, rng);
      const c = { ...e.career, week: e.career.week + 1 };
      if (!moment(c, "after-match", f, e.notices)) toast(scored ? "Saturday: you scored. Nothing waiting on it." : "Saturday: no goal.");
    },
    thursday: () => {
      if (!career) return;
      const e = endOfDay(career, rng);
      let c = turnWeek(e.career, rng);
      const r = arcMoment(c, "arrive:training", { rng, facts });
      c = r.career;
      setCareer(c);
      const den = Object.values(arcsOf(c)).map((x) => x.cast.kitman).find(Boolean) ?? "staff:kitman";
      const list: StoryView[] = [];
      if (e.notices.length || r.notices.length) list.push({ k: "notices", list: [...e.notices, ...r.notices] });
      if (r.screens[0]) { const v = open(c, r.screens[0].arc, r.screens[0].beat); if (v) list.push(v); }
      else list.push({ k: "menu", id: r.offers[0]?.person ?? den });
      show(list);
    },
    seasonEnd: () => { if (career && !moment({ ...career, week: Math.max(career.week, SEASON_WEEKS) }, "season-end")) toast("Season end: nothing for the story."); },
    /** Skip seasons. Thursdays are played for you by the dice; it stops when the story has something for you. */
    skip: (seasons: number) => {
      if (!career) return;
      let c = endOfDay(career, rng).career;
      const target = c.season + seasons;
      const notes: ArcNotice[] = [];
      let nights = 0;
      const neutral = { lastRating: 6.9, lastGoals: 0, lastWon: false, lastLost: false };
      for (let guard = 0; guard < 60 * seasons + 60; guard++) {
        if (c.week >= SEASON_WEEKS) {
          const r = arcMoment(c, "season-end", { rng, facts: neutral });
          c = r.career; notes.push(...r.notices);
          if (r.screens[0]) {
            const v = open(c, r.screens[0].arc, r.screens[0].beat);
            show([...(notes.length || nights ? [{ k: "notices" as const, list: summary(notes, nights) }] : []), ...(v ? [v] : [])]);
            return;
          }
        }
        c = turnWeek(c, rng);
        let r = arcMoment(c, "after-match", { rng, facts: neutral });
        c = r.career; notes.push(...r.notices.filter((n) => n.kind !== "objective" || n.title !== "Objective missed" || true));
        r = arcMoment(c, "arrive:training", { rng, facts: neutral });
        c = r.career; notes.push(...r.notices);
        if (r.screens[0] || r.offers[0]) {
          setCareer(c);
          const v = r.screens[0] ? openBeatView(c, r.screens[0].arc, r.screens[0].beat) : { k: "menu" as const, id: r.offers[0].person };
          show([...(notes.length || nights ? [{ k: "notices" as const, list: summary(notes, nights) }] : []), ...(v ? [v] : [])]);
          return;
        }
        // Thursdays on pitch two, played for you.
        for (const [arcId, run] of Object.entries(arcsOf(c))) {
          const den = run.cast.kitman;
          if (!den) continue;
          for (const bb of bubblesFor(c, den, neutral)) {
            if (bb.gold) continue;
            const a = autoBeat(c, arcId, bb.beat, { rng, facts: neutral, pick: () => 0 });
            if (a) { c = a.career; nights++; }
          }
        }
        if (c.season >= target && c.week >= 2) break;
      }
      setCareer(c);
      show(notes.length || nights ? [{ k: "notices", list: summary(notes, nights) }] : []);
      toast(`Season ${c.season}, week ${c.week}.`);
      function summary(list: ArcNotice[], n: number): ArcNotice[] {
        const run = arcsOf(c)["arc-hundred-balls"];
        return [...(n ? [{ kind: "remind" as const, arc: "arc-hundred-balls", title: "Thursdays on pitch two", text: `${n} Thursday${n === 1 ? "" : "s"} played for you by the dice while you skipped. Your best is ${run?.v.best ?? 0}.`, w: 0, who: (career && personInfo(career, "staff:kitman")?.short) || "the kit man" }] : []), ...list.slice(-6)];
      }
      function openBeatView(cc: CareerState, arc: string, beat: string): StoryView | null {
        const o = openBeat(cc, arc, beat);
        if (!o) return null;
        setCareer(o.career);
        return viewForBeat(o.career, o.live);
      }
    },
    /** Test pages (job H): open any beat of any story now, starting the story if it has not started. */
    openAt: (arc: string, beat: string, base?: CareerState): boolean => {
      const c = base ?? career;
      if (!c) return false;
      const o = forceBeat(c, arc, beat);
      if (!o) { toast("Its people cannot be cast in this career."); return false; }
      setCareer(o.career);
      show([viewForBeat(o.career, o.live)]);
      return true;
    },
    /** Test page: start this story now at training (its first beat), whatever its start rules say;
     *  with `beat`, jump straight to that beat once it has started (the games' screens). */
    story: (arcId: string, beat?: string, c0: CareerState | null = career) => {
      if (!c0) return;
      if (!beat) { if (!moment(c0, "arrive:training", facts, [], arcId)) toast("That story could not start here."); return; }
      const r = arcMoment(c0, "arrive:training", { rng, facts, force: arcId });
      const v = open(r.career, arcId, beat);
      if (v) show([v]); else toast("That beat could not open.");
    },
    menu: (id: string) => setView({ k: "menu", id }),
    phone: (tab: "promises" | "stories" = "promises") => setView({ k: "phone", tab }),
    close: () => { setView(null); setQueue([]); },
  };

  // ── Playing a screen ──

  const onOffer = (o: RoundOffer) => {
    if (!career) return;
    const v = open(career, o.arc, o.beat);
    if (v) setView(v);
  };

  const talkChoose = (id: string, timedOut = false) => {
    if (!career || view?.k !== "talk") return;
    const s = reply(career, view.b, id);
    let c = s.career;
    // a reply can lead to a cut scene (an outcome's own wins): it plays after the choice, before what follows
    if (s.step.kind === "node") { setCareer(c); setView(behindCut(c, view.b, choiceCutscene(view.b, id), { k: "talk", b: s.step.live, live: nodeLive(c, s.step.live, facts), before: c })); return; }
    if (s.step.kind === "activity") { setCareer(c); setView(behindCut(c, view.b, choiceCutscene(view.b, id), { k: "activity", b: s.step.live, activity: s.step.activity, before: c })); return; }
    const r = playEnding(c, s.step.live, s.step.end, { rng, facts });
    c = r.career;
    setCareer(c);
    setView(behindCut(c, view.b, choiceCutscene(view.b, id, r.outcome), { ...view, b: s.step.live, picked: { choiceId: id, result: r.result, timedOut }, extras: r.extras }, r.result.text));
  };

  const activityResult = (res: ActivityResult) => {
    if (!career || view?.k !== "activity") return;
    const s = activityDone(career, view.b, res);
    const c = s.career;
    setCareer(c);
    if (s.step.kind === "node") setView({ k: "talk", b: s.step.live, live: nodeLive(c, s.step.live, facts), before: c });
    else if (s.step.kind === "end") {
      const r = playEnding(c, s.step.live, s.step.end, { rng, facts });
      setCareer(r.career);
      setView(behindCut(r.career, view.b, choiceCutscene(view.b, null, r.outcome), { k: "notices", list: [{ kind: "ignored", arc: view.b.arc, title: "Done", text: r.result.text, w: 0 }] }, r.result.text));
    }
  };

  const cardChoose = (id: string) => {
    if (!career || view?.k !== "card") return;
    const r = playCard(career, view.b, id, { rng, facts });
    if (!r) return;
    setCareer(r.career);
    setView(behindCut(r.career, view.b, choiceCutscene(view.b, null, r.outcome), { ...view, picked: { choiceId: id, result: r.result }, extras: r.extras }, r.result.text));
  };

  const inviteChoose = (a: string) => {
    if (!career || view?.k !== "invite") return;
    const r = inviteAnswer(career, view.b, a, { rng, facts });
    if (r.live) { setCareer(r.career); setView({ k: "talk", b: r.live, live: nodeLive(r.career, r.live, facts), before: r.career }); return; }
    if (r.ended) {
      setCareer(r.ended.career);
      const b = view.b;
      setView(behindCut(r.ended.career, b, choiceCutscene(b, null, r.ended.outcome), { k: "card", b: { ...b, stage: "card" }, live: { ...cardLive(r.ended.career, b, facts), lines: [], choices: [] }, picked: { choiceId: a, result: r.ended.result }, extras: r.ended.extras, post: "empty-chair" }, r.ended.result.text));
    }
  };

  /** Story shapes (job L): pick up, or let it ring. */
  const ringChoose = (a: "answer" | "ignore") => {
    if (!career || view?.k !== "ring") return;
    const b = view.b;
    const r = ringAnswer(career, b, a, { rng, facts });
    if (r.live) { setCareer(r.career); setView(viewForBeat(r.career, r.live)); return; }
    if (r.missed) { setCareer(r.career); setView({ k: "notices", list: [{ kind: "ignored", arc: b.arc, title: b.event.template === "text-thread" ? "Left on read" : "Missed call", text: r.missed, w: 0 }] }); return; }
    if (r.ended) {
      setCareer(r.ended.career);
      setView({ k: "card", b: { ...b, stage: "card" }, live: { ...cardLive(r.ended.career, b, facts), lines: [], choices: [] }, picked: { choiceId: "@let-it-ring", result: r.ended.result }, extras: r.ended.extras });
    }
  };

  /** The cut scene ended or was skipped: on to what it was in front of. */
  const cutsceneDone = () => {
    if (view?.k !== "cutscene") return;
    if (view.play && career) {
      const b = view.play;
      const r = playCard(career, b, b.event.choices[0].id, { rng, facts });
      if (r) {
        setCareer(r.career);
        setView({ k: "card", b, live: cardLive(r.career, b, facts), picked: { choiceId: b.event.choices[0].id, result: r.result }, extras: r.extras });
        return;
      }
    }
    if (view.then) setView(view.then); else next();
  };

  return { view, setView, queue, act, onOffer, talkChoose, activityResult, cardChoose, inviteChoose, ringChoose, cutsceneDone, next };
}

export type Story = ReturnType<typeof useStory>;

/** The round menu over pitch two, with the story's bubbles. */
function MenuStage({ career, id, reply: rep, onOffer, onLine, onClose, facts }: { career: CareerState; id: string; reply?: RoundReply | null; onOffer: (o: RoundOffer) => void; onLine: (r: RoundReply) => void; onClose: () => void; facts: FactOverride }) {
  const [ref, size] = useStageSize<HTMLDivElement>();
  const bubbles = bubblesFor(career, id, facts);
  const offers: RoundOffer[] = bubbles.map((x) => ({ id: `${x.arc}:${x.beat}`, ...x }));
  const kid = !id.startsWith("staff:") && id !== "mgr";
  const still = kid ? STORY_STILLS["pitch2-kid"] : STORY_STILLS["pitch2-den"];
  const placed = placeStill(size.w, size.h, still, Math.max(0.3, (size.h - 424) / size.h), 1);
  const head = pointOn(placed, still.focus.x, still.focus.y);
  const menu = roundMenuFor(career, id, offers);
  const gold = bubbles.find((x) => x.gold) ?? bubbles[0];
  const run = gold ? arcsOf(career)[gold.arc] : undefined;
  const beat = gold ? beatOf(arcById(gold.arc)!, gold.beat) : undefined;
  const setup = beat?.event.setup[0] && run ? beat.event.setup.map((s) => s).join(" ") : "";
  const info = personInfo(career, id);
  const filled = setup ? setup.replace(/\{kitman\.short\}|\{kitman\.name\}/g, personInfo(career, run?.cast.kitman ?? "")?.short ?? "He").replace(/\{kid\.(name|short)\}/g, info?.short ?? "He").replace(/\{if [^}]+\}[\s\S]*?\{\/if\}/g, "").trim() : "";
  return (
    <div ref={ref} className="relative h-full overflow-hidden bg-[#070d18]" data-story-menu={id}>
      <div className="absolute" style={{ left: placed.left, top: placed.top, width: placed.width, height: placed.height, backgroundImage: `url(${still.src})`, backgroundSize: "100% 100%" }} />
      {gold && <div className="dd-story" style={{ position: "absolute" }}><span className="t">◆ {arcById(gold.arc)?.title}</span><span className="b">{beat?.n ? `Beat ${beat.n} of 7` : gold.chip}</span></div>}
      <RoundMenu menu={menu} anchor={{ x: head.x, y: head.y + placed.height * 0.02 }} size={size} onOffer={onOffer}
        onPick={(line) => { const r = playRoundLine(career, id, line, Math.random); onLine({ text: r.reply, delta: r.delta, key: Date.now() }); }}
        onClose={onClose} reply={rep}
        card={gold ? { kicker: kid ? "Pitch two · after training" : gold.gold ? "Pitch two · after training" : "Thursday · pitch two", text: gold.gold ? filled : gold.hint, hint: gold.gold ? "Tap a bubble. The gold one is him offering something, and it's gone tomorrow." : undefined } : undefined} />
    </div>
  );
}

/** What the phone shows while a story screen is up. */
/** Den and the gaffer speak the line on screen (lib/star/life/voice.ts): a node's words, an
 *  ending's words, a card's outcome. A new screen stops the last clip. */
function useStoryVoice(shown: StoryView | null, career: CareerState | null, /** The words are on the screen (they wait for the 3D place; so does the voice). */ up = true) {
  const v = up ? shown : null;
  const key = !v ? "" : v.k === "talk" ? `${v.b.beat}|${v.b.node}|${v.b.round}|${v.picked ? "end" : ""}` : v.k === "card" ? `${v.b.beat}|card|${v.picked?.choiceId ?? ""}` : v.k;
  useEffect(() => {
    if (!v) { stopVoice(); return; }
    // Only this story's own people speak in their recorded voices (pool.ts: Den's voice is Den's).
    if ("b" in v && career) voiceCast(Object.values(v.b.cast).map((id) => personInfo(career, id)?.pool?.id ?? "").filter(Boolean));
    if (v.k === "talk") {
      if (v.picked) { const end = v.b.lastReply?.end; if (end) speak(`${v.b.beat}.end.${end}.`, v.picked.result.text); else stopVoice(); }
      else speak([`${v.b.beat}.${v.b.node}.`, ...(v.b.round === 1 ? [`${v.b.beat}.setup`] : [])], v.live.lines.join(" "));
    } else if (v.k === "card" && v.picked) {
      const i = v.b.event.choices.findIndex((c) => c.id === v.picked!.choiceId);
      if (i >= 0) speak(`${v.b.beat}.choice${i}.out`, v.picked.result.text); else stopVoice();
    } else if (v.k !== "activity") stopVoice();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => () => stopVoice(), []);
}

/** Job P: the phone scene a beat plays as (lib/star/life/phoneScene.ts), or null when it is not a phone beat. */
export function phoneBeat(b: BeatLive): PhoneScene | null {
  const def = beatOf(arcById(b.arc)!, b.beat);
  const who = b.cast[b.event.speaker ?? ""] ?? "";
  return phoneSceneOfEvent(b.event as unknown as Parameters<typeof phoneSceneOfEvent>[0], def?.stage, who ? roleOf(who) : "", b.beat);
}
/** Who is on the other end of a phone beat: the person the scene's words say rings, texts or posts
 *  ("Mark from the Daily Whistle rings you, not your agent"), else the beat's speaker. The words are the
 *  story's; this only picks whose name and face the phone shows (seen 28 Nov: the agent's face on the
 *  reporter's call). */
const CALLERS = new Map<string, string>();
function phoneCaller(career: CareerState, b: BeatLive, lines: string[]): string {
  const key = threadKey(b.arc, b.beat, b.opened);
  const kept = CALLERS.get(key);
  if (kept !== undefined) return kept;
  const speaker = b.cast[b.event.speaker ?? ""] ?? "";
  const text = lines.join(" ");
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  let best = "", at = Infinity;
  for (const id of Object.values(b.cast)) {
    const info = personInfo(career, id);
    for (const n of [info?.name, info?.short].filter((x): x is string => !!x && x.length > 1)) {
      const m = new RegExp(`${esc(n)}(?:'s)?(?: from the [^.,]+?)? (?:rings|texts|sends|has sent|posts|again)|(?:text|message|call|photo|picture) from ${esc(n)}|It's ${esc(n)}\\b`).exec(text);
      if (m && m.index < at) { at = m.index; best = id; }
    }
  }
  CALLERS.set(key, best || speaker);
  return best || speaker;
}
const cardStrip = (b: BeatLive) => { const s = storyStrip(b); return { title: s.title, beat: s.beat, when: b.when }; };

/** How a talk is shown (job H): the beat's stage word, on a page that asks for it.
 *  `stages`: game screens and phone beats; `world3d`: "3d" beats in 3D too. */
export interface StageOpts { stages?: boolean; world3d?: boolean; /** Test page: after your answer, hand the talk over to a stand-in cut scene in the same scene. */ demoCut?: boolean;
  /** Test page (job P): where you are when your phone goes, in place of the beat's own place word ("driving"). */ phoneAt?: string }

type TalkView = Extract<StoryView, { k: "talk" }> & { /** A moment with its own words and answers but no back and forth (the book's cards): said the same way. */ card?: boolean };

/** A card's moment as a talk (25 Dec 2026: 396 of the book's 872 beats still opened a dark card over the picture): the
 *  same place, words and answers as every other talk. A letter keeps its paper (StoryCardScreen). */
function cardAsTalk(v: Extract<StoryView, { k: "card" }>, career: CareerState): TalkView | null {
  if (v.post || beatOf(arcById(v.b.arc)!, v.b.beat)?.look?.note) return null;
  return { k: "talk", card: true, b: v.b, live: v.live, before: career, extras: v.extras, picked: v.picked ? { ...v.picked, timedOut: false } : undefined };
}
/** Is he standing there, in a card's moment? Only when its words put him there: named by the page, and not only as who
 *  wrote the letter, sent the parcel or has already gone. Otherwise it is you, in the place. */
const FAR = /\b(?:letter|parcel|envelope|postcard|note|headed paper|texts?|texted|text(?:ed)? you|sent|rang|rings|email(?:ed)?|voicemail|website|poster|photo|left it|has gone|had gone|has left|moved to|on the (?:radio|telly|news|phone))\b/i;
function heIsThere(b: BeatLive): boolean {
  const slot = b.event.speaker ?? "";
  if (!slot) return false;
  // (what the page calls him: "your mum", "the gaffer"; at her place she is in)
  const called = [...(CALLED[roleOf(b.cast[slot] ?? "")] ?? [])].map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const role = called ? new RegExp(`\\b(?:${called})\\b(?!['\u2019]s)|\\bat (?:${called})['\u2019]s\\b`, "i") : null;
  const does = /^(?:He|She) (?!was|has|had|is on|says it)[a-z]+s\b/;
  const named = new RegExp(`\\{${slot}\\.(?:short|name|first)\\}(?!['\u2019]s)`);
  return b.event.setup.join(" ").split(/(?<=[.!?]["\u201d]?)\s+|\{\/if\}/).some((s) => (named.test(s) || role?.test(s) || does.test(s.replace(/^(?:\{if [^}]*\})+/, ""))) && !FAR.test(s));
}

/** How this talk is shown: on his phone, on a game screen, as a video call, in the 3D place it happens in, or (3D off,
 *  or no such place) on a still. Worked out once, for the picture and for the voice that waits for it. */
function talkPlan(v: TalkView, career: CareerState, o: { stages?: boolean; world3d?: boolean; fail3d: boolean }) {
  // Where it happens and how it is shown (job H): the beat's stage word and its place word
  // (lib/star/life/places.ts). Never the garden tree unless it is the garden.
  const beatDef = beatOf(arcById(v.b.arc)!, v.b.beat);
  const stage = o.stages || o.world3d ? beatDef?.stage : undefined;
  const speakerPerson = v.b.cast[v.live.event.speaker ?? ""] ?? "";
  const speakerRole = speakerPerson ? roleOf(speakerPerson) : "teammate";
  // (a moment of a match is on the pitch, whatever corridor the book files it under)
  const at = v.card && beatDef?.gameScreen === "match" ? "stadium:pitch" : v.live.event.place;
  const place = placeFor(at);
  const phone = phoneBeat(v.b);
  // On a game screen the scene's words sit on the screen, over the paper, and the talk keeps only what is said.
  const split = splitLines(v.live);
  const onScreen = o.stages && !v.card && stage === "screen" && beatDef?.gameScreen && beatDef.gameScreen !== "game";
  const screenWorld = onScreen && beatDef ? gameScreenFor(beatDef.gameScreen, v.picked ? career : v.before, beatDef, v.before, v.live.lines.join(" ") + " " + v.b.event.setup.join(" "), split.said ? split.narration.join(" ") : "", !!v.picked) : null;
  // FULL 3D (Harry, 28 Nov): a talk in person happens in the real 3D place (places.ts area), the person in it;
  // a call or a text shows you in the 3D place you are in, with your phone; a video call is two 3D places.
  // (a talk tagged "phone" with no phone in it (phoneScene.ts): a letter, a paper, someone in the room)
  const inPerson = v.live.event.template === "talk-scene" && (stage !== "screen" || !!v.card);
  const onPhone = !inPerson && (stage !== "screen" || !!v.card);
  const alone = !!v.card && !heIsThere(v.b);
  const video = !v.card && !!o.world3d && !o.fail3d && v.live.event.template === "phone-call" && isVideoCall("phone-call", v.live.event.place, speakerRole, v.b.event.setup.join(" "));
  const area = inPerson ? place.def.area : whereYouAre(at);
  const live3d = !!o.world3d && !o.fail3d && !screenWorld && !video && !!area && (inPerson || onPhone);
  return { speakerPerson, at, alone, place, phone, split, screenWorld, inPerson, video, area, live3d, /** There is a 3D place the words wait for. */ waits: !phone && !screenWorld && (video || live3d) };
}

export function StoryScreen({ story, career, facts, setCareer, allowDice, stages, world3d, demoCut, quiet, phoneAt }: { story: Story; career: CareerState; facts: FactOverride; setCareer: (c: CareerState) => void; allowDice?: boolean; /** Under a cut scene: drawn, not spoken. */ quiet?: boolean } & StageOpts): ReactNode {
  const v = story.view;
  const [fail3d, setFail3d] = useState(false);
  // the words, the voice and the 3D place of a talk, tied together (talkStage.ts)
  const talkStage = useTalkStage();
  const wordsUp = useWordsUp(talkStage);
  const t: TalkView | null = v?.k === "talk" ? v : v?.k === "card" ? cardAsTalk(v, career) : null;
  const plan = t ? talkPlan(t, career, { stages, world3d, fail3d }) : null;
  useStoryVoice(quiet ? null : v, career, !plan?.waits || wordsUp);
  if (!v) return null;
  if (v.k === "menu") {
    return <MenuStage career={career} id={v.id} reply={v.reply} facts={facts} onOffer={story.onOffer}
      onLine={(r) => story.setView({ k: "menu", id: v.id, reply: r })} onClose={story.next} />;
  }
  // the cut scene plays over the screen it leads to (mounted underneath), so it fades in and out over a
  // picture, never black (and over the live 3D talk once job H passes its frame as `from`)
  if (v.k === "cutscene") return (
    <div className="relative h-full w-full">
      {v.then && v.then.k !== "cutscene" && <div className="pointer-events-none absolute inset-0"><StoryScreen story={{ ...story, view: v.then }} career={career} facts={facts} setCareer={setCareer} allowDice={allowDice} quiet /></div>}
      <StoryCutscene key={`${v.id}-${JSON.stringify(v.ctx.lines ?? [])}`} id={v.id} ctx={v.ctx} from={v.from} startAt={v.startAt} career={careerLook(career)} onDone={story.cutsceneDone} />
    </div>
  );
  if (v.k === "simple") return <SimpleModeCard career={career} onKeep={v.go} onFootball={v.no} />;
  if (v.k === "phone") return <PhoneLog career={career} tab={v.tab} onTab={(t) => story.setView({ k: "phone", tab: t })} onClose={story.act.close} />;
  if (v.k === "notices") return <NoticeScreen career={career} notices={v.list} onContinue={story.next} />;
  if (v.k === "invite") return <InviteScreen career={career} b={v.b} onAnswer={story.inviteChoose} />;
  if (v.k === "ring") return <RingScreen career={career} b={v.b} onAnswer={story.ringChoose} />;
  if (v.k === "card" && !v.post) {
    // job P: a text, a call, a post reaches you on the 3D phone in your hand, never a card
    const ps = phoneBeat(v.b);
    if (ps) {
      const who = phoneCaller(career, v.b, v.live.lines);
      return <Telltale key={v.live.id} career={career} live={v.live} clock="off" keepColour hideAsk
        world={<StoryPhone key={v.live.id} career={career} live={v.live} scene={ps} thread={threadKey(v.b.arc, v.b.beat, v.b.opened)} personId={who} where={whereYouAre(phoneAt ?? v.live.event.place)} place={phoneAt ?? v.live.event.place}
          picked={v.picked} onChoose={story.cardChoose} no3d={!world3d || fail3d} onFail={() => setFail3d(true)} />}
        story={cardStrip(v.b)} afterExtra={v.extras ? <AfterCards extras={v.extras} /> : undefined}
        onChoose={(id) => story.cardChoose(id)} picked={v.picked ? { ...v.picked, timedOut: false } : null} onContinue={story.next} />;
    }
  }
  if (v.k === "card" && !t) {
    // a letter, a text, a post: you in the 3D place you are in when it reaches you (job H: full 3D)
    const where = world3d && !fail3d && !v.post ? whereYouAre(v.live.event.place) : null;
    const cardWorld = where ? <LivePlace3D career={career} area={where} place={v.live.event.place} personId={null} speaker="them" onFail={() => setFail3d(true)} /> : undefined;
    return <StoryCardScreen career={career} b={v.b} live={v.live} picked={v.picked} extras={v.extras} post={v.post} onChoose={story.cardChoose} onContinue={story.next} world={cardWorld} />;
  }
  if (v.k === "activity") {
    return <ActivityHost key={`${v.b.beat}-${v.b.round}`} career={career} live={v.b} activity={v.activity} callerLines={callerLines(v.b.arc, v.activity)} onDone={story.activityResult}
      allowDice={allowDice} onDice={() => story.activityResult(diceActivity(career, v.b, v.activity, Math.random))} />;
  }
  // A talk, or a moment told the same way.
  if (!t) return null;
  const strip = storyStrip(t.b);
  const node = talkNode(t.b);
  const storyProps = { title: strip.title, beat: strip.beat, round: t.b.round, when: t.b.round === 1 ? t.b.when : undefined, note: t.b.note };
  const after = t.extras ? <AfterCards extras={t.extras} /> : undefined;
  const { speakerPerson, place, phone: ps, split, screenWorld, inPerson, at, alone, video, area, live3d, waits } = plan!;
  // one talk screen and one place for the whole beat: the scene stays up from the first line to the last
  const beatKey = threadKey(t.b.arc, t.b.beat, t.b.opened);
  const replyFeel = (id: string) => { const r = node?.replies?.find((x) => x.id === id); return r ? { mood: r.mood, feel: r.feel } : undefined; };
  const shared = { career: t.picked ? career : t.before, clock: "off" as const, keepColour: true, story: storyProps, afterExtra: after, onChoose: t.card ? (id: string) => story.cardChoose(id) : story.talkChoose, picked: t.picked, onContinue: story.next, replyFeel, nodeFeel: node?.feel };
  // job P: a text, a call, a FaceTime or a post plays on the 3D phone in your hand
  if (ps) {
    return <Telltale key={beatKey} {...shared} live={t.live} hideAsk
      world={<StoryPhone career={career} live={t.live} scene={ps} thread={beatKey} personId={phoneCaller(career, t.b, t.live.lines)} where={whereYouAre(phoneAt ?? t.live.event.place)} place={phoneAt ?? t.live.event.place}
        picked={t.picked} onChoose={(id) => story.talkChoose(id)} no3d={!world3d || fail3d} onFail={() => setFail3d(true)} />} />;
  }
  if (screenWorld || live3d || video) {
    const live = screenWorld && split.said ? { ...t.live, lines: [split.said] } : t.live;
    const world = screenWorld
      ?? (video ? <VideoCall career={career} personId={speakerPerson} name={personInfo(career, speakerPerson)?.short ?? "Unknown"} youAt={whereYouAre(t.live.event.place) ?? { kind: "home" }} youPlace={t.live.event.place} stage={talkStage} />
      : live3d && area ? <LivePlace3D career={career} area={area} place={at} personId={inPerson && !alone ? speakerPerson : null} noPhone={inPerson} speaker={t.picked ? "you" : "them"} demoCut={demoCut} stage={talkStage} onFail={() => setFail3d(true)} />
      : undefined);
    return <Telltale key={beatKey} {...shared} live={live} backdropZoom={1} face={<StoryFace career={career} id={speakerPerson} size={124} />} world={world} stage={waits ? talkStage : undefined} waits={waits} alone={alone} />;
  }
  if (screenFor(t.live.event) === "dial") {
    return <ToneDial key={t.live.id} career={t.picked ? career : t.before} live={t.live} story={{ ...storyProps, noClock: "No clock · he's in no hurry" }} afterExtra={after}
      sceneImage={t.b.beat === "b2-the-gaffer" ? `${K}corridor-gaffer.webp` : undefined} face={<StoryFace career={career} id={t.b.cast[t.live.event.speaker ?? ""] ?? ""} size={64} />}
      onChoose={(id) => story.talkChoose(id)} picked={t.picked ? { choiceId: t.picked.choiceId, result: t.picked.result, before: t.before } : null} onContinue={story.next} />;
  }
  const door = t.b.beat === "b4-the-door" ? <ChalkDoor career={career} best={Number(arcsOf(career)[t.b.arc]?.v.best ?? 0)} nights={Number(arcsOf(career)[t.b.arc]?.v.nights ?? 0)} cut={personInfo(career, t.b.cast.kitman ?? "")?.pool?.stills?.cut} /> : undefined;
  void setCareer;
  // No 3D here (3D off on this page, or the place has none yet: places.ts `need`): the kit man's own
  // still where it is of this place, else no picture at all. Never a flat drawn stand-in.
  const still = door || t.live.event.template !== "talk-scene" ? undefined : stillFor(t.b, career, place.def.kind);
  return <Telltale key={beatKey} {...shared} live={t.live} backdropZoom={1} face={<StoryFace career={career} id={speakerPerson} size={124} />} backdrop={still} world={door} />;
}
