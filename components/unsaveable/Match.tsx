"use client";
/** Unsaveable: the match itself. The rules live in lib/unsaveable/game.ts; this is the picture, the clock and the keys. */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { asset } from "@/lib/gameAsset";
import { condition, sure } from "@/lib/unsaveable/data";
import type { Everything } from "@/lib/unsaveable/load";
import type { Hit } from "@/lib/unsaveable/search";
import { TIERS } from "@/lib/unsaveable/rules";
import { CORNERS, linesOf, MATCH_MS, shoot, totals, type Shot } from "@/lib/unsaveable/game";
import { buzz, type Sound } from "@/lib/unsaveable/sound";
import { hushed } from "@/lib/unsaveable/hush";
import { asked, asks, Cross, Delete, Glove, Label, SoundIcon, Tick, Tile, wordsOf } from "./Labels";
import Net, { type NetHandle } from "./Net";
import type { MatchSetup } from "./Unsaveable";

const KEYS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
const minute = (ms: number) => Math.min(90, Math.floor((MATCH_MS - ms) / 2000));
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const img = (f: string) => asset(`/unsaveable/img/${f}.webp`);

/**
 * The keeper is a set of still pictures of our own 3D footballer, 2.9 m
 * across. For each: where the ball sits in his gloves, the middle of his body,
 * and how far he has turned over (all measured off the pictures).
 */
type Leap = "rt" | "rm" | "rb" | "ct" | "cm" | "cb";
const LEAP: Record<Leap, { ball: [number, number]; body: [number, number]; turn: number }> = {
  rt: { ball: [0.78, 0.2], body: [0.547, 0.393], turn: 44 }, rm: { ball: [0.8, 0.42], body: [0.5, 0.446], turn: 80 }, rb: { ball: [0.8, 0.62], body: [0.514, 0.573], turn: 97 },
  ct: { ball: [0.5, 0.16], body: [0.477, 0.47], turn: 4 }, cm: { ball: [0.5, 0.42], body: [0.5, 0.525], turn: 0 }, cb: { ball: [0.5, 0.74], body: [0.5, 0.628], turn: 0 },
};
const FOOT = 0.848, STAND: [number, number] = [0.499, 0.539];

interface Props {
  m: MatchSetup; all: Everything; snd: Sound; soundOn: boolean; onSound: () => void;
  onHalf: (ms: number) => void; onEnd: () => void; onHome: () => void;
  panel: (answers: () => void) => ReactNode;
  duel?: (close: () => void) => ReactNode;
}
interface Stage { gl: number; gt: number; gw: number; gh: number; man: number }

