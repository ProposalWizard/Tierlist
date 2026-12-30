"use client";
/**
 * STORY MODE: "Half Each" (Harry, 25 Dec 2026: "make story mode separate from career … a movie-level amazing plot").
 * One lad, two boots, nine months. Its own mode and its own save (lib/star/storyMode/save.ts); the career never knows.
 *
 *   StoryMode    which page is up: the cover, the chapters, a chapter playing, what you did, an ending
 *   LevelMap     between two stretches of it: the levels, their stars, one button (lib/star/storyMode/levels.ts)
 *   ScenePlayer  a chapter playing (player.ts says what comes next)
 *   StoryStage   the 3D places and people behind the words
 *   MatchSlot    the football
 *
 * The words are plain text anybody can change: lib/star/storyMode/script/*.txt (docs/story-mode/HOW_TO_WRITE_IT.md).
 * Test page: /star-story-mode-dev.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import raw from "@/lib/star/storyMode/book.json";
import type { StoryBook, StoryState } from "@/lib/star/storyMode/types";
import { afterCredits, nextChapter, startStory } from "@/lib/star/storyMode/run";
import { atChapter, atEnding, atScene, browserStore, readSave, writeSave, type Fork, type StorySave, type StoryStore } from "@/lib/star/storyMode/save";
import { again, backToMap, breaks, keepStars, latest, starsFor, withStars } from "@/lib/star/storyMode/levels";
import { pitchFont } from "@/components/star/ui/pitchFont";
import { stopStorySound } from "./storySound";
import LevelMap from "./LevelMap";
import MatchSlot from "./MatchSlot";
import ScenePlayer, { type ScenePlayerProps } from "./ScenePlayer";
import { ChapterEnd, Chapters, Cover, Credits, EndingName, Endings, Found } from "./Pages";
import "./storyMode.css";

export const HALF_EACH = raw as unknown as StoryBook;

type At =
  | { at: "cover" } | { at: "chapters" } | { at: "endings" } | { at: "found" }
  | { at: "play"; from: StoryState; run: number; after?: boolean }
  | { at: "map"; from?: { chapter: number; scene: string }; fresh?: string[]; run: number }
  | { at: "level"; id: string }
  | { at: "chapter-end"; from: StoryState; st: StoryState; chapter: number; next: number | null }
  | { at: "name"; id: string; st: StoryState } | { at: "credits"; id: string; st: StoryState };

export interface StoryModeProps {
  onExit?: () => void;
  book?: StoryBook;
  /** Test pages: start here at once (nothing is saved from it unless `store` says so). */
  from?: StoryState | null;
  store?: StoryStore;
  auto?: ScenePlayerProps["auto"];
  fast?: ScenePlayerProps["fast"];
  noMatch?: boolean;
  flat?: boolean;
  onPlayer?: ScenePlayerProps["onPlayer"];
  /** Test pages: which page is up. */
  onPage?: (at: string) => void;
  /** Test pages: open on this page instead of the cover. */
  openAt?: "chapters" | "endings" | "found" | "end" | "map";
  /** Come back to the map between stretches. Off when a test page opens one scene or chapter (`from`), unless it asks. */
  map?: boolean;
}

