"use client";
/**
 * The way from the back garden to the stadium, seen from straight above. You scroll up and a ball rolls along a painted way through each place, past the levels standing on it; at the end of one place the next one opens up. The page itself is only a tall
 * empty thing to scroll: the picture is the game's (game.ts `roll`), and the numbers are hung on it here, a few at a time.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { SetId } from "../../lib/toss/types";
import { ALL_OPEN, LEVELS, WORLDS } from "../../lib/toss/worlds";
import { asset } from "./asset";
import { Back, Chest, Finger, Locker, Star } from "./icons";
import { due, isOpen, leftFor, locked, nearly, type Save, secretOpen, starsOf, towards, wanted } from "./save";
import { paidFor } from "./shell";
import { Beyond } from "./Beyond";
import { ART } from "./worlds";
import { ROWS, seeing, Trail } from "./trail";

/** Worlds that stand one after another from the garden are shown for real; the rest are shapes in the distance. */
const NEAR = (() => { let n = 0; while (n < WORLDS.length && !WORLDS[n].secret && WORLDS[n].levels.length && ART[WORLDS[n].id]) n++; return n; })();
/** How much scroll one level is, and the change from one place to the next, in screens. */
const STEP = 1 / ROWS, OVER = 0.55, FIRST = -0.25, LAST = 0.6;
const Got = ({ of }: { of: readonly boolean[] }) => <span>{[...of].sort((x, y) => Number(y) - Number(x)).map((on, j) => <Star key={j} size={24} on={on} />)}</span>;
/** Under the big last one while it is shut: how full it is, and how many stars it still wants. */
const Shut = ({ k, left }: { k: number; left: number }) => <><u><i style={{ width: `${Math.max(4, k * 100)}%` }} /></u><em>{left}<Star size={26} on />to open</em></>;

const TOUR: { at: string; say: string }[] = [
  { at: ".mw-tags [data-here]", say: "Some levels hide a collectible. Hit it to keep it" },
  { at: ".mw-big", say: "Win stars to open the last level" },
  { at: ".mw-dark, .mw-moonway", say: "What's this? Every star and every collectible opens it" },
];
function Tour({ step, next, skip }: { step: number; next: () => void; skip: () => void }) {
  const hand = useRef<HTMLDivElement>(null), T = TOUR[step];
  useEffect(() => { let id = 0; const f = () => { id = requestAnimationFrame(f); const h = hand.current, r = document.querySelector(T.at)?.getBoundingClientRect(), o = h?.parentElement?.getBoundingClientRect(); if (!h || !o) return; const ok = !!r && r.height > 0; h.style.opacity = ok ? "1" : "0"; if (ok) h.style.transform = `translate3d(${(r.left + r.width / 2 - o.left).toFixed(1)}px, ${(r.top + r.height * (step === 0 ? 0.96 : step === 1 ? 0.66 : 0.62) - o.top).toFixed(1)}px, 0)`; }; f(); return () => cancelAnimationFrame(id); }, [T, step]);
  return <div className="mw-tour" role="dialog" aria-label="How the map works" onClick={next}>
    <div ref={hand} className="mw-hand"><i><Finger /></i></div>
    <p key={step} aria-live="polite">{step === 0 && <Chest size={46} />}{step === 1 && <Star size={42} on />}{T.say}</p>
    <footer><span aria-hidden>{TOUR.map((_, i) => <i key={i} data-on={i === step || undefined} />)}</span><button className="mw-text" onClick={(e) => { e.stopPropagation(); skip(); }}>Skip</button><button className="mw-go">{step < TOUR.length - 1 ? "Next" : "Play on"}</button></footer>
  </div>;
}