export default function Match({ m, all, snd, soundOn, onSound, onHalf, onEnd, onHome, panel, duel }: Props) {
  const g = m.game;
  const root = useRef<HTMLDivElement>(null), dock = useRef<HTMLElement>(null), spot = useRef<HTMLDivElement>(null), bx = useRef<HTMLDivElement>(null), by = useRef<HTMLDivElement>(null), deep = useRef<HTMLImageElement>(null);
  const man = useRef<HTMLDivElement>(null), leap = useRef<HTMLImageElement>(null), bits = useRef<HTMLDivElement>(null), stand = useRef<HTMLDivElement>(null), bar = useRef<HTMLElement | null>(null), net = useRef<NetHandle>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]), stage = useRef<Stage>({ gl: 84, gt: 120, gw: 300, gh: 222, man: 240 });
  const openFrom = (i: number) => { for (let k = 1; k <= 9; k++) { const j = (i + k) % 9; if (!g.goals[j]) return j; } return i; };
  const [phase, setPhaseNow] = useState<"in" | "on" | "shot" | "over">(m.over ? "over" : "in");
  const phaseRef = useRef(phase);
  const setPhase = (p: typeof phase) => { phaseRef.current = p; setPhaseNow(p); };
  const [sel, setSel] = useState(() => openFrom(8));
  const [typed, setTyped] = useState("");
  const typedRef = useRef(""); typedRef.current = typed;
  const [at, setAt] = useState(0);
  const [note, setNote] = useState<Shot | null>(null);
  const [stamp, setStamp] = useState<{ t: string; c: string; k: number; pts?: string } | null>(null);
  const [fresh, setFresh] = useState(-1);
  const [air, setAir] = useState(-1);
  const [min, setMin] = useState(minute(m.ms));
  const [added, setAdded] = useState(false);
  const [names, setNames] = useState(-1);
  const [face, setFace] = useState(!!duel && m.over);
  const left = useRef(m.ms), run = useRef(false), extra = useRef(false), count = useRef(0), waits = useRef<(() => void) | null>(null), gone = useRef(false), held = useRef(0);

  // a goal counts when the ball lands, not when it is struck
  const goals = air < 0 ? g.goals : g.goals.map((x, i) => (i === air ? null : x)), sum = totals(goals), lines = linesOf(goals), lined = new Set(lines.flat());
  const hits = useMemo(() => all.finder.find(typed, 3), [all, typed]);

  // the goal in the picture is stretched over the grid, so it fills whatever the phone has left
  useLayoutEffect(() => {
    const fit = () => {
      const el = root.current, d = dock.current;
      if (!el || !d) return;
      const W = el.clientWidth, H = el.clientHeight, top = H < 730 ? 50 : 58, labels = H < 730 ? 62 : 71, room = H - (Number(d.dataset.tall) || d.offsetHeight) - top - labels;
      const gl = Math.round(clamp(W * 0.215, 66, 98)), gw = W - gl - 8, gh = Math.round(clamp(room - (H < 730 ? 50 : 92), gw * 0.56, gw * 0.84)), gt = top + labels + Math.max(0, Math.round((room - gh - 118) * 0.3));
      const sx = gw / 300, sy = gh / 222;
      stage.current = { gl, gt, gw, gh, man: 240.7 * Math.sqrt(sx * sy) };
      const set = (k: string, v: number) => el.style.setProperty(k, `${v.toFixed(2)}px`);
      set("--gl", gl); set("--gt", gt); set("--gw", gw); set("--gh", gh); set("--lab", labels - 12); set("--man", stage.current.man);
      set("--px", gl - 115 * sx); set("--py", gt - 334 * sy); set("--pw", 530 * sx); set("--ph", 950 * sy);
      set("--nx", gl - 8 * sx); set("--ny", gt - 8 * sy); set("--nw", 316 * sx); set("--nh", 238 * sy);
      set("--spot", gt + gh + (H - (Number(d.dataset.tall) || d.offsetHeight) - gt - gh) * 0.53);
      if (phaseRef.current !== "over") d.dataset.tall = String(d.offsetHeight);
    };
    fit();
    const ro = new ResizeObserver(() => { if (phaseRef.current !== "over" && dock.current) delete dock.current.dataset.tall; fit(); });
    ro.observe(root.current!);
    return () => ro.disconnect();
  }, []);
  useEffect(() => { for (const k of ["rt", "rm", "rb", "ct", "cm", "cb"]) new Image().src = img(`k-${k}`); }, []);

  // the ball goes down, the whistle goes, the clock starts
  useEffect(() => {
    gone.current = false;
    if (m.over) return;
    const id = setTimeout(() => { snd.play("start", 0.5); setPhase("on"); run.current = true; }, calm() ? 100 : 1000);
    return () => { clearTimeout(id); gone.current = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const whistle = useCallback(() => {
    if (phaseRef.current === "over") return;
    run.current = false;
    setPhase("over"); setTyped(""); setNote(null);
    snd.play("end", 0.6);
    onEnd();
    if (duel) setTimeout(() => { if (!gone.current) setFace(true); }, 1100);
  }, [duel, onEnd, snd]);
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

  /** The ball: straight across, quick then slow up the picture, so the flight bends. Three ghosts of it make the blur. */
  const fly = async (to: { x: number; y: number }, ms: number, end: number) => {
    const from = middle(spot.current!), turn = to.x < from.x ? -1 : 1;
    bx.current!.style.opacity = "1";
    bx.current!.animate([{ transform: `translateX(${from.x}px)` }, { transform: `translateX(${to.x}px)` }], { duration: ms, fill: "forwards", easing: "cubic-bezier(.45,.05,.75,.75)" });
    const up = [{ transform: `translateY(${from.y}px) scale(1) rotate(0deg)` }, { transform: `translateY(${to.y}px) scale(${end}) rotate(${turn * 300}deg)` }];
    const [ball, ...ghosts] = Array.from(by.current!.children) as HTMLElement[];
    ghosts.forEach((el, i) => el.animate([{ ...up[0], opacity: 0 }, { opacity: 0.34 - i * 0.09, offset: 0.25 }, { ...up[1], opacity: 0 }], { duration: ms, delay: 20 + i * 20, easing: "cubic-bezier(.16,.72,.4,1)" }));
    await ball.animate(up, { duration: ms, fill: "forwards", easing: "cubic-bezier(.16,.72,.4,1)" }).finished.catch(() => null);
  };
  /** The keeper goes. With `short` his gloves finish a hand's length from the ball. */
  const go = (square: number, to: { x: number; y: number }, ms: number, short: boolean) => {
    const el = leap.current!, { gl, gt, gw, gh, man: size } = stage.current, r = Math.floor(square / 3), c = square % 3;
    // a goal down the middle: he has gone the wrong way
    const away = short && c === 1, side = away ? (count.current % 2 ? 1 : -1) : c - 1, key = (side ? `r${"tmb"[away ? 1 : r]}` : `c${"tmb"[r]}`) as Leap, k = LEAP[key], mirror = side < 0;
    const x = away ? gl + gw * (0.5 + side * 0.4) : to.x - (short ? side * size * 0.17 : 0), y = away ? gt + gh * 0.62 : to.y + (short ? size * 0.11 : 0);
    const ax = mirror ? 1 - k.ball[0] : k.ball[0], cx = mirror ? 1 - k.body[0] : k.body[0], l = x - ax * size, t = y - k.ball[1] * size;
    const dx = gl + gw * 0.5 - (l + cx * size), dy = gt + gh - (FOOT - STAND[1]) * size - (t + k.body[1] * size), flip = mirror ? " scaleX(-1)" : "";
    el.src = img(`k-${key}`);
    Object.assign(el.style, { left: `${l}px`, top: `${t}px`, transformOrigin: `${cx * 100}% ${k.body[1] * 100}%` });
    man.current!.style.opacity = "0";
    const end = `rotate(0deg)${flip}`;
    el.animate([{ opacity: 1, transform: `translate(${dx}px,${dy}px) rotate(${-side * k.turn * 0.8}deg)${flip}` }, { opacity: 1, transform: `translate(0,0) ${end}` }], { duration: ms * 0.95, fill: "both", easing: "cubic-bezier(.3,.5,.35,1)" });
    return (drop: number, hold: number) => { const a = el.animate([{ opacity: 1, transform: `translate(0,0) ${end}` }, { opacity: 1, transform: `translate(0,${drop * 0.8}px) rotate(${side * 5}deg)${flip}`, offset: 0.7 }, { opacity: 0, transform: `translate(0,${drop}px) rotate(${side * 6}deg)${flip}` }], { duration: 520, delay: hold, fill: "forwards", easing: "ease-in" }); a.finished.then(back, () => null); };
  };
  const back = () => { if (man.current) man.current.style.opacity = "1"; };
  const clear = () => { for (const el of [leap.current, deep.current]) el?.getAnimations().forEach((a) => a.cancel()); if (bx.current) bx.current.style.opacity = "0"; back(); };

  const burst = (x: number, y: number, colour: string, n: number) => {
    if (calm()) return;
    for (let i = 0; i < n; i++) {
      const s = document.createElement("i"), a = Math.random() * 6.283, d = 30 + Math.random() * 110, w = 3 + Math.random() * 5;
      Object.assign(s.style, { background: i % 4 ? colour : "#fff", width: `${w}px`, height: `${w * (i % 3 ? 1 : 2.4)}px` });
      bits.current!.appendChild(s);
      const off = () => s.remove();
      s.animate([{ transform: `translate(${x}px,${y}px) rotate(0)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d - 24}px) rotate(${Math.random() * 400}deg)`, opacity: 1, offset: 0.45 }, { transform: `translate(${x + Math.cos(a) * d * 1.2}px,${y + Math.sin(a) * d + 130}px) rotate(${Math.random() * 800}deg)`, opacity: 0 }], { duration: 800 + Math.random() * 500, easing: "cubic-bezier(.15,.7,.5,1)" }).finished.then(off, off);
    }
  };
  /** Cameras going off in the stand. */
  const cameras = (n: number) => {
    if (calm()) return;
    const { gt, gh } = stage.current, W = root.current!.clientWidth;
    for (let i = 0; i < n; i++) {
      const s = document.createElement("i"), off = () => s.remove();
      Object.assign(s.style, { left: `${Math.random() * W}px`, top: `${20 + Math.random() * (gt + gh * 0.42)}px` });
      stand.current!.appendChild(s);
      s.animate([{ opacity: 0, transform: "scale(.3)" }, { opacity: 1, transform: "scale(1)", offset: 0.2 }, { opacity: 0, transform: "scale(.6)" }], { duration: 260, delay: Math.random() * 1100, fill: "both" }).finished.then(off, off);
    }
  };
  const shake = (px: number) => { if (!calm()) root.current!.animate([0, 1, -0.8, 0.6, -0.4, 0.2, 0].map((k, i) => ({ transform: `translate(${(k * px).toFixed(1)}px,${((i % 2 ? -1 : 1) * k * px * 0.6).toFixed(1)}px)` })), { duration: 340, easing: "linear" }); };

  const kick = async (h: Hit | undefined) => {
    if (!h || phaseRef.current !== "on") return;
    const cell = cells.current[sel];
    if (!cell || !root.current) return;
    const square = sel, shot = shoot(g, square, h.players), to = middle(cell), n = ++count.current, quick = calm(), ms = quick ? 60 : 470;
    run.current = false;
    clear();
    if (shot.kind === "goal") setAir(square);
    setPhase("shot"); setTyped(""); setAt(0); setNote(null);
    snd.wake(); snd.play("kick", 0.75, shot.kind === "goal" ? 1 + TIERS.indexOf(shot.goal.tier) * 0.05 : 1);
    const { gl, gt, gw, gh } = stage.current;
    let land: ((drop: number, hold: number) => void) | null = null;
    if (shot.kind === "wide") {
      const c = square % 3, off = c === 0 ? { x: gl - 34, y: to.y - 30 } : c === 2 ? { x: gl + gw + 26, y: to.y - 44 } : { x: to.x + 26, y: gt - 58 };
      await fly(off, ms * 1.25, 0.3);
    } else { land = go(square, to, ms, shot.kind === "goal"); await fly(to, ms, shot.kind === "goal" ? 0.42 : 0.36); }
    if (gone.current) return;
    if (shot.kind === "goal") {
      const { goal, lines: made } = shot, i = TIERS.indexOf(goal.tier);
      // from here the ball is behind the net: it drops down the back of it
      bx.current!.style.opacity = "0";
      const d = deep.current!, floor = gt + gh - 12;
      d.animate([{ opacity: 1, transform: `translate(${to.x}px,${to.y}px) scale(.42)` }, { opacity: 1, transform: `translate(${to.x}px,${to.y - 4}px) scale(.37)`, offset: 0.16, easing: "cubic-bezier(.5,0,.9,.6)" }, { opacity: 1, transform: `translate(${to.x + 5}px,${floor}px) scale(.37) rotate(120deg)`, offset: 0.62, easing: "cubic-bezier(.2,.6,.4,1)" }, { opacity: 1, transform: `translate(${to.x + 9}px,${floor - 14}px) scale(.37) rotate(150deg)`, offset: 0.76, easing: "ease-in" }, { opacity: 1, transform: `translate(${to.x + 14}px,${floor}px) scale(.37) rotate(190deg)` }], { duration: quick ? 1 : 900, fill: "forwards" });
      net.current?.hit((to.x - gl + 8) / (gw + 16), (to.y - gt + 8) / (gh + 16), quick ? 0 : 1 + i * 0.16);
      land?.(stage.current.man * 0.16, 60);
      setAir(-1); setFresh(square); setNote(shot);
      snd.play("net", 0.9); snd.play(i > 2 ? "roar" : "cheer", 0.35 + i * 0.12, 1, 0.04);
      buzz(i > 3 ? [30, 40, 60] : i > 2 ? [25, 30, 25] : 22);
      setStamp({ t: goal.tier.name, c: goal.tier.colour, k: n, pts: `+${goal.pts}` });
      burst(to.x, to.y, goal.tier.colour, 4 + i * 7);
      cameras([0, 3, 8, 18, 32][i]);
      if (i > 1) shake(2 + i * 1.6);
      await wait(made.length ? 800 : 700 + i * 200);
      if (made.length) { snd.play("line", 0.5); buzz([15, 20, 15]); setStamp({ t: made.length > 1 ? `${made.length} lines` : "Three in a row", c: "#ffffff", k: n + 0.5, pts: `+${made.length * 50}` }); await wait(900); }
    } else if (shot.kind === "saved") {
      snd.play("save", 1); buzz(40); shake(3);
      setNote(shot); setStamp({ t: "Saved", c: "#ffffff", k: n });
      const drop = stage.current.man * 0.1, ball = by.current!.children[0];
      if (!quick) ball.animate([{ transform: `translateY(${to.y}px) scale(.36)`, opacity: 1 }, { transform: `translateY(${to.y + drop * 0.8}px) scale(.36)`, opacity: 1, offset: 0.7 }, { transform: `translateY(${to.y + drop}px) scale(.36)`, opacity: 0 }], { duration: 520, delay: 620, fill: "both", easing: "ease-in" });
      land?.(drop, 620);
      await wait(1250);
    } else {
      snd.play("groan", 0.35); buzz(15);
      setNote(shot);
      bx.current!.style.opacity = "0";
      setStamp({ t: shot.used ? "Used him" : "Wide", c: "#ffffff", k: n });
      await wait(1050);
    }
    if (gone.current) return;
    clear(); setStamp(null); setFresh(-1);
    halfRef.current(Math.max(1000, left.current));
    if (g.goals.every(Boolean) || extra.current) { whistle(); return; }
    if (shot.kind === "goal") setSel(openFrom(square));
    setPhase("on"); run.current = true;
  };
  const kickRef = useRef(kick); kickRef.current = kick;

  const press = useCallback((k: string) => {
    if (phaseRef.current === "over" || phaseRef.current === "in") return;
    waits.current?.();
    setNote(null); setAt(0);
    setTyped((t) => (k === "del" ? t.slice(0, -1) : (t + k).slice(0, 20)));
    snd.key();
  }, [snd]);
  // a computer's own keys
  const list = useRef<{ hits: Hit[]; at: number }>({ hits, at }); list.current = { hits, at };
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement)?.tagName === "INPUT") return;
      const step = { ArrowUp: -3, ArrowDown: 3, ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (e.key === "Backspace") press("del");
      else if (e.key === "Enter") { e.preventDefault(); void kickRef.current(list.current.hits[list.current.at]); }
      else if (step && typedRef.current) { e.preventDefault(); setAt((a) => clamp(a + Math.sign(step), 0, list.current.hits.length - 1)); }
      else if (step && phaseRef.current === "on") { e.preventDefault(); setNote(null); setSel((s) => { for (let k = s + step; k >= 0 && k < 9; k += step) { if (Math.abs(step) === 1 && Math.floor(k / 3) !== Math.floor(s / 3)) break; if (!g.goals[k]) return k; } return s; }); }
      else if (e.key.length === 1 && (e.key.toLowerCase() !== e.key.toUpperCase() || "' -".includes(e.key))) { if (e.key !== " ") e.preventDefault(); if (e.key === " " && !typedRef.current) return; press(e.key.toLowerCase()); }
    };
    addEventListener("keydown", down);
    return () => removeEventListener("keydown", down);
  }, [press, g]);

  const over = phase === "over", lit = phase !== "over" && phase !== "in", top = [0, 1, 2].map((c) => g.squares[c].top), side = [0, 3, 6].map((r) => g.squares[r].side), s = g.squares[sel];
  return (
    <div className="us-match" ref={root} data-phase={phase}>
      <div className="us-scene" aria-hidden>
        {/* eslint-disable @next/next/no-img-element */}
        <img className="us-plate" src={img("goal")} alt="" />
        <div className="us-stand" ref={stand} />
        <img className="us-deep" ref={deep} src={img("ball")} alt="" />
        <Net ref={net} className="us-net" />
        <div className="us-man" ref={man}><img src={img("k-rd")} alt="" /></div>
        <div className="us-shade" />
        {fresh >= 0 && goals[fresh] && TIERS.indexOf(goals[fresh]!.tier) > 2 && <span className="us-rays" style={{ "--c": goals[fresh]!.tier.colour, "--x": fresh % 3, "--y": Math.floor(fresh / 3) } as CSSProperties} />}
      </div>
      <header className="us-bar">
        <button className="us-ic" onClick={onHome} aria-label="Leave"><Cross /></button>
        <div className={`us-bug${min >= 80 && !over ? " hot" : ""}`}>
          <span className="t"><b>{over ? "FT" : added ? "90+" : `${min}'`}</b></span><span className="p"><b key={sum.pts}>{sum.pts}</b></span><span className="g"><b>{sum.scored}/9</b></span>
          <i><em ref={bar} style={{ transform: `scaleX(${over ? 0 : left.current / MATCH_MS})` }} /></i>
        </div>
        <button className="us-ic" onClick={onSound} aria-label={soundOn ? "Sound is on" : "Sound is off"}><SoundIcon on={soundOn} /></button>
      </header>
      <div className="us-tops">{top.map((id, c) => <Label key={c} id={id} cover={phase === "in"} on={lit && sel % 3 === c && s.fixed?.how !== "top"} />)}</div>
      <div className="us-sides">{side.map((id, r) => <Label key={r} id={id} side cover={phase === "in"} on={lit && Math.floor(sel / 3) === r && s.fixed?.how !== "side"} />)}</div>
      <div className="us-grid">
        {g.squares.map((q, i) => {
          const goal = goals[i];
          return (
            <button key={i} ref={(el) => { cells.current[i] = el; }} className={`us-cell${sel === i && !goal && phase === "on" ? " sel" : ""}${goal ? " in" : ""}${fresh === i ? " fresh" : ""}${over && !goal ? " shut" : ""}${lined.has(i) ? " lined" : ""}`} aria-label={`${asked(q)}${goal ? `: ${goal.p.name}` : ""}`}
              style={{ "--d": `${(i % 3 + Math.floor(i / 3)) * 0.09}s` } as CSSProperties} onClick={() => { if (over) setNames(i); else if (!goal && phase === "on") { setSel(i); setNote(null); } }}>
              {goal ? <Tile name={goal.p.name} tier={TIERS.indexOf(goal.tier)} foot={String(goal.pts)} /> : over ? <Glove size={26} on={false} /> : <>{q.fixed?.cell && phase !== "in" && <Own cell={q.fixed.cell} how={q.fixed.how!} />}{CORNERS.includes(i) && <u>×2</u>}</>}
            </button>);
        })}
      </div>
      <div className="us-leap" aria-hidden><img ref={leap} src={img("k-rt")} alt="" /></div>
      {over ? <p className="us-hint">Tap a square to see who you could have had</p> : <div className={`us-spot${phase === "on" || phase === "in" ? "" : " off"}`} ref={spot}><img src={img("ball")} alt="" /></div>}
      {stamp && <span className="us-dim" aria-hidden />}
      {stamp && <div className="us-stamp" key={stamp.k} style={{ color: stamp.c, "--k": Math.min(1, 8.6 / stamp.t.length), "--gl2": `${stamp.c}8c` } as CSSProperties}><b>{stamp.t}</b>{stamp.pts && <small>{stamp.pts}</small>}</div>}
      <section className="us-dock" ref={dock}>
        {over ? panel(() => setNames(nextUseful(g.goals))) : <>
          <div className="us-type" aria-live="polite">{typed ? <b>{typed}<i /></b> : <span>Type a player</span>}</div>
          <div className="us-mid">
            {typed.length > 1 ? (hits.length ? hits.map((h, i) => <button key={h.players[0].i} className={`us-hit${i === at ? " on" : ""}`} onClick={() => void kick(h)}><b>{h.name}</b>{h.also && <small>{h.also}</small>}</button>) : <p className="us-none">Nobody by that name</p>)
              : note ? <Said shot={note} square={sel} g={g} /> : <Ask s={s} />}
          </div>
          <div className="us-keys">{KEYS.map((row, r) => <div key={r}>{row.split("").map((k) => <button key={k} onPointerDown={(e) => { e.preventDefault(); snd.wake(); press(k); }}>{k}</button>)}{r === 2 && <button className="del" aria-label="Delete" onPointerDown={(e) => { e.preventDefault(); press("del"); clearTimeout(held.current); held.current = window.setTimeout(() => setTyped(""), 420); }} onPointerUp={() => clearTimeout(held.current)} onPointerLeave={() => clearTimeout(held.current)} onPointerCancel={() => clearTimeout(held.current)}><Delete /></button>}</div>)}</div>
        </>}
      </section>
      <div className="us-fx" aria-hidden><div ref={bx} className="us-bx"><div ref={by}>{[0, 1, 2, 3].map((k) => <img key={k} src={img("ball")} alt="" />)}</div></div><div ref={bits} className="us-bits" /></div>
      {names >= 0 && <Answers m={m} at={names} go={setNames} close={() => setNames(-1)} />}
      {face && duel?.(() => setFace(false))}
    </div>
  );
}

