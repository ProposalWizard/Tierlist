"use client";
/**
 * The way from the back garden to the stadium. You scroll up and a ball rolls along a painted way through each place, the camera
 * behind it, past the levels standing on it; at the end of one place the next one opens up. The page itself is only a tall
 * empty thing to scroll: the picture is the game's (game.ts `roll`), and the numbers are hung on it here, a few at a time.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { SetId } from "../../lib/toss/types";
import { ALL_OPEN, LEVELS, WORLDS } from "../../lib/toss/worlds";
import { asset } from "./asset";
import { Back, Locker, Star } from "./icons";
import { due, isOpen, locked, nearly, type Save, starsOf, towards } from "./save";
import { paidFor } from "./shell";
import { Beyond } from "./Beyond";
import { ART } from "./worlds";
import { seeing, Trail } from "./trail";

/** Worlds that stand one after another from the garden are shown for real; the rest are shapes in the distance. */
const NEAR = (() => { let n = 0; while (n < WORLDS.length && !WORLDS[n].secret && WORLDS[n].levels.length && ART[WORLDS[n].id]) n++; return n; })();
/** How much scroll one level is, and the change from one place to the next, in screens. */
const STEP = 0.27, OVER = 0.55, FIRST = -0.25, LAST = 0.55;
const Lock = ({ k }: { k: number }) => <><svg viewBox="0 0 120 150" width="42" height="52" aria-hidden><path d="M30 66V44a30 30 0 0 1 60 0v22" fill="none" stroke="#fff8ea" strokeWidth="14" /><rect x="12" y="62" width="96" height="80" rx="13" fill="#fff8ea" /><path d="M60 76l8 18 19 2-14 13 4 19-17-10-17 10 4-19-14-13 19-2z" fill="#2a1c0c" /></svg><u><i style={{ width: `${Math.max(6, k * 100)}%` }} /></u></>;

