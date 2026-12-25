"use client";
/** The match: the 3D cage, your four stickers, tempo, score. The engine and the drawing live in lib/gaffers. */
import { useCallback, useEffect, useRef, useState } from "react";
import { CARDS, type CardId } from "@/lib/gaffers/cards";
import { EXTRA, HALF_L, NERVE, REGULAR, TEMPO_MAX, type Ev, type Match } from "@/lib/gaffers/sim";
import { Game, type GameSetup } from "@/lib/gaffers/game";
import type { MatchView } from "@/lib/gaffers/view/scene";
import type { Sound } from "@/lib/gaffers/view/audio";
import type { Room } from "@/lib/gaffers/net/room";
import Sticker, { Tempo } from "./Sticker";

export interface Final { result: "win" | "loss" | "draw"; goals: number; against: number; shots: number; saves: number; how: string }
interface Props { view: MatchView; sound: Sound; setup: GameSetup; names: [string, string]; teach: boolean; sets: { sound: boolean; music: boolean }; onSets: (s: { sound: boolean; music: boolean }) => void; onOver: (f: Final) => void; onQuit: () => void; /** A friend on the other end, and the match if it is already under way. */ room?: Room; from?: Match | null }
const SHOUTS = ["Come on!", "What a save!", "Unlucky!", "Well played"] as const;
const REPLY = { goal: ["Easy!", "Top bins.", "Get in!"], conceded: ["Offside!", "Ref!", "Lucky."], chat: ["Focus, mate.", "Ha!", "Cheers.", "We'll see."] };
const some = <V,>(l: readonly V[]) => l[Math.floor(Math.random() * l.length)];
let key = 0;

