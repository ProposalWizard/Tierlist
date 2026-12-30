"use client";
/**
 * STORY MODE, for trying it (Half Each, 25 Dec 2026). The list: every scene of every chapter, with the state you want
 * to be in. Nothing here touches your own save.
 *
 *   /star-story-mode-dev                      the list
 *   ?play=1                                   the real thing, from the cover, with your own save
 *   ?scene=spell&ch=5&flags=told=chips,sheet=van   straight into one scene
 *   ?ch=3                                     straight into a chapter
 *   &auto=1                                   plays itself (answers after a second, every chance goes in)
 *   &pick=chips:tell,pen2:no                  which answers auto gives (the first one for the rest)
 *   ?page=chapters|endings|found|end          a page with a made-up save
 *   ?page=map&n=4                            the map, with a made-up story played up to chapter 4 (0 = finished)
 *   ?ch=3&map=1                              a chapter with the map between its stretches
 *   ?page=card&match=firsthalf&to=3-0        the score cards, one after the other (to: the way back, the number turns)
 *   ?page=sound                               every sound, and scenes heard as they play
 *   &bare=1                                   no eye (pictures)
 *   &film=1                                   nothing moves by itself: scripts/story-mode/film.mjs takes a picture of every beat
 *   &kick=1                                   (with film) the real matches are on the screen too, not passed over
 *   &flat=1                                   plain pictures, no 3D
 */
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BroadcastPage, Btn, Label, Panel, PanelGrid } from "@/components/admin/broadcast/BroadcastPage";
import PageGuide from "@/components/admin/PageGuide";
import CardPage from "@/components/star/storyMode/CardPage";
import CastPage from "@/components/star/storyMode/CastPage";
import SoundPage from "@/components/star/storyMode/SoundPage";
import StoryMode, { HALF_EACH } from "@/components/star/storyMode/StoryMode";
import type { FlagValue, StoryState } from "@/lib/star/storyMode/types";
import { answer, nextChapter, played, startStory, step } from "@/lib/star/storyMode/run";
import { keepStars } from "@/lib/star/storyMode/levels";
import { emptySave, type StorySave, type StoryStore } from "@/lib/star/storyMode/save";
import type { StoryPlayer } from "@/components/star/storyMode/player";

const pairs = (s: string | null, sep: RegExp) => Object.fromEntries((s ?? "").split(",").filter(Boolean).map((x) => { const [k, ...v] = x.split(sep); return [k, v.join("=")]; }));
const value = (v: string): FlagValue => (v === "" || v === "yes" || v === "true" ? true : v === "no" || v === "false" ? false : /^-?\d+$/.test(v) ? Number(v) : v);

/** The start of a scene, with these flags. */
function startOf(scene: string | null, ch: string | null, flags: string | null, said: string | null): StoryState | null {
  const sc = scene ? HALF_EACH.scenes[scene] : null;
  const n = Number(ch) || sc?.chapter || 0;
  if (!n) return null;
  const st = startStory(HALF_EACH, n);
  const f = Object.fromEntries(Object.entries(pairs(flags, /=/)).map(([k, v]) => [k, value(v)]));
  return { ...st, ...(sc ? { scene: sc.id } : null), flags: { ...f, ...(sc?.when === "credits" ? { credits: true } : null) }, said: pairs(said, /:/) };
}
/** Marv remembers what you said: something to remember when you jump into the middle. */
const SAID = "carwash:I don't know yet.,chips:I'm on the bench. That's it.,cage:Bored.,nerves:Yeah.,lesson:Like that?,chippy:Brilliant.";

const memory = (s?: StorySave): StoryStore => { let v = JSON.stringify(s ?? emptySave()); return { get: () => v, set: (x) => { v = x; } }; };
const madeUp = (upto: number, endings: string[]): StorySave => {
  const s = emptySave();
  for (let n = 1; n <= upto; n++) s.starts[n] = startStory(HALF_EACH, n);
  return { ...s, now: endings.length ? null : s.starts[upto], half: endings.length ? { ...startStory(HALF_EACH, 8), scene: "nine", flags: { marvClub: "city" } } : null, endings };
};

/** A story played up to chapter `n` with a fixed dice: some chances go in, some do not. 0 = to an ending. */
const playedTo = (n: number): StorySave => {
  let s = emptySave(), st: StoryState = startStory(HALF_EACH, 1), k = 0;
  s.starts[1] = st;
  for (let i = 0; i < 6000 && (!n || st.chapter < n); i++) {
    const r = step(HALF_EACH, st), b = r.beat; st = r.st;
    if (b.kind === "choice") st = answer(HALF_EACH, st, b.options[0].id).st;
    else if (b.kind === "play") st = played(HALF_EACH, st, Object.fromEntries(b.match.moments.map((m) => [m.id, k++ % 4 !== 2])));
    else if (b.kind === "chapter-end") { const nx = nextChapter(HALF_EACH, st); if (!nx) break; st = nx; s.starts[nx.chapter] = nx; }
    else if (b.kind === "ending") { s = { ...s, endings: [b.id] }; break; }
  }
  return keepStars(HALF_EACH, { ...s, now: n ? st : null }, st.flags);
};

