"use client";
/**
 * THE MAP (Harry, 28 Dec 2026: "we want that mini star soccer cand crush stuff"). One long road, bottom to top, a stretch
 * a chapter; your matches are levels with stars, the scenes are stops between them. You play a stretch, come back here,
 * the stars land, you hop on to the next one, and there is one button. Any level you have played can be played again for
 * its stars: the story never changes for it. What is where and when you come back: lib/star/storyMode/levels.ts.
 * Pictures: public/star/story/map/ (made on Higgsfield, 28 Dec 2026). Nothing moves by itself but the stop you are on.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { StoryBook } from "@/lib/star/storyMode/types";
import type { StorySave } from "@/lib/star/storyMode/save";
import { bestOf, latest, nowAt, resultsOf, spots, trail, type MapNode } from "@/lib/star/storyMode/levels";
import { preloadSfx, sfx } from "@/lib/star/sfx";
import { Back } from "./Pages";
import { Picture } from "./pictures";
import "./levelMap.css";

export const Star = ({ on, big }: { on: boolean; big?: boolean }) => (
  <svg viewBox="0 0 24 24" className="sty-star" data-on={on ? "" : undefined} data-big={big ? "" : undefined} aria-hidden><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5L7 14.1 1.8 9.2l7.1-.9z" /></svg>
);
const Stars = ({ n, big }: { n: number; big?: boolean }) => <span className="sty-stars" role="img" aria-label={`${n} of 3 stars`}>{[1, 2, 3].map((k) => <Star key={k} on={k <= n} big={big} />)}</span>;

/** A level's name on the button. (Never that it ends in a penalty.) */
const nameOf = (t: string) => { const s = t.replace(/^Kingsmoor City: |: the penalty$/g, ""); return s[0].toUpperCase() + s.slice(1); };

export interface LevelMapProps {
  book: StoryBook;
  save: StorySave;
  /** The scene the stretch you have just played opened on: you walk from there. */
  from?: { chapter: number; scene: string };
  /** The levels just played: their stars land now. */
  fresh?: string[];
  onPlay: () => void;
  onAgain: (id: string) => void;
  onEndings: () => void;
  onBack: () => void;
}

