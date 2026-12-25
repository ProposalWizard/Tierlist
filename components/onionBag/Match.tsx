"use client";
/** Onion Bag: the match itself. The rules live in lib/onionBag/game.ts; this is the picture, the clock and the keys. */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { condition, sure } from "@/lib/onionBag/data";
import type { Everything } from "@/lib/onionBag/load";
import type { Hit } from "@/lib/onionBag/search";
import { TIERS } from "@/lib/onionBag/rules";
import { CORNERS, LINES, linesOf, MATCH_MS, shoot, totals, type Shot } from "@/lib/onionBag/game";
import { buzz, type Sound } from "@/lib/onionBag/sound";
import { hushed } from "@/lib/onionBag/hush";
import { Keeper, type Pose } from "./Keepers";
import { CondIcon, Label, Onion } from "./Labels";
import { Cross, SoundIcon, type MatchSetup } from "./OnionBag";

const KEYS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
const minute = (ms: number) => Math.min(90, Math.floor((MATCH_MS - ms) / 2000));
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const pick = <T,>(l: T[], n: number) => l[n % l.length];

interface Props {
  m: MatchSetup; all: Everything; snd: Sound; soundOn: boolean; onSound: () => void;
  onHalf: (ms: number) => void; onEnd: () => void; onHome: () => void;
  panel: (answers: () => void) => ReactNode;
  duel?: (close: () => void) => ReactNode;
}