export function Journey({ coming, show, roll, hear, save, here, live, total, open, go, home, away, all, locker, unlock, toured }: { /** it has been shown round */ toured: () => void; /** the place in view is being put up behind its picture */ coming: boolean; /** the map stands in another place now: put it up */ show: (w: SetId) => void; /** the ball rolls to here in the place that is up */ roll: (s: number, now?: boolean) => void; /** tell me every picture that is drawn of it */ hear: (f: ((s: number) => void) | null) => void; /** to the till: a world that has to be paid for (app only) */ unlock: () => void; /** how many stars there are on the numbered way */ all: number; /** only once there is something in it */ locker?: () => void; save: Save; here: number; /** the world whose picture is moving behind the map */ live: SetId; total: number; open: (i: number) => void; go: (w: SetId) => void; home: () => void; away: (on: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null), tags = useRef<HTMLDivElement>(null), at = WORLDS.findIndex((w) => w.id === live), alone = !!WORLDS[at]?.secret; /* the secret world has a map to itself */
  const near = useMemo(() => (alone ? [WORLDS[at]] : WORLDS.slice(0, NEAR)), [alone, at]), trails = useMemo(() => near.map((w) => new Trail(ART[w.id]!.map.trail, w.levels.length)), [near]);
  /** Where each place begins in the scroll, in screens, and how long it is. */
  const way = useMemo(() => { let y = 0; return near.map((w, n) => { const long = paidFor(WORLDS.indexOf(w)) ? (w.levels.length - 1 - FIRST + LAST) * STEP : 0.6, o = { y, long }; y += long + (n < near.length - 1 ? OVER : 0); return o; }); }, [near]), tall = way[way.length - 1].y + way[way.length - 1].long;
  const where = useRef(-1), [see, setSee] = useState(() => Math.max(0, near.findIndex((w) => w.levels.includes(LEVELS[here])))), now = useRef({ live, coming }); now.current = { live, coming };
  const up = near[see]?.id === live && !coming, stills = useRef<HTMLElement[]>([]), put = useRef(() => {}), H = useRef(1), /** past this the sky comes down, and takes the page the numbers are on with it */ tallest = useRef(0); tallest.current = tall;
  /** The numbers of the place in view, where the picture has their spots. All one size, in every place. */
  const hang = (n: number, s: number) => { const el = box.current, t = tags.current; if (!el || !t || !trails[n]) return; const W = el.clientWidth, h = el.clientHeight, f = seeing(trails[n], s, W, h), z = 0.84 * Math.min(1.5, h / 844, (W / 390) * 1.1); for (const b of Array.from(t.children) as HTMLElement[]) { const q = f(Number(b.dataset.k)), on = q.y < 1.1 && q.y > 0.06; b.style.visibility = on ? "visible" : "hidden"; if (on) b.style.transform = `translate3d(${((q.x + (b.classList.contains("mw-big") ? 0 : q.aside)) * W).toFixed(1)}px, ${((q.y - Math.max(0, where.current - tallest.current)) * h).toFixed(1)}px, 0) scale(${z.toFixed(3)})`; } };
  const scrollTo = (screens: number, smooth = false) => { const el = box.current!; el.scrollTo({ top: el.scrollHeight - el.clientHeight * (1 + screens), behavior: smooth ? "smooth" : "auto" }); };
  const spot = (i: number) => { const n = near.findIndex((w) => w.levels.includes(LEVELS[i])); return n < 0 ? 0 : way[n].y + (near[n].levels.indexOf(LEVELS[i]) - FIRST) * STEP; };
  /** The first time here: a hand points at three things. Anywhere on the screen goes on. */
  const [step, setStep] = useState(save.toured || alone ? -1 : 0), [dark, setDark] = useState(false), tour = step >= 0;
  const turn = (to: number) => { if (dark) return; const end = to < 0 || to >= TOUR.length, n = Math.max(0, near.findIndex((x) => x.levels.includes(LEVELS[here]))); if (to === 1) { setStep(1); scrollTo(way[n].y + (near[n].levels.length - 1 - FIRST) * STEP, true); return; } if (end && step < 1) { setStep(-1); scrollTo(spot(here)); toured(); return; } setDark(true); setTimeout(() => { if (end) { scrollTo(spot(here)); setStep(-1); toured(); } else { box.current!.scrollTop = 0; setStep(to); } setDark(false); }, 260); };
  useLayoutEffect(() => {
    const el = box.current!; put.current = () => {
      H.current = el.clientHeight; const f = (el.scrollHeight - el.clientHeight - el.scrollTop) / el.clientHeight; where.current = f; away(f > tall + 1); let n = 0; while (n < way.length - 1 && f >= way[n + 1].y) n++; setSee(n);
      const o = way[n], s = Math.min(near[n].levels.length - 1 + LAST, FIRST + Math.max(0, f - o.y) / STEP), over = n < way.length - 1 ? Math.max(0, (f - o.y - o.long) / OVER) : 0, is = near[n].id === now.current.live && !now.current.coming; if (is) roll(s + over * 0.8); else hang(n, 0);
      // the next place comes up over the end of this one
      stills.current.forEach((i, k) => { if (!i) return; i.style.opacity = k === n ? (is ? "0" : "1") : k === n + 1 ? String(Math.min(1, over * 1.25)) : "0"; i.style.transform = k === n + 1 ? `translate3d(0, ${(-14 * (1 - Math.min(1, over))).toFixed(2)}%, 0)` : ""; });
      if (tags.current) tags.current.style.opacity = String(Math.max(0, 1 - over * 3));
    };
    const fit = () => { scrollTo(Math.max(0, where.current)); put.current(); }; if (where.current < 0) { scrollTo(alone ? 0 : spot(here)); } put.current(); const f = () => put.current(); el.addEventListener("scroll", f, { passive: true }); window.addEventListener("resize", fit); hear((s) => { const n = near.findIndex((w) => w.id === now.current.live); let m = 0; while (m < way.length - 1 && where.current >= way[m + 1].y) m++; if (n === m) hang(n, s); });
    return () => { el.removeEventListener("scroll", f); window.removeEventListener("resize", fit); hear(null); away(false); };
  }, [near, way]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { put.current(); }, [live, coming, see]);
  useEffect(() => { if (tour || alone || coming || up || !near[see] || !paidFor(WORLDS.indexOf(near[see]))) return; const id = near[see].id, t = setTimeout(() => show(id), 160); return () => clearTimeout(t); });
  useEffect(() => { if (ALL_OPEN) (globalThis as unknown as { __mapGo?: unknown }).__mapGo = (id: string, s: number) => { const n = near.findIndex((w) => w.id === id); if (n >= 0) scrollTo(way[n].y + (s - FIRST) * STEP); return n; }; }); // while we build: straight to a spot
  const climb = (by: number) => { const n = see + by; if (near[n]) scrollTo(way[n].y + 0.001); };
  useEffect(() => { const f = (e: KeyboardEvent) => { const big = e.key === "PageUp" ? 1 : e.key === "PageDown" ? -1 : 0, by = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0; if (tour) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); turn(step + 1); } else if (e.key === "Escape") turn(-1); return; } if (!big && !by) return; e.preventDefault(); if (big) climb(big); else box.current!.scrollBy({ top: -by * STEP * H.current, behavior: "smooth" }); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); });
  const w = near[see], first = LEVELS.indexOf(w.levels[0]);
  return <>
    <div ref={box} className="mw-map" {...(tour ? ({ inert: "" } as object) : {})}>
      {!alone && <Beyond next={NEAR} go={go} near={nearly(save)} open={secretOpen(save)} left={leftFor(save)} />}
      <div className="mw-way" style={{ height: `${(tall + 1) * 100}%` }}><div className="mw-eye">
        {near.map((x, n) => <i key={x.id} ref={(e) => { stills.current[n] = e!; }} className="mw-still" style={Math.abs(n - see) > 1 ? undefined : { backgroundImage: `url(${asset(`/mind-the-window/${x.id}/map.webp`)}), url(${asset(`/mind-the-window/${x.id}/map-wide.webp`)})` }} />)}
        {paidFor(WORLDS.indexOf(w)) ? <div ref={tags} className="mw-tags">{w.levels.map((l, k) => { const i = first + k, ok = isOpen(save, i), shut = locked(save, i) && (k === 0 || isOpen(save, i - 1)); if (l.finale) return <button key={l.id} data-k={k} className="mw-big" disabled={!ok && !shut} data-shut={!ok || undefined} data-here={i === here || undefined} aria-label={ok ? `${i + 1}. ${l.name}, the last one here` : `${l.name}, locked`} onClick={() => open(i)}>{ok ? <><b>{i + 1}</b><Got of={starsOf(save, l.id)} /></> : <Shut k={towards(save, WORLDS.indexOf(w))} left={wanted(save, WORLDS.indexOf(w))} />}</button>; return <button key={l.id} data-k={k} disabled={!ok} data-here={i === here || undefined} aria-label={`${i + 1}. ${l.name}${ok ? "" : ", locked"}`} onClick={() => open(i)}><b>{i + 1}</b>{ok && <Got of={starsOf(save, l.id)} />}</button>; })}</div> : <div className="mw-shut"><p>{w.levels.length} levels</p><button className="mw-buy" onClick={unlock}>Unlock</button></div>}
      </div></div>
    </div>
    <div className="mw-top"><button className="mw-name" aria-label="Back" onClick={alone ? () => go(WORLDS[NEAR - 1].id) : home}><Back /><h2>{w.name}</h2></button><span>{total}/{all}<Star size={24} on />{locker && <button aria-label="Locker" data-due={due(save) || undefined} onClick={locker}><Locker /></button>}</span></div>
    {!alone && <nav className="mw-hop"><button disabled={!near[see + 1]} aria-label={near[see + 1] ? `On to ${near[see + 1].name}` : "No further"} onClick={() => climb(1)}><Back /></button><button disabled={!near[see - 1]} aria-label={near[see - 1] ? `Back to ${near[see - 1].name}` : "The first place"} onClick={() => climb(-1)}><Back /></button></nav>}
    {tour && <Tour step={step} next={() => turn(step + 1)} skip={() => turn(-1)} />}
    <div className="mw-dim" data-on={dark || undefined} />
  </>;
}
