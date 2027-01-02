"use client";
/**
 * MIND THE WINDOW. Everything you see over the garden: a title, three dares, and very little else.
 * The game itself runs in game.ts; this only shows what it says and passes the thumb on.
 * Nothing here (or below it) may import from next/*: the game also runs as a plain web page.
 */
import { type PointerEvent, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { legOfStar, legsOf } from "../../lib/toss/legs";
import { LEVELS } from "../../lib/toss/worlds";
import type { Need } from "../../lib/toss/types";
import { asset } from "./asset";
import { type Spot, Toss } from "./game";
import { SECRETS, secretOf } from "../../lib/toss/secrets";
import { Again, Back, Dare, Eye, Line, Loud, Magnet, Star, Finger } from "./icons";
import { Doors } from "./Doors";
import { Journey } from "./Journey";
import { GiftPage, LockerPage } from "./Locker";
import { UnlockPage } from "./Unlock";
import { CoverUp, Fireworks, Lock } from "./Lock";
import { due, gifts, NUMBERED, starsAll } from "./save";
import "./toss.css";

let fonts = false;
function useFonts() { useEffect(() => { if (fonts || typeof FontFace === "undefined") return; fonts = true; for (const [n, f, w] of [["MW Big", "anton", "400"], ["MW", "barlow-600", "600"]] as const) new FontFace(n, `url(${asset(`/mind-the-window/font/${f}.woff2`)})`, { weight: w, display: "swap" }).load().then((x) => document.fonts.add(x)).catch(() => undefined); }, []); }

/** `links`: where Knowitball's other games are ("" on the site itself). Leave it out inside the app. */
export default function MindTheWindow({ links }: { links?: string } = {}) {
  const root = useRef<HTMLDivElement>(null), [game, setGame] = useState<Toss | null>(null), [none, setNone] = useState(false); useFonts();
  useEffect(() => {
    const at = root.current!, ask = new URLSearchParams(location.search); let g: Toss | null = null, canvas: HTMLCanvasElement | null = null, over = false, wait: ReturnType<typeof setTimeout> | undefined;
    const down = () => { g?.dispose(); canvas?.remove(); g = canvas = null; };
    /** `again`: the phone took the 3D away. Once, a new one is put up quietly where you were, drawn lighter. If that goes too before it has run for a minute, say so. */
    const make = (again?: Spot, tries = 0) => {
      down(); canvas = document.createElement("canvas"); canvas.setAttribute("aria-hidden", "true"); at.prepend(canvas); /* made here, not below: a canvas whose 3D has been let go can never be drawn on again, and React may mount twice */
      let me: Toss; try { me = g = new Toss(at, canvas, { flick: ask.has("flick"), film: ask.has("film"), again }); } catch (e) { console.error(e); if (tries < 3) wait = setTimeout(() => make(again, tries + 1), 800); else setNone(true); return; }
      me.onFall = (back) => { if (again && (!me.since_ || performance.now() - me.since_ < 60000)) { me.stop("the 3D stopped"); return; } const go = () => { if (over || g !== me) return; if (document.hidden) document.addEventListener("visibilitychange", go, { once: true }); else wait = setTimeout(() => { if (!over) make(back); }, 350); }; go(); };
      setGame(me); void me.start();
    };
    make();
    const key = (e: KeyboardEvent) => { if (!g) return; if (g.key(e.key, e.type === "keydown")) { e.preventDefault(); return; } if (e.type === "keydown" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) g.turn(); }; window.addEventListener("keydown", key); window.addEventListener("keyup", key);
    const fit = () => g?.fit(), see = () => g?.sound.hush(document.hidden), ro = new ResizeObserver(fit); ro.observe(at); document.addEventListener("visibilitychange", see);
    return () => { over = true; clearTimeout(wait); window.removeEventListener("keydown", key); window.removeEventListener("keyup", key); ro.disconnect(); document.removeEventListener("visibilitychange", see); down(); };
  }, []);
  return <div ref={root} className="mw" data-star-game>{none ? <Broken why="no 3D here" /> : game && <Over game={game} links={links} />}</div>;
}

const Broken = ({ why }: { why?: string }) => <div className="mw-load"><h1>Mind<br />the<br />Window</h1><p>It couldn&apos;t open.{why && <><br />({why})</>}</p><button className="mw-go" onClick={() => location.reload()}>Try again</button></div>;

/** Dares you tick off on the way (a bounce, a wall, a ring), against ones you can only lose (never touch…). */
const counted = (need: Need[]) => need.some((n) => "off" in n || "bounces" in n || "through" in n || "topple" in n || "round" in n || "does" in n || "under" in n || "over" in n);

/** Buttons act the moment the finger lands. */
const tap = (f: () => void) => ({ onPointerDown: (e: PointerEvent) => { e.stopPropagation(); }, onClick: f });

function Over({ game, links }: { game: Toss; links?: string }) {
  const s = useSyncExternalStore(game.subscribe, game.get, game.get), level = LEVELS[s.i], legs = legsOf(level), pad = useRef<HTMLDivElement>(null);
  const thumb = useCallback((el: SVGSVGElement | null) => { game.thumb = el ? { root: el, line: el.querySelector("line")!, from: el.querySelector(".from")!, to: el.querySelector(".to")!, trail: el.querySelector("polyline")! } : null; }, [game]);
  const at = (e: PointerEvent): [number, number, number] => { const r = pad.current!.getBoundingClientRect(); return [e.pointerId, e.clientX - r.left, e.clientY - r.top]; };
  const away = useCallback((on: boolean) => { game.away = on; }, [game]);
  const click = (f: () => void) => tap(() => { game.sound.wake(); game.sound.play("tap", 0.5); f(); });
  const total = starsAll(s.save), won = s.prize ? secretOf(`secret-${s.prize}`) : null, stuck = s.missed >= 3 || s.lined || s.drawn;
  return (
    <div className="mw-over" data-at={s.at} data-level={s.i + 1} data-leg={s.leg} data-flying={s.flying || undefined} data-join={s.join || undefined} data-gone={s.gone || undefined} data-place={s.place ?? undefined} data-cover={s.cover?.at} data-got={s.at === "won" ? s.got.map(Number).join("") : undefined}>
      <div ref={pad} className="mw-pad" onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); game.down(...at(e)); }} onPointerMove={(e) => game.move(...at(e))} onPointerUp={(e) => game.up(...at(e))} onPointerCancel={(e) => game.up(...at(e), true)} onContextMenu={(e) => e.preventDefault()} />
      <svg ref={thumb} className="mw-thumb" aria-hidden><line /><circle className="from" r="9" /><circle className="to" r="25" /><polyline points="" /></svg>

      {s.at === "load" && <div className="mw-load"><h1>Mind<br />the<br />Window</h1><svg viewBox="0 0 44 44" width="44" height="44" aria-label="Loading"><circle cx="22" cy="22" r="18" /><circle cx="22" cy="22" r="18" pathLength="1" style={{ strokeDashoffset: 1 - s.load }} /></svg></div>}
      {s.at === "broken" && <Broken why={s.why} />}

      {s.at === "title" && <div className="mw-title"><h1>Mind<br />the<br />Window</h1><footer><button className="mw-go" {...click(() => game.open(game.next))}>Play</button><div><button className="mw-text" {...click(() => game.map())}>Levels</button>{(s.save.found.length > 0 || gifts(s.save)) && <button className="mw-text" {...click(() => game.page("locker"))}>Locker</button>}{due(s.save) && <button className="mw-text mw-due" {...click(() => game.page("gift"))}>Daily gift</button>}</div></footer></div>}

      {s.at === "play" && s.place && <>
        {s.place === "gate" && !s.flying && <div className="mw-won mw-end mw-past"><Fireworks /><h1>Out of<br />this<br />world</h1></div>}
        {s.place === "hall" && <Doors game={game} s={s} back={click(() => game.title())} />}
      </>}
      {s.at === "play" && !s.place && !s.gone && <>
        <div className="mw-shade" data-crowd={(level.set === "stadium" && s.words) || undefined} />
        <header className="mw-head"><button className="mw-name" aria-label="All levels" {...click(() => game.map())}><Back /><b>{level.name}</b>{legs > 1 && <i aria-label={`Kick ${s.leg + 1} of ${legs}`}>{Array.from({ length: legs }, (_, k) => <u key={k} data-on={k <= s.leg || undefined} />)}</i>}</button><span><button aria-label={s.muted ? "Sound on" : "Sound off"} {...tap(() => { game.sound.wake(); game.mute(); })}><Loud on={!s.muted} /></button><button aria-label="Again" data-again {...click(() => game.again())}><Again /></button></span></header>
        {level.dash ? <div className="mw-goal mw-clock" aria-label="Home before Deano" ref={(el) => { game.dial = el; }}><span>{[0, 1, 2].map((i) => <Star key={i} size={30} on={i < s.counts.filter((c) => c.done).length} />)}</span><div className="mw-race mw-home" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="#ffcf4a" stroke="#14202c" strokeWidth="1.5" strokeLinejoin="round"><path d="M2.5 12 12 3.500 21.500 12H19v8.500H5V12z" /></svg><u data-who="them" /><u data-who="you" /></div></div> : level.clock ? <div className="mw-goal mw-clock" aria-label={`${level.stars[0].say}. Beat the clock`} ref={(el) => { game.dial = el; }}><span>{["a", "b", "c"].map((k) => <i key={k} data-k={k}><Star size={34} on={false} /><Star size={34} on /></i>)}</span>{level.race ? <div className="mw-race" aria-hidden="true">{[0, 1, 2].map((n) => <s key={n} style={{ left: `${((n + 1) / 3) * 100}%` }} />)}<u data-who="them" /><u data-who="you" /></div> : null}<p>{level.stars[0].say}</p><b /></div> : level.trick ? <div className="mw-goal" aria-label={`${level.stars[0].say}. ${s.best.filter(Boolean).length} of 3 stars`}><span>{[0, 1, 2].map((i) => <Star key={i} size={26} on={i < level.stars.filter((_, k) => { const c = s.counts[k]; return s.best[k] || (!!c && (c.done || (s.flying && c.have > 0))); }).length} />)}</span><p>{level.stars[0].say}</p></div> : <button className="mw-dares" aria-label="What to do" data-words={s.words || undefined} {...tap(() => game.say())}>{level.stars.map((d, i) => { const c = s.counts[i], hot = !!c && (c.done || (s.flying && legOfStar(level, d) === s.leg && counted(d.need) && !c.dead && c.have >= c.want)); return <span key={i} className={`${hot ? "hot" : ""}${c?.dead && (s.flying || legOfStar(level, d) < s.leg) ? " dead" : ""}`}><Star size={17} on={s.best[i]} /><Dare icon={d.icon} />{c && c.want > 1 && s.flying ? <em>{c.have}/{c.want}</em> : null}<b>{d.say}</b></span>; })}</button>}
        {stuck && !s.flying && !won && (s.save.line > 0 || s.save.magnet > 0 || s.lined) && <div className="mw-aid">{(s.save.line > 0 || s.lined) && <button aria-pressed={s.lined} {...click(() => game.help("line"))}><b>Long line</b><Line size={32} /></button>}{s.save.magnet > 0 && <button aria-pressed={s.drawn} {...click(() => game.help("magnet"))}><b>Magnet</b><Magnet size={32} /></button>}</div>}
        {won && <div className="mw-find"><b>{won.name}</b><span>{SECRETS.map((x) => <i key={x.id} data-on={s.save.found.includes(x.id) || undefined} />)}</span></div>}
        {level.turn && !s.turned && !s.flying && s.missed > 0 && <button className="mw-turn" aria-label="Turn round" {...click(() => game.turn())}><svg viewBox="0 0 48 48" width="52" height="52" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M8 30C8 14 40 14 40 30" /><path d="M31.500 24 40 31 46 21.500" /></svg></button>}
        {level.dash && <Hand game={game} />}
        {s.teach && <div className="mw-teach" aria-hidden><i /><p>Pull back<br />Let go</p></div>}
      </>}

      {s.at === "won" && <div className="mw-won" data-join={s.join || undefined} data-all={(s.got.every(Boolean) && s.shown >= 3) || undefined}>
        <ol>{level.stars.map((d, i) => <li key={i} className={`${s.shown > i ? "in" : ""}${s.got[i] ? " got" : s.best[i] ? " had" : ""}`}><Star size={76} on={s.got[i] || s.best[i]} />{!level.trick && <span>{d.say}</span>}</li>)}</ol>
        {!s.join && <footer>{!level.finale && <button className="mw-go" {...click(() => game.onward())}>{game.then().say}</button>}<div><button className="mw-text" {...click(() => game.again())}><Again size={20} />Replay</button>{!level.dash && <button className="mw-text" {...click(() => game.watch())}><Eye />Watch it back</button>}</div></footer>}
      </div>}
      {s.at === "end" && <div className="mw-won mw-end"><Fireworks /><h1>{level.set === "moon" ? <>Out of<br />this<br />world</> : <>Nothing<br />left to<br />break</>}</h1><footer><button className="mw-go" {...click(() => game.map())}>Levels</button><div><button className="mw-text" {...click(() => game.again())}><Again size={20} />Replay</button><button className="mw-text" {...click(() => game.watch())}><Eye />Watch it back</button></div></footer></div>}
      {s.at === "lock" && s.lock && <Lock key={s.lock.to} {...s.lock} name={level.name} back={click(() => game.map())} go={click(() => game.hunt())} />}
      {s.here && <h2 className="mw-here">{s.here}</h2>}
      {s.cover && <CoverUp {...s.cover} ball={s.save.ball} levels={click(() => location.reload())} />}
      {s.at === "watch" && <div className="mw-watch" aria-hidden />}
      {s.at === "map" && <Journey coming={!!s.coming} show={(w) => game.rest(w)} roll={(x, now) => game.rollTo(x, now)} hear={(f) => { game.onMap = f; }} save={s.save} unlock={() => { game.sound.play("tap", 0.5); game.page("unlock"); }} here={game.next} total={total} away={away} live={s.world} go={(w) => { game.sound.play("tap", 0.5); game.map(w); }} open={(i) => { game.sound.play("tap", 0.5); game.open(i); }} home={() => { game.sound.play("tap", 0.5); if (s.save.hall) game.hall(); else game.title(); }} all={NUMBERED.length * 3} toured={() => game.toured()} locker={s.save.found.length || gifts(s.save) ? () => { game.sound.play("tap", 0.5); game.page("locker"); } : undefined} />}
      {s.at === "unlock" && <UnlockPage game={game} click={click} />}
      {s.at === "gift" && <GiftPage game={game} s={s} click={click} />}
      {s.at === "locker" && <LockerPage game={game} s={s} links={links} click={click} />}
    </div>
  );
}

/** One hand that shows what to do, on the ball itself: slide it, or pull it back. Moved straight, without asking React. */
function Hand({ game }: { game: Toss }) {
  const put = useCallback((el: HTMLDivElement | null) => { game.onHand = el && ((h) => { el.style.opacity = h ? "1" : "0"; if (h) { el.dataset.do = h.do; el.style.transform = `translate(${h.x.toFixed(1)}px, ${h.y.toFixed(1)}px)`; } }); }, [game]);
  return <div ref={put} className="mw-hand" aria-hidden><i><Finger /></i></div>;
}