export function Journey({ coming, show, roll, hear, save, here, live, total, open, go, home, away, all, locker, unlock }: { /** the place in view is being put up behind its picture */ coming: boolean; /** the map stands in another place now: put it up */ show: (w: SetId) => void; /** the ball rolls to here in the place that is up */ roll: (s: number, now?: boolean) => void; /** tell me every picture that is drawn of it */ hear: (f: ((s: number) => void) | null) => void; /** to the till: a world that has to be paid for (app only) */ unlock: () => void; /** how many stars there are on the numbered way */ all: number; /** only once there is something in it */ locker?: () => void; save: Save; here: number; /** the world whose picture is moving behind the map */ live: SetId; total: number; open: (i: number) => void; go: (w: SetId) => void; home: () => void; away: (on: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null), tags = useRef<HTMLDivElement>(null), at = WORLDS.findIndex((w) => w.id === live), alone = !!WORLDS[at]?.secret; /* the secret world has a map to itself */
  const near = useMemo(() => (alone ? [WORLDS[at]] : WORLDS.slice(0, NEAR)), [alone, at]), trails = useMemo(() => near.map((w) => new Trail(ART[w.id]!.map.trail, w.levels.length)), [near]);
  /** Where each place begins in the scroll, in screens, and how long it is. */
  const way = useMemo(() => { let y = 0; return near.map((w, n) => { const long = paidFor(WORLDS.indexOf(w)) ? (w.levels.length - 1 - FIRST + LAST) * STEP : 0.6, o = { y, long }; y += long + (n < near.length - 1 ? OVER : 0); return o; }); }, [near]), tall = way[way.length - 1].y + way[way.length - 1].long;
  const where = useRef(-1), [see, setSee] = useState(() => Math.max(0, near.findIndex((w) => w.levels.includes(LEVELS[here])))), now = useRef({ live, coming }); now.current = { live, coming };
  const up = near[see]?.id === live && !coming, stills = useRef<HTMLElement[]>([]), put = useRef(() => {}), H = useRef(1);
  /** The numbers of the place in view, where the picture has their spots. */
  const hang = (n: number, s: number) => { const el = box.current, t = tags.current; if (!el || !t || !trails[n]) return; const had: number[][] = [], W = el.clientWidth, h = el.clientHeight, f = seeing(trails[n], s, W, h), base = (trails[n].plan.above ? 0.84 : 1) * Math.min(1.5, Math.max(1, Math.min(W / 390, h / 760))); for (const { b, q } of (Array.from(t.children) as HTMLElement[]).map((b) => ({ b, q: f(Number(b.dataset.k)) })).sort((x, y) => y.q.size - x.q.size)) { let on = q.show > 0.02 && q.y < 1.15 && q.y > 0.13 && q.x > -0.02 && q.x < 1.02; const wide = Math.min(1.25, 0.2 + q.size * 0.8) * base, X = q.x * W, Y = q.y * h; if (on && had.some(([x, y, z]) => Math.abs(x - X) < 40 * (z + wide) && Math.abs(y - Y) < 50 * (z + wide))) on = false; /* the nearer one is in front: this one shows as soon as you have rolled past it */ if (on) had.push([X, Y, wide]); b.style.visibility = on ? "visible" : "hidden"; if (!on) continue; const z = wide; b.style.opacity = String(q.show); b.style.zIndex = String(Math.round(q.size * 100)); b.style.transform = `translate3d(${Math.min(W - 44 * z, Math.max(44 * z, q.x * W))}px, ${q.y * h}px, 0) scale(${z.toFixed(3)})`; } };
  const scrollTo = (screens: number, smooth = false) => { const el = box.current!; el.scrollTo({ top: el.scrollHeight - el.clientHeight * (1 + screens), behavior: smooth ? "smooth" : "auto" }); };
  const spot = (i: number) => { const n = near.findIndex((w) => w.levels.includes(LEVELS[i])); return n < 0 ? 0 : way[n].y + (near[n].levels.indexOf(LEVELS[i]) - FIRST) * STEP; };
  useLayoutEffect(() => {
    const el = box.current!; put.current = () => {
      H.current = el.clientHeight; const f = (el.scrollHeight - el.clientHeight - el.scrollTop) / el.clientHeight; where.current = f; away(f > tall + 1); let n = 0; while (n < way.length - 1 && f >= way[n + 1].y) n++; setSee(n);
      const o = way[n], s = Math.min(near[n].levels.length - 1 + LAST, FIRST + Math.max(0, f - o.y) / STEP), over = n < way.length - 1 ? Math.max(0, (f - o.y - o.long) / OVER) : 0, is = near[n].id === now.current.live && !now.current.coming; if (is) roll(s + over * 0.8); else hang(n, 0);
      // the next place comes up over the end of this one
      stills.current.forEach((i, k) => { if (!i) return; i.style.opacity = k === n ? (is ? "0" : "1") : k === n + 1 ? String(Math.min(1, over * 1.25)) : "0"; i.style.transform = k === n + 1 ? `scale(${(1.12 - 0.12 * Math.min(1, over)).toFixed(3)})` : ""; });
      if (tags.current) tags.current.style.opacity = String(Math.max(0, 1 - over * 3));
    };
    const fit = () => { scrollTo(Math.max(0, where.current)); put.current(); }; if (where.current < 0) { scrollTo(alone ? 0 : spot(here)); } put.current(); const f = () => put.current(); el.addEventListener("scroll", f, { passive: true }); window.addEventListener("resize", fit); hear((s) => { const n = near.findIndex((w) => w.id === now.current.live); let m = 0; while (m < way.length - 1 && where.current >= way[m + 1].y) m++; if (n === m) hang(n, s); });
    return () => { el.removeEventListener("scroll", f); window.removeEventListener("resize", fit); hear(null); away(false); };
  }, [near, way]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { put.current(); }, [live, coming, see]);
  useEffect(() => { if (alone || coming || up || !near[see] || !paidFor(WORLDS.indexOf(near[see]))) return; const id = near[see].id, t = setTimeout(() => show(id), 160); return () => clearTimeout(t); });
  const climb = (by: number) => { const n = see + by; if (near[n]) scrollTo(way[n].y + 0.001); };
  useEffect(() => { const f = (e: KeyboardEvent) => { const big = e.key === "PageUp" ? 1 : e.key === "PageDown" ? -1 : 0, by = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0; if (!big && !by) return; e.preventDefault(); if (big) climb(big); else box.current!.scrollBy({ top: -by * STEP * H.current, behavior: "smooth" }); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); });
  const w = near[see], first = LEVELS.indexOf(w.levels[0]);
  return <>
    <div ref={box} className="mw-map">
      {!alone && <Beyond next={NEAR} go={go} near={ALL_OPEN ? 1 : nearly(save)} />}
      <div className="mw-way" style={{ height: `${(tall + 1) * 100}%` }}><div className="mw-eye">
        {near.map((x, n) => <i key={x.id} ref={(e) => { stills.current[n] = e!; }} className="mw-still" style={Math.abs(n - see) > 1 ? undefined : { filter: ART[x.id]!.map.trail.light ? `brightness(${ART[x.id]!.map.trail.light}) saturate(1.08)` : undefined, backgroundImage: `url(${asset(`/mind-the-window/${x.id}/map.webp`)}), url(${asset(`/mind-the-window/${x.id}/map-wide.webp`)})` }} />)}
        {paidFor(WORLDS.indexOf(w)) ? <div ref={tags} className="mw-tags">{w.levels.map((l, k) => { const i = first + k, ok = isOpen(save, i), shut = locked(save, i) && (k === 0 || isOpen(save, i - 1)); if (l.finale && shut) return <button key={l.id} data-k={k} className="mw-big" aria-label={`${l.name}, locked`} onClick={() => open(i)}><Lock k={towards(save, WORLDS.indexOf(w))} /></button>; return <button key={l.id} data-k={k} disabled={!ok} data-here={i === here || undefined} aria-label={`${i + 1}. ${l.name}${ok ? "" : ", locked"}`} onClick={() => open(i)}><b>{i + 1}</b>{ok && <span>{[...starsOf(save, l.id)].sort((x, y) => Number(y) - Number(x)).map((on, j) => <Star key={j} size={24} on={on} />)}</span>}</button>; })}</div> : <div className="mw-shut"><p>{w.levels.length} levels</p><button className="mw-buy" onClick={unlock}>Unlock</button></div>}
      </div></div>
    </div>
    <div className="mw-top"><button className="mw-name" aria-label="Back" onClick={alone ? () => go(WORLDS[NEAR - 1].id) : home}><Back /><h2>{w.name}</h2></button><span>{total}/{all}<Star size={24} on />{locker && <button aria-label="Locker" data-due={due(save) || undefined} onClick={locker}><Locker /></button>}</span></div>
    {!alone && <nav className="mw-hop"><button disabled={!near[see + 1]} aria-label={near[see + 1] ? `On to ${near[see + 1].name}` : "No further"} onClick={() => climb(1)}><Back /></button><button disabled={!near[see - 1]} aria-label={near[see - 1] ? `Back to ${near[see - 1].name}` : "The first place"} onClick={() => climb(-1)}><Back /></button></nav>}
  </>;
}