export default function LevelMap({ book, save, from, fresh, onPlay, onAgain, onEndings, onBack }: LevelMapProps) {
  const nodes = useMemo(() => trail(book, save), [book, save]);
  const goal = nowAt(nodes, save), last = nodes.length - 1, over = goal > last;
  const flags = useMemo(() => latest(book, save).flags, [book, save]);
  const start = useMemo(() => {
    if (fresh?.length && !from) return goal; // (a level played again: you never left)
    const i = from ? nodes.findIndex((x) => x.chapter === from.chapter && x.scene === from.scene) : -1;
    return i >= 0 && i < goal ? i : goal;
  }, [nodes, from, fresh, goal]);
  /** How far you have walked, and how many of this level's stars have landed. */
  const [walk, setWalk] = useState(start);
  const [landing, setLanding] = useState<{ id: string; lit: number } | null>(null);
  const [landed, setLanded] = useState<string[]>([]);
  const [ask, setAsk] = useState<MapNode | null>(null);
  const [skip, setSkip] = useState(false);
  const box = useRef<HTMLDivElement>(null), aim = useRef<number | null>(null);
  const stars = useCallback((id: string) => bestOf(book, save, id, flags), [book, save, flags]);
  const levels = nodes.filter((x) => x.kind === "match");
  // (the total counts up as they land)
  const total = levels.reduce((n, x) => n + (from && fresh?.includes(x.id) && !landed.includes(x.id) ? (landing?.id === x.id ? landing.lit : 0) : stars(x.id)), 0);

  const at = useMemo(() => {
    const out: { x: number; y: number }[] = [];
    for (const c of book.chapters) { const mine = nodes.filter((x) => x.chapter === c.n); spots(c.n, mine.length).forEach((s) => out.push(s)); }
    return out;
  }, [book, nodes]);

  // the page follows you: a glide, until a finger or the wheel takes it over
  const topOf = useCallback((i: number) => {
    const el = box.current?.querySelector<HTMLElement>(`[data-i="${Math.min(i, last)}"]`), b = box.current;
    if (!el || !b) return null;
    return b.scrollTop + el.getBoundingClientRect().top - b.getBoundingClientRect().top - b.clientHeight * 0.5;
  }, [last]);
  useEffect(() => {
    const b = box.current;
    if (!b) return;
    b.scrollTop = topOf(start) ?? b.scrollHeight;
    const mine = () => { aim.current = null; };
    b.addEventListener("wheel", mine, { passive: true }); b.addEventListener("touchmove", mine, { passive: true }); b.addEventListener("pointerdown", mine);
    return () => { b.removeEventListener("wheel", mine); b.removeEventListener("touchmove", mine); b.removeEventListener("pointerdown", mine); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (walk === start) return;
    aim.current = topOf(walk);
    let raf = 0, was = performance.now(), y = box.current?.scrollTop ?? 0;
    const go = (t: number) => {
      const b = box.current, to = aim.current;
      if (!b || to === null) return;
      y += (to - y) * (1 - Math.exp(-(t - was) / 160)); was = t; b.scrollTop = y;
      if (Math.abs(to - y) > 0.6) raf = requestAnimationFrame(go);
    };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, [walk, start, topOf]);

  // the stars land one at a time, then a hop to the next stop, all the way to where you are now
  useEffect(() => {
    preloadSfx(["star-tick", "level-up", "ui-tap"]);
    const again = !from && fresh?.length ? fresh[0] : null; // a level played again: only its own stars
    if (skip || (start >= goal && !again) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setWalk(goal); setLanding(null); setLanded(fresh ?? []); return; }
    let on = true;
    const wait = (ms: number) => new Promise<void>((ok) => window.setTimeout(ok, ms));
    const land = async (id: string) => {
      const n = stars(id);
      setLanding({ id, lit: 0 }); await wait(260);
      for (let k = 1; on && k <= n; k++) { setLanding({ id, lit: k }); sfx(k === 3 ? "level-up" : "star-tick"); await wait(k === 3 ? 700 : 300); }
      if (!on) return;
      setLanded((x) => [...x, id]); await wait(260);
      if (on) setLanding(null);
    };
    void (async () => {
      await wait(420);
      if (again) { if (on) await land(again); return; }
      for (let i = start; on && i < goal; i++) {
        const x = nodes[i];
        if (x.kind === "match" && fresh?.includes(x.id)) await land(x.id);
        if (!on) return;
        setWalk(i + 1); sfx("ui-tap"); await wait(300);
      }
    })();
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skip]);

  const moving = walk < goal || !!landing;
  const next = over ? null : nodes[goal], level = next && nodes.slice(goal).find((x) => x.kind === "match" && x.chapter === next.chapter);
  const main = over ? onEndings : onPlay;
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.repeat || (e.key !== "Escape" && (e.target as Element | null)?.closest?.("button"))) return;
      if (e.key === "Escape") { if (ask) setAsk(null); else onBack(); } else if (e.key === "Enter" && !ask) main();
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  });

  const here = Math.min(walk, last);
  let i = -1;
  const drawn = book.chapters.map((c) => ({ c, list: nodes.filter((x) => x.chapter === c.n).map((x) => ({ x, i: ++i })) }));
  const reached = over ? 99 : nodes[goal]?.chapter ?? 1;
  return (
    <div className="sty-fill sty-map" data-sty-page="map" data-moving={moving ? 1 : 0} style={{ "--side": `url(/star/story/map/ch${nodes[Math.min(goal, last)].chapter}-s.webp)` } as CSSProperties} onClickCapture={(e) => { if (moving && !(e.target as Element).closest(".sty-back")) { e.stopPropagation(); setSkip(true); } }}>
      <div className="road" ref={box}>
        <div className="col">
          {[...drawn].reverse().map(({ c, list }) => (
            <section key={c.n} data-shut={c.n > reached ? 1 : 0} data-chapter={c.n}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/star/story/map/ch${c.n}.webp`} alt="" loading={Math.abs(c.n - (nodes[here]?.chapter ?? 1)) <= 1 ? "eager" : "lazy"} decoding="async" draggable={false} style={{ zIndex: 10 - c.n }} />
              <div className="on">
                <p className="sign"><small>{c.when}</small><b className="sty-display">{c.n > reached ? `Chapter ${c.n}` : c.title}</b></p>
                {list.map(({ x, i: k }) => {
                  const is = k < walk ? "done" : k === walk ? "now" : "later", lands = landing?.id === x.id;
                  const wait = fresh?.includes(x.id) && !landed.includes(x.id), n = lands ? landing!.lit : wait ? 0 : stars(x.id);
                  const r = lands ? resultsOf(book, x.id, flags) : null;
                  return (
                    <button key={`${x.scene}/${x.id}`} type="button" className="stop" data-i={k} data-kind={x.kind} data-is={lands ? "lands" : is} style={{ left: `${at[k].x * 100}%`, top: `${at[k].y * 100}%` }}
                      disabled={is === "later" || (is === "done" && x.kind === "scene")} onClick={() => (is === "done" || over ? setAsk(x) : onPlay())}
                      aria-label={x.kind === "match" ? `Level ${x.n}${is === "done" ? `, ${stars(x.id)} of 3 stars` : ""}` : "Story"}>
                      {x.kind === "match" ? <i>{x.n}</i> : <i>{is === "done" ? <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M2.6 6.4l2.3 2.3 4.6-5" /></svg> : null}</i>}
                      {x.kind === "match" && (is === "done" || lands) ? <Stars n={n} /> : null}
                      {lands && r && Object.keys(r).length > 1 && from ? <u key="r">{Object.values(r).filter(Boolean).length} of {Object.keys(r).length}</u> : null}
                      {lands && landing!.lit === 3 ? <span className="burst" aria-hidden>{Array.from({ length: 12 }, (_, q) => <s key={q} style={{ "--a": `${q * 30}deg`, "--c": ["#ffd34d", "#ffffff", "#ff7a3d", "#58c7ff"][q % 4] } as CSSProperties} />)}</span> : null}
                    </button>
                  );
                })}
                {nodes[here]?.chapter === c.n && (
                  <span className="you" key={here} style={{ left: `${at[here].x * 100}%`, top: `${at[here].y * 100}%` }} data-kind={nodes[here].kind} aria-label="You are here"><img src="/star/story/map/jamie.webp" alt="" draggable={false} /></span>
                )}
              </div>
            </section>
          ))}
        </div>
      </div>
      <Back onClick={onBack} />
      <p className="total" aria-label={`${total} of ${levels.length * 3} stars`}><Star on /> <b>{total}</b><small>/{levels.length * 3}</small></p>
      <div className="bar">
        <button type="button" className="play" onClick={main} data-sty="map-play">
          <b className="sty-display">{over ? "The endings" : "Play"}</b>
          {!over && next && <small>{level ? `Level ${level.n}: ${nameOf(book.matches[level.id].title)}` : book.scenes[next.scene].card || book.chapters.find((c) => c.n === next.chapter)!.title}</small>}
        </button>
      </div>
      {ask && (
        <div className="sty-sheet" onClick={() => setAsk(null)}>
          <div className="card" onClick={(e) => e.stopPropagation()}>
            <span className="pic"><Picture name={`place-${book.matches[ask.id].place}-${book.matches[ask.id].mood}`} mood={book.matches[ask.id].mood} /></span>
            <h3 className="sty-display">Level {ask.n}</h3>
            <p>{nameOf(book.matches[ask.id].title)}</p>
            <Stars n={stars(ask.id)} big />
            <button type="button" className="play" onClick={() => onAgain(ask.id)} data-sty="again"><b className="sty-display">Play again</b></button>
            <button type="button" className="sty-second" onClick={() => setAsk(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