export default function MatchScreen({ view, sound, setup, names, teach, sets, onSets, onOver, onQuit, room, from }: Props) {
  const me = room?.side ?? 0, op = me === 0 ? 1 : 0, dir = me === 0 ? 1 : -1, [line, setLine] = useState("");
  const root = useRef<HTMLDivElement>(null), tray = useRef<HTMLDivElement>(null), game = useRef<Game | null>(null);
  const [hand, setHand] = useState<CardId[]>([]), [next, setNext] = useState<CardId | null>(null), [score, setScore] = useState<[number, number]>([0, 0]);
  const [sel, setSel] = useState<CardId | null>(null), [wait, setWait] = useState<CardId[]>([]), [no, setNo] = useState<CardId | null>(null), [press, setPress] = useState(1), [hot, setHot] = useState(false);
  const [call, setCall] = useState<{ k: number; t: string; s?: string; c?: string; secs: number } | null>(null), [floats, setFloats] = useState<{ k: number; x: number; y: number; t: string; hurt?: boolean }[]>([]);
  const [paused, setPaused] = useState(false), [shouts, setShouts] = useState(false), [bub, setBub] = useState<{ me?: string; op?: string }>({}), [lesson, setLesson] = useState(teach ? 1 : 0), [H, setH] = useState({ tray: 150, h: 844 });
  const clock = useRef<HTMLSpanElement>(null), fill = useRef<HTMLElement>(null), want = useRef<HTMLElement>(null), num = useRef<HTMLSpanElement>(null), tube = useRef<HTMLDivElement>(null), plates = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)], shades = useRef(new Map<CardId, HTMLElement>()), hands = useRef<HTMLDivElement>(null);
  const drag = useRef<{ card: CardId; id: number; el: HTMLElement; x0: number; y0: number; moved: boolean; was: boolean; over: boolean } | null>(null), selR = useRef<CardId | null>(null), lessonR = useRef(lesson); lessonR.current = lesson; selR.current = sel;
  const over = useRef(onOver); over.current = onOver;

  const say = useCallback((t: string, secs = 1.5, c = "", s?: string) => { const k = ++key; setCall({ k, t, c, s, secs }); setTimeout(() => setCall((v) => (v?.k === k ? null : v)), secs * 1000); }, []);
  const float = useCallback((x: number, y: number, t: string, hurt = false) => { const k = ++key; y = Math.max(132, y); setFloats((l) => [...l.slice(-5), { k, x, y, t, hurt }]); setTimeout(() => setFloats((l) => l.filter((f) => f.k !== k)), 950); }, []);
  const bubble = useCallback((who: "me" | "op", t: string) => { setBub((b) => ({ ...b, [who]: t })); setTimeout(() => setBub((b) => (b[who] === t ? { ...b, [who]: undefined } : b)), 2200); }, []);

  useEffect(() => {
    const g = new Game(setup, view, sound, room, from); game.current = g; if (process.env.NODE_ENV !== "production" || location.search.includes("probe")) (window as unknown as { __gaffers?: Game }).__gaffers = g;
    const nerve = [NERVE, NERVE]; let stuck = 0, netKey = ""; let raf = 0, last = performance.now(), dead = false, handKey = "", lastN = -1, lastSec = -1, ended = 0, goals: [number, number] = [0, 0], beat = 1; const put = (el: HTMLElement | null, t: string) => { if (el) el.style.transform = t; };
    const fit = () => { const W = innerWidth, h = innerHeight, th = tray.current?.offsetHeight ?? 150; setH({ tray: th, h }); view.resize(W, h, 86 / h, (th + 24) / h); }; fit(); addEventListener("resize", fit); const ro = new ResizeObserver(fit); ro.observe(tray.current!);
    sound.music("match"); sound.heat(0); if (!from) { sound.sting("kickoff"); say("Kick-off", 1.9, "", `v ${names[1]}`); }
    g.onEvent = (e: Ev) => {
      const m = g.m, at = (x: number, y: number, h = 2) => view.project(x, y, h);
      if (e.e === "goal") { const mine = e.side === g.me; say("GOAL!", 2.5, mine ? "sun" : "org", e.card ? CARDS[e.card].name : undefined); if (!room && Math.random() < 0.6) setTimeout(() => !dead && bubble("op", some(mine ? REPLY.conceded : REPLY.goal)), 1300); navigator.vibrate?.(mine ? [40, 40, 90] : 60); }
      else if (e.e === "save") { const p = at(e.x, HALF_L * (e.side === 0 ? -1 : 1), e.side === me ? 2.6 : 0); float(p.x, p.y, e.held ? "SAVED!" : "PARRIED!"); const q = plates[e.side === me ? 0 : 1].current, lost = Math.round(nerve[e.side] - e.nerve); nerve[e.side] = e.nerve; if (q && lost > 0) { q.classList.remove("hurt"); void q.offsetWidth; q.classList.add("hurt"); float(p.x + 58, p.y + 30, `-${lost}`, true); } }
      else if (e.e === "nutmeg") { const p = at(e.x, e.y); float(p.x, p.y, "NUTMEG!"); }
      else if (e.e === "block") { const p = at(e.x, e.y); float(p.x, p.y, "BLOCKED!"); }
      else if (e.e === "phase") { if (e.what === "press") { say("Last minute", 2, "sun sml", "Double tempo"); } else if (e.what === "extra") { setHot(true); say("Extra time", 2.2, "sun sml", "Next goal wins"); } else if (e.what === "triple") { say("Triple tempo", 1.7, "sun sml"); } else if (e.what === "end") say("Full time", 2, "sml"); }
    };
    const loop = (now: number) => {
      if (dead) return; raf = requestAnimationFrame(loop); const dt = (now - last) / 1000; last = now; const L = lessonR.current; g.hold = !room && L === 1 && g.m.phase === "kickoff" && g.m.phaseT < 1.0; g.frame(dt); const m = g.m, t = m.teams[g.me];
      if (m.teams[me].goals !== goals[0] || m.teams[op].goals !== goals[1]) { goals = [m.teams[me].goals, m.teams[op].goals]; setScore(goals); } if (m.press !== beat) { beat = m.press; setPress(beat); }
      view.setComing(g.waits());
      if (room) { const q = room.quiet(), L2 = room.lock; stuck = L2 && m.phase !== "over" && !L2.ready(m.tick) ? stuck + dt : 0; const w = m.phase === "over" ? "" : room.state !== "on" ? "No signal. Getting you back" : q > 4 ? `${names[1]} has dropped out. ${Math.max(0, Math.ceil(30 - q))}` : stuck > 0.6 ? `Waiting for ${names[1]}` : ""; if (w !== netKey) { netKey = w; setLine(w); } }
      const hk = t.hand.join() + t.next[0] + g.waits().map((q) => q.card).join("+"); if (hk !== handKey) { handKey = hk; setHand([...t.hand]); setNext(t.next[0] ?? null); setWait(g.waits().map((q) => q.card)); if (selR.current && !t.hand.includes(selR.current)) { setSel(null); if (!drag.current) view.setGhost(null); } }
      put(fill.current, `scaleX(${t.tempo / TEMPO_MAX})`); const c = drag.current?.card ?? selR.current; put(want.current, `scaleX(${c ? Math.min(1, CARDS[c].cost / TEMPO_MAX) : 0})`); const n = Math.floor(t.tempo + 1e-6);
      if (n !== lastN) { if (num.current) num.current.querySelector("b")!.textContent = String(n); tube.current?.classList.toggle("full", n >= TEMPO_MAX); if (n >= TEMPO_MAX && lastN < TEMPO_MAX && lastN >= 0) sound.play("full", { bus: "ui" }); lastN = n; }
      shades.current.forEach((el, k) => put(el, `scaleY(${Math.max(0, 1 - t.tempo / CARDS[k].cost)})`));
      const left = Math.max(0, Math.ceil((m.extra ? EXTRA : REGULAR) - m.t)); if (left !== lastSec) { lastSec = left; if (clock.current) clock.current.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; if (left <= 10 && left > 0 && m.phase === "play") { setHot(true); sound.play(left <= 3 ? "go" : "tick", { bus: "ui", vol: 0.8 }); } }
      for (const i of [0, 1] as const) { const k = i === 0 ? me : op; nerve[k] = Math.max(0, m.teams[k].nerve); const el = plates[i].current; if (!el) continue; const p = view.project(0, (i === 0 ? -HALF_L - 1.4 : HALF_L + 0.6) * dir, i === 0 ? 0 : 3.9), v = view.nerveOf(k), y = Math.max(64, p.y - 12); el.style.transform = `translate(${p.x.toFixed(1)}px,${y.toFixed(1)}px)`; put(el.querySelector(".g"), `scaleX(${v.ghost})`); put(el.querySelector(".n"), `scaleX(${v.now})`); const s = el.querySelector("span")!, w = String(Math.max(0, Math.round(m.teams[k].nerve))); if (s.textContent !== w) s.textContent = w; }
      if (L === 1 && hands.current) { const a = document.querySelector<HTMLElement>("[data-first]")?.getBoundingClientRect(), b = view.project(0, -3.5 * dir); if (a) { const q = ((now / 1000) % 2.1) / 2.1, k = q < 0.2 ? 0 : q > 0.75 ? 1 : (q - 0.2) / 0.55, e = k * k * (3 - 2 * k), x = a.left + a.width / 2, y = a.top + a.height / 2; hands.current.style.transform = `translate(${x + (b.x - x) * e - 16}px,${y + (b.y - y) * e - 4}px) scale(${q < 0.12 ? 1.15 - q : q > 0.88 ? 1 + (q - 0.88) : 1})`; } }
      if (m.phase === "over") { ended += dt; if (ended > 2.4 && !dead) { dead = true; const a = m.teams[me], b = m.teams[op]; sound.music(null); over.current({ result: m.winner === me ? "win" : m.winner === op ? "loss" : "draw", goals: a.goals, against: b.goals, shots: a.shots, saves: a.saves, how: a.goals === b.goals && m.winner < 2 ? "Won on keeper's nerve" : "" }); } }
    };
    raf = requestAnimationFrame(loop); const hide = () => { if (document.hidden && !room) setPaused(true); }; document.addEventListener("visibilitychange", hide);
    return () => { dead = true; cancelAnimationFrame(raf); removeEventListener("resize", fit); ro.disconnect(); document.removeEventListener("visibilitychange", hide); view.setGhost(null); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setup, view, sound]);
  useEffect(() => { if (game.current) game.current.paused = paused && !room; if (paused && !room) sound.duck(0.25, 9999); else sound.duck(1, 0.1); }, [paused, sound, room]);
  useEffect(() => { if (lesson < 2) return; const t = setTimeout(() => setLesson(lesson === 2 ? 3 : 0), 4200); return () => clearTimeout(t); }, [lesson]);

  /* ── putting a card down ── */
  const LIFT = 30; // the player stands just above your fingertip, not under it
  const aim = (e: { clientX: number; clientY: number; pointerType: string }) => view.pick(e.clientX, e.clientY - (e.pointerType === "touch" ? LIFT : 0));
  const refuse = (c: CardId) => { sound.ui("nope"); setNo(c); setTimeout(() => setNo(null), 300); tube.current?.classList.remove("gf-pop"); };
  const drop = (c: CardId, p: { x: number; y: number } | null) => { view.setGhost(null); setSel(null); if (!p) return; const r = game.current!.play(c, p.x, p.y); if (r === "no") return refuse(c); navigator.vibrate?.(12); if (lessonR.current === 1) setLesson(2); };
  const down = (e: React.PointerEvent<HTMLButtonElement>, c: CardId) => { if (paused || drag.current || e.button > 0) return; sound.unlock(); if (wait.includes(c)) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { card: c, id: e.pointerId, el: e.currentTarget, x0: e.clientX, y0: e.clientY, moved: false, was: sel === c, over: false }; setSel(c); setShouts(false); sound.ui("pick"); };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d || d.id !== e.pointerId) return; const dx = e.clientX - d.x0, dy = e.clientY - d.y0; if (!d.moved && Math.hypot(dx, dy) < 9) return; d.moved = true; d.el.classList.add("drag");
    const top = innerHeight - H.tray, out = e.clientY < top - 6, k = Math.max(0, Math.min(1, (e.clientY - top + 60) / 90)); d.over = out; d.el.style.transform = `translate(${dx}px,${dy}px) scale(${0.45 + 0.65 * k})`; d.el.classList.toggle("out", out); const p = out ? aim(e) : null; view.setGhost(p ? { card: d.card, ...p } : null);
  };
  const lift = (e: React.PointerEvent, cancel = false) => { const d = drag.current; if (!d || d.id !== e.pointerId) return; drag.current = null; d.el.classList.remove("drag", "out"); d.el.style.transform = ""; if (cancel) { view.setGhost(null); setSel(null); } else if (!d.moved) { if (d.was) { setSel(null); view.setGhost(null); } } else if (d.over) drop(d.card, aim(e)); else { view.setGhost(null); setSel(null); } };
  const pitchMove = (e: React.PointerEvent) => { if (sel && !drag.current && (e.pointerType === "mouse" || e.buttons)) { const p = aim(e); view.setGhost(p ? { card: sel, ...p } : null); } };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") { if (selR.current) { setSel(null); view.setGhost(null); } else setPaused((p) => !p); return; } const c = game.current?.m.teams[me].hand[+e.key - 1]; if (c) { setSel(c); sound.ui("pick"); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [sound, view, me]);
  useEffect(() => { if (!room) return; room.onSay = (i) => { if (SHOUTS[i]) { bubble("op", SHOUTS[i]); sound.ui("pop", 0.7, 0.8); } }; return () => { room.onSay = () => {}; }; }, [room, bubble, sound]);
  const first = hand.find((c) => CARDS[c].stats.kind === "player" && CARDS[c].cost <= 4);

  return (
    <div className="gf-match" ref={root}>
      <div className="gf-view" data-pitch onPointerDown={(e) => { sound.unlock(); setShouts(false); if (sel) e.currentTarget.setPointerCapture(e.pointerId); pitchMove(e); }} onPointerMove={pitchMove} onPointerUp={(e) => { if (sel && !drag.current) drop(sel, aim(e)); }} />
      <div className={"gf-vig" + (hot && !paused ? " on" : "")} />
      {([1, 0] as const).map((k) => <div key={k} ref={plates[k]} className={"gf-nerve " + (k ? "op" : "me")}><svg viewBox="0 0 30 30" aria-hidden><path d="M7 27 4 15q-1-4 2-4t3 4V7q0-3 2.500-3T14 7V5q0-3 2.500-3T19 5v2q0-3 2.500-2.500T24 7v3q2-2 3 1l-2 10-2 6z" fill={k ? "#ffc52e" : "#34d6a8"} stroke="#191c3d" strokeWidth="2.500" strokeLinejoin="round" /></svg><div className="bar"><i className="g" /><i className="n" /></div><span>{NERVE}</span></div>)}
      <div className="gf-top">
        <button className="gf-ic" aria-label={room ? "Menu" : "Pause"} onClick={() => { sound.ui("tap"); setPaused(true); }}><svg viewBox="0 0 24 24"><path d="M7 4v16M17 4v16" stroke="#191c3d" strokeWidth="5" strokeLinecap="round" /></svg></button>
        <div className={"gf-board" + (hot ? " end" : press > 1 ? " hot" : "")} aria-label="Score"><b className="me"><span key={score[0]} className={score[0] ? "gf-pop" : ""}>{score[0]}</span></b><time><span ref={clock}>3:00</span>{press > 1 && <small>Tempo x{press}</small>}</time><b className="op"><span key={score[1]} className={score[1] ? "gf-pop" : ""}>{score[1]}</span></b></div>
        <button className="gf-ic" aria-label="Shout" onClick={() => { sound.ui("tap"); setShouts((s) => !s); }}><svg viewBox="0 0 24 24"><path d="M3 5h18v12H11l-5 4v-4H3z" fill="#2f7dff" stroke="#191c3d" strokeWidth="2.200" strokeLinejoin="round" /></svg></button>
      </div>
      {shouts && <div className="gf-shouts" style={{ top: "calc(62px + env(safe-area-inset-top))" }}>{SHOUTS.map((t, i) => <button key={t} onClick={() => { setShouts(false); bubble("me", t); sound.ui("pop"); if (room) room.say(i); else if (Math.random() < 0.55) setTimeout(() => { bubble("op", some(REPLY.chat)); sound.ui("pop", 0.7, 0.8); }, 1100); }}>{t}</button>)}</div>}
      {bub.op && <div className="gf-bub" style={{ left: 12, top: "calc(66px + env(safe-area-inset-top))" }}>{bub.op}</div>}
      {bub.me && <div className="gf-bub" style={{ left: 12, bottom: H.tray + 18 }}>{bub.me}</div>}
      {floats.map((f) => <div key={f.k} className={"gf-float" + (f.hurt ? " hurt" : "")} style={{ transform: `translate(${Math.min(innerWidth - 50, Math.max(50, f.x))}px,${f.y}px)` }}><span>{f.t}</span></div>)}
      {call && <div key={call.k} className={"gf-call " + (call.c ?? "")} style={{ "--s": call.secs + "s" } as React.CSSProperties}>{call.t}{call.s && <small>{call.s}</small>}</div>}
      {line && <div className="gf-wait" role="status">{line}</div>}
      <div className="gf-tray" ref={tray}>
        <div className="gf-hand">
          <div className="gf-next"><small>Next</small>{next && <Sticker key={next} card={next} name={false} cost={false} />}</div>
          {hand.map((c, i) => <div className="gf-slot" key={i}><button key={c} data-card={c} data-first={lesson === 1 && c === first ? "" : undefined} aria-label={`${CARDS[c].name}, ${CARDS[c].cost} tempo`} className={`gf-card new ${sel === c ? "sel" : ""} ${wait.includes(c) ? "wait" : ""} ${no === c ? "no" : ""}`} onPointerDown={(e) => down(e, c)} onPointerMove={move} onPointerUp={lift} onPointerCancel={(e) => lift(e, true)}><Sticker card={c} level={undefined} /><span className="shade" ref={(el) => { if (el) shades.current.set(c, el); else shades.current.delete(c); }} /></button></div>)}
        </div>
        <div className={"gf-tempo" + (press > 1 ? " fast" : "")} ref={tube}><span ref={num}><Tempo n={5} /></span><div className="tube"><i className="f" ref={fill} /><i className="want" ref={want} /><em /></div>{press > 1 && <span className="x">x{press}</span>}</div>
      </div>
      {lesson === 1 && <><div className="gf-tip" style={{ top: "24%" }}>Drag a player onto the pitch</div><div className="gf-hand2" ref={hands}><Hand /></div></>}
      {lesson === 2 && <div className="gf-tip" style={{ bottom: H.tray + 44 }}>Players cost tempo. It fills up by itself.</div>}
      {lesson === 3 && <div className="gf-tip" style={{ bottom: H.tray + 44 }}>They play on their own. You pick who, where and when.</div>}
      {paused && <div className="gf-over"><div className="gf-panel"><h2 style={{ fontSize: 30 }}>{room ? `v ${names[1]}` : "Paused"}</h2>{room && <span className="gf-small">The match is still going.</span>}<button className="gf-btn" onClick={() => { sound.ui("tap"); setPaused(false); }}>Play on</button><div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>{(["sound", "music"] as const).map((k) => <button key={k} className={"gf-btn pap"} style={{ padding: 0, fontSize: 16 }} onClick={() => { onSets({ ...sets, [k]: !sets[k] }); sound.ui("tap"); }}>{k === "sound" ? "Sound" : "Music"} {sets[k] ? "on" : "off"}</button>)}</div><button className="gf-btn tom" onClick={() => { sound.ui("back"); onQuit(); }}>Give up</button></div></div>}
    </div>
  );
}
export function Hand() { return <svg viewBox="0 0 64 64" width="62" height="62" aria-hidden><path d="M14 8c4-3 8 0 9 4l5 15 4-3c3-2 6 0 6 2 3-2 6 0 7 3 4-1 6 1 7 5l3 10c2 8-2 16-10 18-8 3-15 0-19-6L10 40c-3-4 2-8 6-6l5 3-9-22c-1-3 0-6 2-7z" fill="#fff" stroke="#191c3d" strokeWidth="4" strokeLinejoin="round" /></svg>; }