/** A square's own rule, written in the square. */
function Own({ cell, how }: { cell: string; how: string }) {
  const long = Math.max(...cell.split(/[ -]/).map((w) => w.length));
  return <span className={`us-own${cell.length > 22 || long > 9 ? " s" : ""}`}><small>{how === "and" ? "and" : how[0] === "o" ? "or" : "instead"}</small><b>{cell}</b><b className="tiny">Own rule</b></span>;
}
function Ask({ s }: { s: MatchSetup["game"]["squares"][number] }) {
  const l = asks(s), long = l.reduce((n, x) => n + x.t.length, 0), few = s.answers.length;
  return <div className={`us-ask${long > 70 ? " xs" : long > 46 ? " s" : ""}`}>{l.map((x, i) => <span key={i}>{i > 0 && <i>{x.or ? "or" : "+"}</i>}<b className={x.own ? "own" : ""}>{x.t}</b></span>)}{few < 5 && <small>{few > 1 ? `Only ${few} players fit` : "Only one player fits"}</small>}</div>;
}
const nextUseful = (goals: (unknown | null)[]) => { const i = goals.findIndex((x) => !x); return i < 0 ? 0 : i; };
/** What just happened, in one line and one reason. */
function Said({ shot, square, g }: { shot: Shot; square: number; g: MatchSetup["game"] }) {
  if (shot.kind === "goal") return <div className="us-said" style={{ "--c": shot.goal.tier.colour } as CSSProperties}><b>{shot.goal.p.name}</b><span>{shot.goal.tier.say}{shot.corner ? ". Top corner, points doubled" : ""}</span></div>;
  if (shot.kind === "saved") return <div className="us-said"><b>{shot.p.name}</b><span>Right, but the keeper knew him. Go rarer.</span></div>;
  const s = g.squares[square], t = condition(s.top), d = condition(s.side);
  if (shot.used) return <div className="us-said"><b>{shot.p.name}</b><span>One goal each. Somebody else.</span></div>;
  if (s.fixed) return <div className="us-said"><b>{shot.p.name}</b><div><span className="no"><Tick ok={false} />He doesn&apos;t fit this square</span></div></div>;
  return <div className="us-said"><b>{shot.p.name}</b><div>{([[d, shot.side], [t, shot.top]] as const).map(([c, ok], i) => <span key={i} className={ok ? "ok" : "no"}><Tick ok={ok} />{ok ? wordsOf(c) : c.no[0].toUpperCase() + c.no.slice(1)}</span>)}</div></div>;
}