function Inner() {
  const q = useSearchParams();
  const scene = q.get("scene"), ch = q.get("ch"), play = q.get("play") === "1", page = q.get("page"), bare = q.get("bare") === "1";
  const from = useMemo(() => startOf(scene, ch, q.get("flags"), q.get("said") ?? SAID), [scene, ch, q]);
  const picks = useMemo(() => pairs(q.get("pick"), /:/), [q]);
  const goals = q.get("goals") !== "0";
  const auto = useMemo(() => (q.get("auto") === "1" ? { pick: (id: string, o: { id: string }[]) => (o.find((x) => x.id === picks[id]) ?? o[0]).id, match: (m: { moments: { id: string }[] }) => Object.fromEntries(m.moments.map((x) => [x.id, goals])) } : null), [q, picks, goals]);
  const fast = useMemo(() => (q.get("film") === "1" ? { lines: false, silence: (seconds: number) => new Promise<void>((ok) => { (window as unknown as { __shutter?: unknown }).__shutter = { seconds, done: () => { (window as unknown as { __shutter?: unknown }).__shutter = null; ok(); } }; }) } : null), [q]);
  const store = useMemo(() => (play ? undefined : memory(page === "map" ? playedTo(Number(q.get("n") ?? 4)) : page === "chapters" ? madeUp(4, []) : page ? madeUp(8, q.get("ends")?.split(",").filter(Boolean) ?? ["each"]) : undefined)), [play, page, q]);
  const [out, setOut] = useState(false);
  const [, tick] = useState(0);

  // the pictures and the checks drive the page through this
  const hook = (p: StoryPlayer, stage: unknown) => {
    (window as unknown as { __story?: unknown }).__story = { player: p, stage, get view() { return p.view; }, get waiting() { return p.waiting; }, next: () => { p.advance(); p.tap(); }, pick: (id: string) => p.pick(id), match: (r: Record<string, boolean>) => p.matchDone(r) };
  };
  useEffect(() => { document.body.style.overflow = from || play || (page && page !== "sound") ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [from, play, page]);

  if (page === "sound") return <><SoundPage /><PageGuide page="/star-story-mode-dev" /></>;
  if (page === "cast") return <CastPage n={Number(q.get("n") ?? 0)} ch={Number(q.get("ch") ?? 1)} turn={Number(q.get("turn") ?? 0)} />;
  if (page === "card") return <CardPage book={HALF_EACH} match={q.get("match")} to={q.get("to")} />;
  if (!out && (from || play || page)) {
    return (
      <>
        <StoryMode key={q.toString()} from={from} store={store} auto={auto} fast={fast} flat={q.get("flat") === "1"} noMatch={!!fast && q.get("kick") !== "1"} onPlayer={hook} onExit={() => { setOut(true); tick((x) => x + 1); }} map={from ? q.get("map") === "1" : undefined} openAt={page as "chapters" | "endings" | "found" | "end" | "map" | undefined} />
        {!bare && <PageGuide page="/star-story-mode-dev" corner="bottom-left" />}
      </>
    );
  }
  const go = (url: string) => { window.location.search = url; };
  return (
    <BroadcastPage title="Story mode" sub="Half Each: eight chapters, five endings, its own mode">
      <PanelGrid>
        <Panel title="Play it">
          <div className="flex flex-wrap gap-2">
            <Btn main onClick={() => go("?play=1")}>Play (your own save)</Btn>
            <Btn onClick={() => go("?ch=1")}>From the start (not saved)</Btn>
            <Btn onClick={() => go("?ch=1&auto=1")}>Plays itself</Btn>
            <Btn onClick={() => go("?page=chapters")}>The chapters page</Btn>
            <Btn onClick={() => go("?page=map&n=4")}>The map</Btn>
            <Btn onClick={() => go("?page=endings&ends=each,telly")}>The endings page</Btn>
            <Btn onClick={() => go("?page=card")}>The score cards</Btn>
            <Btn onClick={() => go("?page=sound")}>The sounds</Btn>
            <Btn onClick={() => go("?page=cast")}>The people</Btn>
          </div>
        </Panel>
        {HALF_EACH.chapters.map((c) => (
          <Panel key={c.n} title={`${c.n}. ${c.title}`}>
            <div className="mb-2 flex items-center gap-2"><Btn main onClick={() => go(`?ch=${c.n}`)}>Play the chapter</Btn><Label>{c.when}</Label></div>
            <div className="flex flex-wrap gap-1.5">
              {c.scenes.map((id) => <Btn key={id} onClick={() => go(`?scene=${id}`)}>{HALF_EACH.scenes[id].card.split(".")[0] || id}</Btn>)}
            </div>
          </Panel>
        ))}
      </PanelGrid>
      <PageGuide page="/star-story-mode-dev" />
    </BroadcastPage>
  );
}

export default function StoryModeDevPage() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
