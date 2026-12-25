"use client";
/**
 * ONE CHAPTER, PLAYING: the picture, the words, your answers, the matches. The order of things is player.ts; the words
 * are the game's one talk screen (components/star/talk/TalkUI.tsx); the picture is the 3D stage, or the plain light of
 * the place when a phone cannot run it.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { StoryBook, StoryState } from "@/lib/star/storyMode/types";
import { STORY_PEOPLE } from "@/lib/star/storyMode/check";
import { readClock } from "@/lib/star/life/decision";
import TalkUI from "../talk/TalkUI";
import type { HeadOnStage } from "../talk/talkText";
import { StoryPlayer, type PlayerOptions, type SoundLike, type StoryView } from "./player";
import { StoryStage, type LiveStage } from "./StoryStage";
import MatchSlot, { fetchMatch } from "./MatchSlot";
import { ScoreCard } from "./match/Cards";
import type { BackCard } from "./match/StoryMatch";
import "./match/storyMatch.css";
import { Picture } from "./pictures";
import { StoryTitle } from "./Pages";
import { pitchFont } from "@/components/star/ui/pitchFont";
import { storySound } from "./storySound";
import { setSfxOn, useSfxOn } from "@/lib/star/sfx";

export type { LiveStage };
export const NO_STAGE: LiveStage = { open: async () => {}, begin() {}, dir() {}, line() {}, choice() {}, answered() {}, next() {}, leave() {}, back: async () => {}, pause() {}, headOf: () => null, dispose() {} };
/** The score, on the way back: the old number is seen, it turns, the new one is read. */
const BACK_MS = 1900;
export const NO_SOUND: SoundLike = { scene() {}, play() {}, hush() {}, match() {} };

export interface ScenePlayerProps {
  book: StoryBook;
  from: StoryState;
  onScene?: (start: StoryState) => void;
  onChapterEnd: (st: StoryState, next: number | null) => void;
  onEnding: (id: string, st: StoryState) => void;
  onLeave: () => void;
  onRestart?: () => void;
  /** "Tap to go on", once, for somebody who has never played. */
  hint?: boolean;
  /** Pictures instead of the 3D places (test pages; a phone that cannot run them falls back by itself). */
  flat?: boolean;
  /** Test pages. */
  auto?: PlayerOptions["auto"];
  fast?: PlayerOptions["fast"];
  /** Test pages: a match is not shown, whoever drives the page says how it went. */
  noMatch?: boolean;
  onPlayer?: (p: StoryPlayer, stage: LiveStage) => void;
}