/** Everyone who would have gone in, best first. */
function Answers({ m, at, go, close }: { m: MatchSetup; at: number; go: (i: number) => void; close: () => void }) {
  const s = m.game.squares[at], mine = m.game.goals[at], show = s.answers.filter((a) => a.p.i === mine?.p.i || (!hushed(a.p.name) && (s.fixed || (sure(a.p, s.top) && sure(a.p, s.side)))));
  const knew = show.filter((a) => a.rank <= s.knows), box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollTo(0, 0); }, [at]);
  return (
    <div className="us-page us-list" ref={box}>
      <header>
        <button className="us-ic" onClick={close} aria-label="Close"><Cross /></button>
        <h2 className={asked(s).length > 60 ? "s" : ""}>{asks(s).map((x, i) => <span key={i}>{i > 0 && <i>{x.or ? " or " : " + "}</i>}{x.t}</span>)}</h2>
        <nav>{m.game.squares.map((_, i) => <button key={i} className={`${i === at ? "on " : ""}${m.game.goals[i] ? `t${TIERS.indexOf(m.game.goals[i]!.tier)}` : ""}`} onClick={() => go(i)} aria-label={`Square ${i + 1}`} />)}</nav>
      </header>
      <p className="us-you">{mine ? <>You had <b style={{ color: mine.tier.colour }}>{mine.p.name}</b></> : "You did not score here"}</p>
      {TIERS.slice().reverse().map((t) => {
        const l = show.filter((a) => a.tier === t && a.rank > s.knows).sort((a, b) => b.p.fame - a.p.fame);
        return l.length ? <section key={t.id} style={{ "--c": t.colour } as CSSProperties}><h3>{t.name}s<em>{l.length}</em></h3><p>{l.slice(0, 14).map((a) => <span key={a.p.i} className={a.p.i === mine?.p.i ? "me" : ""}>{a.p.name}</span>)}{l.length > 14 && <i>and {l.length - 14} more</i>}</p></section> : null;
      })}
      {knew.length > 0 && <section style={{ "--c": "#ffffff" } as CSSProperties}><h3>The keeper knew<em>{knew.length}</em></h3><p>{knew.map((a) => <span key={a.p.i}>{a.p.name}</span>)}</p></section>}
    </div>
  );
}