export default function Match({ m, all, snd, soundOn, onSound, onHalf, onEnd, onHome, panel, duel }: Props) {
  const g = m.game;
  const root = useRef<HTMLDivElement>(null), spot = useRef<HTMLSpanElement>(null), gk = useRef<HTMLDivElement>(null), bx = useRef<HTMLDivElement>(null), by = useRef<HTMLDivElement>(null), bits = useRef<HTMLDivElement>(null), bar = useRef<HTMLElement | null>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const openFrom = (i: number) => { for (let k = 1; k <= 9; k++) { const j = (i + k) % 9; if (!g.goals[j]) return j; } return i; };
  const [phase, setPhaseNow] = useState<"in" | "on" | "shot" | "over">(m.over ? "over" : "in");
  const phaseRef = useRef(phase);
  const setPhase = (p: typeof phase) => { phaseRef.current = p; setPhaseNow(p); };
  const [sel, setSel] = useState(() => openFrom(8));
  const [typed, setTyped] = useState("");
  const typedRef = useRef(""); typedRef.current = typed;
  const [at, setAt] = useState(0);
  const [note, setNote] = useState<Shot | null>(null);
  const [pose, setPose] = useState<Pose>("ready");
  const [say, setSay] = useState("");
  const [stamp, setStamp] = useState<{ t: string; c: string; k: number; pts?: string } | null>(null);
  const [fresh, setFresh] = useState(-1);
  const [min, setMin] = useState(minute(m.ms));
  const [added, setAdded] = useState(false);
  const [names, setNames] = useState(-1);
  const [face, setFace] = useState(!!duel && m.over);
  const left = useRef(m.ms), run = useRef(false), extra = useRef(false), count = useRef(0), waits = useRef<(() => void) | null>(null), gone = useRef(false), held = useRef(0);

  const sum = totals(g.goals), lines = linesOf(g.goals);
  const hits = useMemo(() => all.finder.find(typed, 3), [all, typed]);

  // the labels turn over, the whistle goes, the clock starts
  useEffect(() => {
    gone.current = false;
    if (m.over) return;
    const id = setTimeout(() => { snd.play("start", 0.5); setPhase("on"); run.current = true; }, calm() ? 100 : 1150);
    return () => { clearTimeout(id); gone.current = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const whistle = useCallback(() => {
    if (phaseRef.current === "over") return;
    run.current = false;
    setPhase("over"); setTyped(""); setNote(null); setSay("");
    snd.play("end", 0.6);
    const s = totals(g.goals);
    setPose(s.scored > 4 ? "sad" : "cheer");
    onEnd();
    if (duel) setTimeout(() => { if (!gone.current) setFace(true); }, 1100);
  }, [duel, g, onEnd, snd]);
  const whistleRef = useRef(whistle); whistleRef.current = whistle;
  const halfRef = useRef(onHalf); halfRef.current = onHalf;

  useEffect(() => {
    if (m.over) return;
    let last = performance.now(), saved = 0, shown = minute(left.current);
    const id = setInterval(() => {
      const now = performance.now(), dt = Math.min(now - last, 60_000);
      last = now;
      if (!run.current) return;
      left.current -= dt;
      if (left.current <= 0 && !extra.current && typedRef.current.length > 2) { extra.current = true; left.current = 6000; setAdded(true); }
      if (left.current <= 0) { whistleRef.current(); return; }
      if (bar.current) bar.current.style.transform = `scaleX(${extra.current ? 0 : left.current / MATCH_MS})`;
      const v = extra.current ? 90 : minute(left.current);
      if (v !== shown) { shown = v; setMin(v); if (v >= 82 && v < 90) snd.play("tick", 0.35, v > 86 ? 1.3 : 1); }
      if (now - saved > 1500) { saved = now; halfRef.current(Math.max(1000, left.current)); }
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Wait, unless the player starts typing the next name. */
  const wait = (ms: number) => new Promise<void>((ok) => { const id = setTimeout(done, ms); function done() { clearTimeout(id); waits.current = null; ok(); } waits.current = done; });

  const middle = (el: Element) => { const R = root.current!.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - R.left + r.width / 2, y: r.top - R.top + r.height / 2, w: r.width, h: r.height }; };
  const fly = async (to: { x: number; y: number }, ms: number, shrink: number, from = middle(spot.current!)) => {
    const o = { duration: ms, fill: "forwards" as const };
    bx.current!.style.opacity = "1";
    bx.current!.animate([{ transform: `translateX(${from.x}px)` }, { transform: `translateX(${to.x}px)` }], { ...o, easing: "linear" });
    await by.current!.animate([{ transform: `translateY(${from.y}px) scale(1.25) rotate(0deg)` }, { transform: `translateY(${to.y}px) scale(${shrink}) rotate(${to.x < from.x ? -430 : 430}deg)` }], { ...o, easing: "cubic-bezier(.16,.72,.4,1)" }).finished.catch(() => null);
  };
  const dive = (to: { x: number; y: number }, reach: number, ms: number) => {
    const k = middle(gk.current!), dx = to.x - k.x, dy = to.y - k.y;
    const lean = Math.max(-68, Math.min(68, (dx / Math.max(60, -dy)) * 42));
    gk.current!.animate([{ transform: "none" }, { transform: `translate(${-dx * 0.05}px, 8px) scale(1.08,.9)`, offset: 0.22 }, { transform: `translate(${dx * reach}px, ${dy * reach + 18}px) rotate(${lean}deg) scale(1.06)`, offset: 0.62, easing: "ease-in" }, { transform: `translate(${dx * reach * 0.7}px, 6px) rotate(${lean * 1.2}deg)`, offset: 0.9 }, { transform: "none" }], { duration: ms * 2.3, easing: "cubic-bezier(.2,.7,.4,1)" });
  };
  const burst = (x: number, y: number, colour: string, n: number) => {
    if (calm()) return;
    for (let i = 0; i < n; i++) {
      const s = document.createElement("i"), a = Math.random() * 6.283, d = 40 + Math.random() * 120;
      s.style.background = i % 3 ? colour : "#ffb347";
      bits.current!.appendChild(s);
      s.animate([{ transform: `translate(${x}px,${y}px) rotate(0) scale(1)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d - 30}px) rotate(${Math.random() * 500}deg) scale(1)`, opacity: 1, offset: 0.5 }, { transform: `translate(${x + Math.cos(a) * d * 1.3}px,${y + Math.sin(a) * d + 120}px) rotate(${Math.random() * 900}deg) scale(.5)`, opacity: 0 }], { duration: 750 + Math.random() * 500, easing: "cubic-bezier(.15,.7,.5,1)" }).finished.then(() => s.remove(), () => s.remove());
    }
  };
  const shake = (px: number) => { if (!calm()) root.current!.animate([0, 1, -0.8, 0.6, -0.4, 0.2, 0].map((k, i) => ({ transform: `translate(${(k * px).toFixed(1)}px,${((i % 2 ? -1 : 1) * k * px * 0.6).toFixed(1)}px)` })), { duration: 340, easing: "linear" }); };

  const kick = async (h: Hit | undefined) => {
    if (!h || phaseRef.current !== "on") return;
    const cell = cells.current[sel];
    if (!cell || !root.current) return;
    const square = sel, shot = shoot(g, square, h.players), to = middle(cell), n = count.current++, quick = calm(), ms = quick ? 60 : 430;
    run.current = false;
    setPhase("shot"); setTyped(""); setAt(0); setNote(null); setSay("");
    snd.wake(); snd.play("kick", 0.75, shot.kind === "goal" ? 1 + TIERS.indexOf(shot.goal.tier) * 0.05 : 1);
    if (shot.kind === "saved") { setPose("reach"); dive(to, 0.96, ms); await fly({ x: to.x, y: to.y }, ms, 0.8); }
    else if (shot.kind === "goal") { setPose("reach"); dive(to, 0.6, ms); await fly(to, ms, 0.72); }
    else {
      const c = square % 3, off = c === 0 ? { x: to.x - to.w * 1.1, y: to.y - 26 } : c === 2 ? { x: to.x + to.w * 0.95, y: to.y - 40 } : { x: to.x + 20, y: middle(cells.current[1]!).y - to.h * 1.45 };
      await fly(off, ms * 1.2, 0.6);
    }
    if (gone.current) return;
    const ballOut = (o: Keyframe[], d: number) => by.current!.animate(o, { duration: quick ? 1 : d, fill: "forwards", easing: "ease-in" });
    if (shot.kind === "goal") {
      const { goal, lines: made } = shot, i = TIERS.indexOf(goal.tier);
      bx.current!.style.opacity = "0";
      setFresh(square); setPose("sad"); setSay(pick(m.keeper.beaten, n)); setNote(shot);
      snd.play("net", 0.9); snd.play(i > 2 ? "roar" : "cheer", 0.35 + i * 0.12, 1, 0.04);
      buzz(i > 3 ? [30, 40, 60] : i > 2 ? [25, 30, 25] : 22);
      setStamp({ t: goal.tier.name, c: goal.tier.colour, k: n, pts: `+${goal.pts}` });
      burst(to.x, to.y, goal.tier.colour, 6 + i * 7);
      if (i > 1) shake(2 + i * 1.8);
      await wait(made.length ? 700 : 620 + i * 170);
      if (made.length) { snd.play("line", 0.5); buzz([15, 20, 15]); setStamp({ t: made.length > 1 ? `${made.length} lines` : "Three in a row", c: "#fff3d3", k: n + 0.5, pts: `+${made.length * 50}` }); await wait(850); }
    } else if (shot.kind === "saved") {
      snd.play("save", 1); buzz(40); shake(3);
      setPose("cheer"); setSay(pick(m.keeper.saved, n)); setNote(shot);
      ballOut([{ transform: `translateY(${to.y}px) scale(.8)`, opacity: 1 }, { transform: `translateY(${to.y + 90}px) scale(.8) rotate(90deg)`, opacity: 0 }], 420);
      setStamp({ t: "Saved!", c: "#ffffff", k: n });
      await wait(1150);
    } else {
      snd.play("groan", 0.35); buzz(15);
      setPose("cheer"); setSay(shot.used ? "Had him already." : pick(m.keeper.wide, n)); setNote(shot);
      bx.current!.style.opacity = "0";
      setStamp({ t: shot.used ? "Used him!" : "Wide!", c: "#ffffff", k: n });
      await wait(1000);
    }
    if (gone.current) return;
    bx.current!.style.opacity = "0";
    setStamp(null); setPose("ready"); setFresh(-1);
    halfRef.current(Math.max(1000, left.current));
    if (g.goals.every(Boolean) || extra.current) { whistle(); return; }
    if (shot.kind === "goal") setSel(openFrom(square));
    setPhase("on"); run.current = true;
  };
  const kickRef = useRef(kick); kickRef.current = kick;

  const press = useCallback((k: string) => {
    if (phaseRef.current === "over" || phaseRef.current === "in") return;
    waits.current?.();
    setNote(null); setSay(""); setAt(0);
    setTyped((t) => (k === "del" ? t.slice(0, -1) : (t + k).slice(0, 20)));
    snd.key();
  }, [snd]);
  // a computer's own keys
  const list = useRef<{ hits: Hit[]; at: number }>({ hits, at }); list.current = { hits, at };
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "Backspace") press("del");
      else if (e.key === "Enter") { e.preventDefault(); void kickRef.current(list.current.hits[list.current.at]); }
      else if (e.key === "ArrowDown") { e.preventDefault(); setAt((a) => Math.min(a + 1, list.current.hits.length - 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setAt((a) => Math.max(0, a - 1)); }
      else if (e.key.length === 1 && (e.key.toLowerCase() !== e.key.toUpperCase() || "' -".includes(e.key))) { if (e.key !== " ") e.preventDefault(); if (e.key === " " && !typedRef.current) return; press(e.key.toLowerCase()); }
    };
    addEventListener("keydown", down);
    return () => removeEventListener("keydown", down);
  }, [press]);

  const over = phase === "over", top = [0, 1, 2].map((c) => g.squares[c].top), side = [0, 3, 6].map((r) => g.squares[r].side), s = g.squares[sel];
  const gaze: [number, number] = over || pose === "sad" ? [0, 0.5] : typed ? [-0.4, 1] : [((sel % 3) - 1) * 0.8, -1];
  return (
    <div className="ob-match" ref={root} data-phase={phase}>
      <div className="ob-awning" />
      <header className="ob-bar">
        <button className="ob-ic" onClick={onHome} aria-label="Leave"><Cross /></button>
        <div className={`ob-clock${min >= 80 && !over ? " hot" : ""}`}><b>{over ? "FT" : added ? "90+" : `${min}'`}</b><span><i ref={bar} style={{ transform: `scaleX(${over ? 0 : left.current / MATCH_MS})` }} /></span></div>
        <div className="ob-pts"><b key={sum.pts}>{sum.pts}</b><small>points</small></div>
        <div className="ob-pts"><b>{sum.scored}<em>/9</em></b><small>goals</small></div>
        <button className="ob-ic" onClick={onSound} aria-label={soundOn ? "Sound is on" : "Sound is off"}><SoundIcon on={soundOn} /></button>
      </header>
      <section className="ob-goal">
        <div className="ob-num"><small>{m.daily ? "Bag" : "Extra"}</small><b>{m.n}</b></div>
        {top.map((id, c) => <Label key={c} id={id} area={`1 / ${c + 2}`} cover={phase === "in"} on={!over && sel % 3 === c} tilt={[-2.5, 1.5, -1][c]} />)}
        {[0, 1, 2].map((r) => [
          <Label key={`s${r}`} id={side[r]} area={`${r + 2} / 1`} side cover={phase === "in"} on={!over && Math.floor(sel / 3) === r} tilt={[1.5, -1.5, 1][r]} />,
          ...[0, 1, 2].map((c) => {
            const i = r * 3 + c, goal = g.goals[i];
            return (
              <button key={i} ref={(el) => { cells.current[i] = el; }} style={{ gridArea: `${r + 2} / ${c + 2}` }} className={`ob-cell${sel === i && !goal && !over ? " sel" : ""}${goal ? " in" : ""}${fresh === i ? " fresh" : ""}`} aria-label={`${condition(top[c]).big} and ${condition(side[r]).big}${goal ? `: ${goal.p.name}` : ""}`}
                onClick={() => { if (over) setNames(i); else if (!goal && phase === "on") { setSel(i); setNote(null); setSay(""); } }}>
                {goal ? <span className="ob-stk" style={{ background: goal.tier.colour, transform: `rotate(${((i * 37) % 7) - 3}deg)` }}><b style={{ fontSize: fit(goal.p.name) }}>{goal.p.name}</b><small>{goal.tier.name} {goal.pts}</small></span>
                  : over ? <span className="ob-shut"><Glove /></span> : CORNERS.includes(i) ? <span className="ob-x2">x2</span> : null}
              </button>);
          }),
        ])}
        <svg className="ob-ropes" viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden>{(over ? [] : lines).map((l) => { const a = l[0], b = l[2]; return <path key={LINES.indexOf(l)} pathLength={1} d={`M${50 + (a % 3) * 100} ${50 + Math.floor(a / 3) * 100}L${50 + (b % 3) * 100} ${50 + Math.floor(b / 3) * 100}`} />; })}</svg>
        {stamp && <div className="ob-stamp" key={stamp.k} style={{ color: stamp.c }}>{stamp.t}{stamp.pts && <small>{stamp.pts}</small>}</div>}
      </section>
      <div className="ob-strip">
        <div className="ob-gk" ref={gk} style={{ left: `${over ? 50 : 40 + (sel % 3) * 16}%` }}><Keeper look={m.keeper.id} pose={pose} gaze={gaze} /></div>
        {say && <div className={`ob-say${sel % 3 === 2 ? " l" : ""}`}>{say}</div>}
      </div>
      <section className="ob-counter">
        {over ? panel(() => setNames(nextUseful(g.goals))) : <>
          <div className="ob-type" aria-live="polite"><span ref={spot} className="ob-ball"><Onion size={34} /></span>{typed ? <b>{typed}<i /></b> : <span className="ob-ph">Type a player</span>}</div>
          <div className="ob-mid">
            {typed.length > 1 ? (hits.length ? hits.map((h, i) => <button key={h.players[0].i} className={`ob-hit${i === at ? " on" : ""}`} onClick={() => void kick(h)}><b>{h.name}</b>{h.also && <small>{h.also}</small>}</button>) : <p className="ob-none">Nobody by that name</p>)
              : note ? <Said shot={note} top={s.top} side={s.side} square={sel} g={g} /> : (
                <div className="ob-ask"><Ask id={s.side} /><i>+</i><Ask id={s.top} /></div>)}
          </div>
          <div className="ob-keys">{KEYS.map((row, r) => <div key={r}>{row.split("").map((k) => <button key={k} onPointerDown={(e) => { e.preventDefault(); snd.wake(); press(k); }}>{k}</button>)}{r === 2 && <button className="del" aria-label="Delete" onPointerDown={(e) => { e.preventDefault(); press("del"); clearTimeout(held.current); held.current = window.setTimeout(() => setTyped(""), 420); }} onPointerUp={() => clearTimeout(held.current)} onPointerLeave={() => clearTimeout(held.current)} onPointerCancel={() => clearTimeout(held.current)}><svg viewBox="0 0 28 20" width="28" height="20" aria-hidden><path d="M9 2h16v16H9L2 10z" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinejoin="round" /><path d="M13 7l7 6M20 7l-7 6" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" /></svg></button>}</div>)}</div>
        </>}
      </section>
      <div className="ob-fx" aria-hidden><div ref={bx} className="ob-bx"><div ref={by} className="ob-by"><Onion size={42} /></div></div><div ref={bits} className="ob-bits" /></div>
      {names >= 0 && <Answers m={m} at={names} go={setNames} close={() => setNames(-1)} />}
      {face && duel?.(() => setFace(false))}
    </div>
  );
}

const fit = (name: string) => { const w = Math.max(...name.split(/[ -]/).map((x) => x.length)); return w > 11 ? "0.74em" : w > 9 ? "0.86em" : undefined; };
const nextUseful = (goals: (unknown | null)[]) => { const i = goals.findIndex((x) => !x); return i < 0 ? 0 : i; };
const Glove = () => <svg viewBox="-20 -36 40 52" width="30" height="38" aria-hidden><path d="M-12-1c-7-9-10-20-8-27 1-5 8-6 10-1l3 9-2-17c-1-7 9-8 10-1l2 15 3-16c2-7 11-5 10 2l-3 18c4-5 11-3 9 3-3 9-8 15-14 19-6 3-15 2-20-4z" fill="#ffe7b8" fillOpacity=".5" /></svg>;
const Ask = ({ id }: { id: string }) => { const c = condition(id); return <div><CondIcon id={id} size={34} /><span><small>{c.small}</small><b>{c.big}</b></span></div>; };

/** What just happened, in one line and one reason. */
function Said({ shot, square, g }: { shot: Shot; top: string; side: string; square: number; g: MatchSetup["game"] }) {
  if (shot.kind === "goal") return <div className="ob-said goal" style={{ background: shot.goal.tier.colour }}><b>{shot.goal.p.name}</b><span>{shot.goal.tier.name}{shot.corner ? ", top corner: points doubled" : ""}</span></div>;
  if (shot.kind === "saved") return <div className="ob-said"><b>{shot.p.name}</b><span>Right, but the keeper knew him. <u>Go rarer.</u></span></div>;
  const s = g.squares[square], t = condition(s.top), d = condition(s.side);
  if (shot.used) return <div className="ob-said"><b>{shot.p.name}</b><span>One goal each. Somebody else.</span></div>;
  return <div className="ob-said"><b>{shot.p.name}</b>{[[d, shot.side], [t, shot.top]].map(([c, ok], i) => { const k = c as typeof t; return <span key={i} className={ok ? "ok" : "no"}>{ok ? `${k.small} ${k.big}` : k.no}</span>; })}</div>;
}

/** Everyone who would have gone in, best first. */
function Answers({ m, at, go, close }: { m: MatchSetup; at: number; go: (i: number) => void; close: () => void }) {
  const s = m.game.squares[at], mine = m.game.goals[at], show = s.answers.filter((a) => a.p.i === mine?.p.i || (!hushed(a.p.name) && sure(a.p, s.top) && sure(a.p, s.side)));
  const knew = show.filter((a) => a.rank <= s.knows);
  return (
    <div className="ob-full ob-list">
      <header><button className="ob-ic" onClick={close} aria-label="Close"><Cross /></button><Label id={s.side} side /><i>+</i><Label id={s.top} /></header>
      {mine ? <p className="ob-you">You: <b>{mine.p.name}</b>, {mine.tier.name}</p> : <p className="ob-you">You did not score here</p>}
      <section><h3 style={{ background: "#fff3d3" }}>{m.keeper.name} knew</h3><p>{knew.map((a) => <span key={a.p.i}>{a.p.name}</span>)}</p></section>
      {TIERS.slice().reverse().map((t) => {
        const l = show.filter((a) => a.tier === t && a.rank > s.knows).sort((a, b) => b.p.fame - a.p.fame);
        return l.length ? <section key={t.id}><h3 style={{ background: t.colour }}>{t.name}s <b>{l.length}</b></h3><p>{l.slice(0, 14).map((a) => <span key={a.p.i} className={a.p.i === mine?.p.i ? "me" : ""}>{a.p.name}</span>)}{l.length > 14 && <em>and {l.length - 14} more</em>}</p></section> : null;
      })}
      <nav>{m.game.squares.map((_, i) => <button key={i} className={i === at ? "on" : ""} style={{ background: m.game.goals[i]?.tier.colour }} onClick={() => go(i)} aria-label={`Square ${i + 1}`} />)}</nav>
    </div>
  );
}