export default function StoryMode({ onExit, book = HALF_EACH, from, store = browserStore, auto, fast, flat, noMatch, onPlayer, onPage, openAt, map = !from }: StoryModeProps) {
  const [save, setSave] = useState<StorySave | null>(null);
  const runs = useRef(0);
  const [at, setAt] = useState<At>(() => (from ? { at: "play", from, run: 0 } : openAt === "end" ? { at: "name", id: "each", st: { ...startStory(book, 8), flags: { marvClub: "city", halfEach: true } } } : openAt === "map" ? { at: "map", run: 0 } : { at: openAt ?? "cover" }));
  // read after the first paint: the server has no save
  useEffect(() => { setSave(readSave(book, store)); }, [book, store]);
  const keep = useCallback((f: (s: StorySave) => StorySave) => setSave((s) => { const n = f(s ?? readSave(book, store)); writeSave(n, store); return n; }), [book, store]);
  useEffect(() => { onPage?.(at.at); }, [at, onPage]);
  useEffect(() => stopStorySound, []);

  const play = useCallback((st: StoryState, after?: boolean) => setAt({ at: "play", from: st, run: ++runs.current, after }), []);
  const chapter = useCallback((st: StoryState) => { keep((s) => atChapter(s, st)); play(st); }, [keep, play]);
  const begin = useCallback((n: number) => chapter(save?.starts[n] ?? startStory(book, n)), [book, chapter, save]);
  const fork = useCallback((f: Fork) => { if (f.id === "wall") chapter(f.st); else play(f.st); }, [chapter, play]);
  const cover = useCallback(() => setAt({ at: "cover" }), []);
  // the map: where you are, and the stars of what you have just played
  const stops = useMemo(() => breaks(book), [book]);
  const toMap = useCallback((was?: StoryState, st?: StoryState) => setAt({
    at: "map", run: ++runs.current, from: was && { chapter: was.chapter, scene: was.scene },
    fresh: was && st ? Object.keys(book.matches).filter((id) => st.flags[`${id}.goals`] !== undefined && was.flags[`${id}.goals`] === undefined) : undefined,
  }), [book]);
  /** The very first scene, untouched: straight in, the map comes after it. */
  const fresh = !!save && !save.endings.length && (!save.now || (save.now.chapter === 1 && save.now.scene === book.chapters[0].scenes[0]));
  const credits = useCallback(() => setAt((a) => (a.at === "name" ? { at: "credits", id: a.id, st: a.st } : a)), []);
  const creditsDone = useCallback(() => setAt((a) => {
    if (a.at !== "credits") return a;
    const st = afterCredits(book, a.st);
    return st ? { at: "play", from: st, run: ++runs.current, after: true } : { at: "found" };
  }), [book]);

  return (
    <div className={`sty ${pitchFont.variable}`} data-story-mode={at.at}>
      {!save ? null
        : at.at === "cover" ? <Cover book={book} save={save} onExit={onExit} onChapters={() => setAt({ at: "chapters" })} onEndings={() => setAt({ at: "endings" })} onMap={fresh ? undefined : () => toMap()} onPlay={() => (save.now ? (fresh || !map ? play(save.now) : toMap()) : begin(1))} />
        : at.at === "chapters" ? <Chapters book={book} save={save} onBack={cover} onPick={(n) => (save.now?.chapter === n ? play(save.now) : begin(n))} />
        : at.at === "endings" ? <Endings book={book} save={save} onBack={cover} onFork={fork} />
        : at.at === "found" ? <Found book={book} save={save} onDone={cover} onFork={fork} />
        : at.at === "name" ? <EndingName id={at.id} onDone={credits} />
        : at.at === "credits" ? <Credits onDone={creditsDone} />
        : at.at === "chapter-end" ? <ChapterEnd book={book} st={at.st} chapter={at.chapter} next={at.next} onLeave={cover} onNext={() => { const n = nextChapter(book, at.st); if (!n) cover(); else if (map) toMap(at.from, at.st); else chapter(n); }} />
        : at.at === "map" ? <LevelMap key={at.run} book={book} save={save} from={at.from} fresh={at.fresh} onBack={cover} onPlay={() => (save.now ? play(save.now) : begin(1))} onAgain={(id) => setAt({ at: "level", id })} onEndings={() => setAt({ at: "endings" })} />
        : at.at === "level" ? <MatchSlot match={again(book, save, at.id)} flags={latest(book, save).flags} onDone={(r) => { keep((s) => withStars(s, at.id, starsFor(r))); setAt({ at: "map", run: ++runs.current, fresh: [at.id] }); }} />
        : (
          <ScenePlayer key={at.run} book={book} from={at.from} auto={auto} fast={fast} flat={flat} noMatch={noMatch} onPlayer={onPlayer} hint={!at.after && Object.keys(save.starts).length <= 1 && at.from.chapter === 1 && at.from.scene === book.chapters[0].scenes[0]}
            onScene={(st) => {
              if (at.after) return;
              keep((s) => keepStars(book, atScene(book, s, st), st.flags));
              if (map && backToMap(stops, at.from.scene, st.scene)) toMap(at.from, st);
            }}
            onChapterEnd={(st, next) => {
              if (at.after || next === null) { setAt({ at: "found" }); return; }
              // the next chapter is open from now on, even if the app is closed on this page
              const n = nextChapter(book, st);
              if (n) keep((s) => keepStars(book, atChapter(s, n), st.flags));
              setAt({ at: "chapter-end", from: at.from, st, chapter: st.chapter, next });
            }}
            onEnding={(id, st) => { keep((s) => keepStars(book, atEnding(s, id), st.flags)); setAt({ at: "name", id, st }); }}
            onLeave={cover} onRestart={at.after ? undefined : () => { const st = save.starts[at.from.chapter]; if (st) chapter(st); else play(startStory(book, at.from.chapter, at.from)); }} />
        )}
    </div>
  );
}