export default function ScenePlayer({ book, from, onScene, onChapterEnd, onEnding, onLeave, onRestart, hint, flat, auto, fast, noMatch, onPlayer }: ScenePlayerProps) {
  const [view, setView] = useState<StoryView | null>(null);
  const [paused, setPaused] = useState(false);
  const calls = useRef({ onScene, onChapterEnd, onEnding, onPlayer }); calls.current = { onScene, onChapterEnd, onEnding, onPlayer };
  const player = useRef<StoryPlayer | null>(null);
  const stage = useRef<LiveStage>(NO_STAGE);
  const place = useRef<HTMLDivElement>(null);
  /** The score card on the way back from a match: `read` says it has been up long enough. */
  const [back, setBack] = useState<(BackCard & { read: () => void; done: boolean }) | null>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const st = flat || !place.current ? NO_STAGE : new StoryStage(place.current, { onReady: setLive, onFail: () => setLive(false) }), sound = storySound();
    stage.current = st;
    const p = new StoryPlayer({
      book, stage: st, sound, auto, fast, clock: readClock, onView: (v) => { sound.view(v); setView(v); },
      onScene: (s) => { sound.soon(s.scene); calls.current.onScene?.(s); }, onChapterEnd: (s, n) => calls.current.onChapterEnd(s, n), onEnding: (id, s) => { sound.ending(id); calls.current.onEnding(id, s); },
    });
    player.current = p;
    calls.current.onPlayer?.(p, st);
    p.play(from);
    return () => { p.stop(); sound.leave(); st.dispose(); player.current = null; };
    // one chapter, one player: the parent mounts a new one (key) to start somewhere else
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { player.current?.hold(paused); storySound().pause(paused); }, [paused]);
  const loud = useSfxOn();
  // the match's code comes down while the first people are still talking
  const here = view?.scene ?? null;
  useEffect(() => {
    const kick = here?.steps.find((x) => x.t === "play");
    if (kick?.t === "play" && !auto && !noMatch) fetchMatch(book.matches[kick.match]);
  }, [here, auto, noMatch, book]);
  // the way back: the score card stays while the place gets ready behind it, and goes with the black, one clean cut
  const matchOver = useCallback((r: Record<string, boolean>, b?: BackCard) => {
    let read = () => {};
    if (b) { const p = new Promise<void>((ok) => { read = () => { ok(); setBack((x) => x && { ...x, done: true }); }; }); setBack({ ...b, read, done: false }); window.setTimeout(read, BACK_MS); player.current?.matchDone(r, p); }
    else player.current?.matchDone(r);
  }, []);
  const seen = !!view && !view.black && !view.match;
  const talked = seen || !!back?.done && !!view?.line; // (or the next place is there, or somebody speaks out of the black)
  useEffect(() => { if (talked) setBack(null); }, [talked]);

  // Space goes past a silence (the talk screen has its own keys for a line); Escape stops for a moment
  const silence = !!view?.silence || (!!view && !view.line && !view.answers && !view.match);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); setPaused((x) => !x); }
      else if (!paused && silence && (e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); player.current?.tap(); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [silence, paused]);

  const heard = !!view?.heard, who = view?.speaker ?? null;
  const head = useCallback(() => (who && !heard ? stage.current.headOf(who) : null), [who, heard]);
  const colour = who ? STORY_PEOPLE[who]?.colour : undefined;
  const strip = useMemo(() => <div style={{ height: 40 }} />, []);
  const scene = view?.scene ?? null;
  return (
    <div className="sty-play" data-sty-page="play" data-scene={scene?.id ?? ""} data-speaker={who ?? ""} data-3d={live ? 1 : 0} style={{ "--sty-who": colour } as CSSProperties}>
      {scene && <Picture key={`${scene.place}/${scene.mood}`} name={`place-${scene.place}-${scene.mood}`} mood={scene.mood} />}
      <div ref={place} className="sty-stage" aria-hidden />
      <div className="sty-black" data-on={!view || view.black ? 1 : 0} data-cut={back ? 1 : 0} />
      {view && <>
      {!paused && silence && <button type="button" className="sty-tap" aria-label="Go on" tabIndex={-1} onClick={player.current?.tap} data-sty="tap" />}
      {scene && scene.card && !view.black && <div key={`card/${scene.id}`} className="sty-card0" data-sty-card>{scene.card}</div>}
      {view.title && <div className="sty-drop"><StoryTitle /></div>}
      <TalkUI line={view.line} head={head} answers={view.answers} clock={view.clock} hidden={paused || !!view.match || view.black && !view.line}
        onAdvance={() => player.current?.advance()} onAnswer={(id) => player.current?.pick(id)} strip={strip} />
      {hint && !paused && view.line && !view.answers && <div className="sty-hint">Tap to go on, or just watch.</div>}
      {view.match && !noMatch && <MatchSlot key={view.match.match.id} match={view.match.match} flags={view.match.flags} onDone={matchOver} />}
      {!view.match && <button type="button" className="sty-pause" onClick={() => setPaused(true)} aria-label="Pause" data-sty="pause"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg></button>}
      </>}
      {back && !talked && <div className={`sm sm-back ${pitchFont.variable}`}><ScoreCard kind="back" card={back.card} was={back.was} onSkip={back.read} /></div>}
      {paused && (
        <div className="sty-sheet" role="dialog" aria-modal aria-label="Paused" data-sty-page="paused">
          <div>
            <h3 className="sty-display">Paused</h3>
            <button type="button" className="sty-go" onClick={() => setPaused(false)} data-sty="resume"><b className="sty-display">Carry on</b></button>
            <button type="button" className="sty-second" onClick={() => setSfxOn(!loud)} aria-pressed={loud} data-sty="sound">Sound: {loud ? "on" : "off"}</button>
            {onRestart && <button type="button" className="sty-second" onClick={onRestart} data-sty="restart">Start this chapter again</button>}
            <button type="button" className="sty-second" onClick={onLeave} data-sty="leave">Leave the story</button>
          </div>
        </div>
      )}
    </div>
  );
}
