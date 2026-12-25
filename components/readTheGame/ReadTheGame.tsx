"use client";
/**
 * Read the Game: your football IQ, every day. Five rounds of five different kinds: real goals,
 * real penalties and free kicks, real tracked moments, and ball tricks and skills in between.
 * What each day holds: lib/readTheGame/kinds.ts. Flat rounds are drawn by Stage, the rest by the yard (3D).
 *
 * Runs wholly in the browser and imports nothing from next/, so the same file makes
 * the site's page and the stand-alone one (tools/play-page).
 */
import { useCallback, useEffect, useRef, useState, type PointerEvent as Touch, type ReactNode } from "react";
import { asset } from "@/lib/gameAsset";
import "../unsaveable/unsaveable.css";
import "./readTheGame.css";
import { dayNumber } from "@/lib/unsaveable/grids";
import { buzz, NightSound } from "@/lib/unsaveable/sound";
import { Director } from "@/lib/readTheGame/director";
import { makeFact, type Fact, type FactQ } from "@/lib/readTheGame/facts";
import { ROUNDS, SKILLS, type Info } from "@/lib/readTheGame/kinds";
import { cleanName, openDare, packDare, type Dare } from "@/lib/readTheGame/link";
import { loadReel, loadTest, type Question } from "@/lib/readTheGame/load";
import { iq, rank, SQUARES, tone } from "@/lib/readTheGame/marks";
import type { Moment } from "@/lib/readTheGame/moment";
import type { YardQ } from "@/lib/readTheGame/yard/quiz";
import { average, daySkills, finish, played, readSave, skills, streak, sum, writeSave, type Save } from "@/lib/readTheGame/save";
import { flat, ground, type Spot, type Window } from "@/lib/readTheGame/view";
import { Arrow, AskIcon, Cross, ListIcon, MoreIcon, SoundIcon } from "../unsaveable/Labels";
import { Stage } from "./stage";
import type { Cue, Play } from "./yard/play";
import type { Yard } from "./yard/yard";

type Rnd = Director | Fact | Play;
const inYard = (d: Rnd | null): d is Play => !!d && "y" in d && "q" in d && "s" in d;
/** The words on the pitch: where they point, and the feet of what they point at. */
interface Word { text: string; tone?: string; x: number; top: number; low: number }
interface Test { daily: boolean; n: number; rounds: Question[]; pts: number[]; dare: Dare | null; over: boolean }
/** True on the stand-alone page: links back to the site would lead nowhere yet. */
const alone = () => !!(globalThis as { __KIB_ASSETS?: string }).__KIB_ASSETS;
const SITE = "knowitball.co.uk/read-the-game";
/** the part of the front page the goal and the men may use: under the title, over the buttons */
const HOME: [number, number] = [0.33, 0.7];
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function ReadTheGame() {
  const [save, setSaveNow] = useState<Save | null>(null);
  const [today, setToday] = useState(1);
  const [test, setTest] = useState<Test | null>(null);
  const [round, setRound] = useState(0);
  const [page, setPage] = useState<"home" | "how" | "brain">("home");
  const [dare, setDare] = useState<Dare | null>(null);
  const [wants, setWants] = useState<(() => void) | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed" | "old">("loading");
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null), stage = useRef<Stage | null>(null), dir = useRef<Rnd | null>(null), grass = useRef<HTMLCanvasElement>(null), yard = useRef<Yard | null>(null), maker = useRef<typeof import("./yard/make").make | null>(null), three = useRef<Promise<void> | null>(null), tags = useRef<HTMLDivElement>(null), bar = useRef<HTMLElement>(null), bug = useRef<HTMLDivElement>(null), dock = useRef<HTMLElement>(null), held = useRef<number | null>(null);
  const snd = useRef<NightSound>(); if (!snd.current) snd.current = new NightSound();
  const [, redraw] = useState(0), beat = useCallback(() => redraw((n) => n + 1), []);
  const setSave = useCallback((f: (s: Save) => Save) => setSaveNow((s) => { const n = f(s ?? readSave()); writeSave(n); return n; }), []);

  /** The 3D half of the game: fetched while you read the front page. */
  const deep = useCallback(() => (three.current ??= Promise.all([import("./yard/yard"), import("./yard/make")]).then(([a, b]) => { maker.current = b.make; const y = (yard.current = new a.Yard(grass.current!)); return y.ready; })), []);
  // ── the pitch: one canvas for every screen ──
  const begin = useCallback(() => {
    setState("loading");
    let st = stage.current;
    if (!st) { try { st = stage.current = new Stage(canvas.current!); } catch { setState("old"); return; } }
    st.resize();
    Promise.all([st.ready, loadReel()]).then(([, m]) => { if (!dir.current) { dir.current = Director.reel(m, st!.shape, HOME, (v) => Stage.grow(v, st!.resize().w)); } setState("ready"); void deep().catch(() => { three.current = null; }); }).catch(() => { stage.current?.stop(); stage.current = null; setState("failed"); });
  }, [deep]);
  useEffect(() => {
    const s = readSave(); setSaveNow(s); snd.current!.on = s.sound; setToday(dayNumber()); setDare(openDare(new URLSearchParams(location.search).get("vs"))); begin();
    let last = performance.now(), id = 0, ticked = 9; const still = calm();
    const loop = (now: number) => {
      id = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000), st = stage.current, d = dir.current; last = now; if (!st || !d || document.hidden) return;
      let w = 0, h = 0; const L: Word[] = [];
      if (inYard(d)) { ({ w, h } = d.y.resize()); d.tick(dt); for (const t of d.tags()) { const p = d.y.screen(t.p); L.push({ text: t.text, tone: t.tone, x: p.x, top: p.y, low: p.y + 26 }); } }
      else { ({ w, h } = st.resize()); d.tick(dt); const p = d.picture(); if (still) { p.joy = 0; p.time = 0; } st.draw(p); const v = d.window, k = w / v.w; for (const l of d.labels()) { const f = flat(l.x, l.y, l.z ?? 0), g = flat(l.x, l.y); L.push({ text: l.text, tone: l.tone, x: (f.x - v.x) * k + w / 2, top: h / 2 - (f.y - v.y) * k, low: h / 2 - (g.y - v.y) * k }); } }
      // the small words on the pitch, the clock
      const els = tags.current?.children;
      if (els) { const taken: number[][] = []; for (let i = 0; i < els.length; i++) { const e = els[i] as HTMLElement, l = L[i]; if (!l) { if (e.style.opacity !== "0") e.style.opacity = "0"; continue; } if (e.textContent !== l.text) e.textContent = l.text; const c = l.tone ?? ""; if (e.className !== c) e.className = c; const half = e.offsetWidth / 2, X = l.x, { top, low } = l, mid = (top + low) / 2 - 11;
        // above him if there is room, else beside him, else under him; never on top of another word
        const spot = [[X, top - 24], [X + half + 15, mid], [X - half - 15, mid], [X, low + 12], [X, top - 50]].find(([x, y]) => x > half && x < w - half && y > 60 && !taken.some((q) => Math.abs(q[0] - x) < q[2] + half + 3 && Math.abs(q[1] - y) < 25)); if (!spot) { e.style.opacity = "0"; continue; } const x = Math.min(w - half - 4, Math.max(half + 4, spot[0])), y = spot[1]; taken.push([x, y, half]); e.style.transform = `translate(${(x - half).toFixed(1)}px, ${y.toFixed(1)}px)`; e.style.opacity = "1"; } }
      if (bar.current) bar.current.style.transform = `scaleX(${d.phase === "ask" || d.phase === "look" ? d.clock.toFixed(4) : d.phase === "in" ? 1 : 0})`;
      const s2 = d.phase === "ask" ? d.seconds : 9; if (bug.current) bug.current.classList.toggle("hot", s2 <= 3); if (s2 < ticked && s2 <= 3 && s2 > 0) snd.current!.play("tick", 0.5, 1.1); ticked = s2;
    };
    id = requestAnimationFrame(loop);
    const back = () => { if (document.hidden) snd.current!.murmur(0); else { last = performance.now(); setToday(dayNumber()); } }; document.addEventListener("visibilitychange", back);
    return () => { cancelAnimationFrame(id); document.removeEventListener("visibilitychange", back); stage.current?.stop(); stage.current = null; yard.current?.stop(); yard.current = null; three.current = null; dir.current = null; };
  }, [begin]);

  const cue = useCallback((c: Cue, vol = 1) => { const s = snd.current!; if (c === "lamp") s.lamp(); else if (c === "rewind") s.rewind(); else if (c === "post" || c === "thud" || c === "bounce") s.knock(c, vol); else s.play(c, vol); if (c === "net" || c === "save" || c === "post") buzz(30); else if (c === "tick") buzz(8); }, []);
  /** Puts round i of the test on the screen. */
  const show = useCallback((t: Test, i: number) => {
    const st = stage.current; if (!st) return; const { kind, q, id } = t.rounds[i], { w, h } = st.resize(), small = h <= 700, info = ROUNDS[kind], four = kind === "goal" || kind === "next" || kind === "skill" || kind === "name", low = (small ? 142 : 158) + (four ? (small ? 60 : 64) : 0); let d: Rnd;
    const free: [number, number] = [66 / h, 1 - (low + 8) / h], big = (v: Window) => Stage.grow(v, w);
    if (info.real && kind !== "pen" && kind !== "bend") { if (kind === "goal" || kind === "chance") d = makeFact(q as FactQ, st.shape, free, big); else { const m = q as Moment; d = new Director(m, st.shape, free, big); if (m.grid) st.setHeat(id, m.grid.pts, m.grid.n); } }
    else { const y = yard.current!; y.free = [62, h - low - 4]; y.resize(); d = maker.current!(y, q as YardQ); }
    d.onCue = cue; d.onChange = beat; dir.current = d; setRound(i); snd.current!.murmur(0.085); beat();
  }, [beat, cue]);
  const reel = useCallback(() => { const st = stage.current; if (!st) return; void loadReel().then((m) => { dir.current = Director.reel(m, st.shape, HOME, (v) => Stage.grow(v, st.resize().w)); beat(); }).catch(() => {}); }, [beat]);

  const open = (daily: boolean, n: number, vs: Dare | null) => {
    if (busy || !save) return; snd.current!.wake(); setBusy(true);
    Promise.all([loadTest(n, daily), save.days[n] && daily ? null : deep()]).then(([rounds]) => { const done = daily ? save.days[n] : undefined, half = daily && save.half?.n === n ? save.half.pts : [], t: Test = { daily, n, rounds, pts: done ?? [...half], dare: vs, over: !!done }; setTest(t); setPage("home"); if (!done) { snd.current!.play("start", 0.5); requestAnimationFrame(() => show(t, t.pts.length)); } }).catch(() => { three.current = null; setState("failed"); }).finally(() => setBusy(false));
  };
  const next = () => {
    const t = test!, d = dir.current!, v = d.verdict!, pts = [...t.pts, v.pts], over = pts.length === 5;
    snd.current!.play("tick", 0.6);
    setSave((s) => over ? finish(s, t.daily, t.n, pts) : t.daily ? { ...s, half: { n: t.n, pts, mix: 2 } } : s);
    const n = { ...t, pts, over }; setTest(n); if (over) { snd.current!.play("end", 0.5); snd.current!.play(iq(sum(pts)) >= 100 ? "roar" : "cheer", 0.6, 1, 0.5); } else show(n, pts.length);
  };
  const home = () => { setTest(null); setDare(null); setPage("home"); snd.current!.murmur(0); reel(); };
  const sound = () => setSave((s) => { const n = snd.current!; n.on = !s.sound; n.wake(); n.murmur(test && !test.over ? 0.085 : 0); return { ...s, sound: !s.sound }; });

  // ── fingers ──
  const xy = (e: Touch) => { const r = e.currentTarget.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, r }; };
  const spot = (e: Touch, v: Window): Spot => { const { x, y, r } = xy(e), k = v.w / r.width; return ground((x - r.width / 2) * k + v.x, (r.height / 2 - y) * k + v.y); };
  const down = (e: Touch) => { const d = dir.current; if (!test || test.over || !d || held.current !== null) return; held.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* an old phone */ } if (inYard(d)) { const p = xy(e); d.down(p.x, p.y); } else d.down(spot(e, d.window), (24 * d.window.w) / e.currentTarget.getBoundingClientRect().width); };
  const move = (e: Touch) => { const d = dir.current; if (held.current !== e.pointerId || !d) return; if (inYard(d)) { const p = xy(e); d.move(p.x, p.y); } else d.move(spot(e, d.window)); };
  const up = (e: Touch) => { const d = dir.current; if (held.current !== e.pointerId) return; held.current = null; if (d && !inYard(d)) d.up(e.type === "pointerup" ? spot(e, d.window) : null); };

  const ready = state === "ready" && !!save, done = save?.days[today], extra = () => first(() => open(false, save!.practice, null)), daily = () => first(() => open(true, today, null));
  const first = (go: () => void) => { if (save && !played(save) && !save.half && page !== "how") { setWants(() => go); setPage("how"); } else go(); };
  const d = dir.current, playing = !!test && !test.over && test.rounds.length === 5, kind = playing ? test!.rounds[Math.min(4, round)].kind : null, q: Info | null = kind ? ROUNDS[kind] : null;

  let front: ReactNode = null;
  if (playing && d && q) {
    const v = d.told ? d.verdict : undefined, look = d.phase === "look", dark = kind === "dark" && d.phase === "ask", all = sum(test!.pts) + (v?.pts ?? 0), opts = d.options, calls = inYard(d) && "count" in d ? (d as unknown as { n: number; count: number; call: { right: boolean } | null }) : null, deep3 = inYard(d);
    const real = deep3 ? d.q.real : undefined, line2 = real ? `${real.who}, ${real.match}, ${real.when}` : deep3 ? "" : d.line2, left = !deep3 && dark ? (d as Director).left : 0, hint = d.phase === "act" ? "Watch" : look ? "The lights are about to go out" : dark ? (left ? <><b>{left}</b> left to find</> : "Drag one to move it") : opts && opts.length > 3 && deep3 ? "" : d.hint || q.hint;
    const said = calls?.call ? (calls.call.right ? "Right" : "Wrong") : null;
    front = <>
      <div className={`rg-haze${dark ? " dark" : ""}`} />
      <div className="rg-tags" ref={tags}>{[0, 1, 2, 3].map((i) => <span key={i} style={{ opacity: 0 }} />)}</div>
      <header className="us-bar rg-bar">
        <button className="us-ic" onClick={home} aria-label="Leave"><Cross /></button>
        <div className={`rg-bug${d.phase === "act" || d.phase === "done" ? " hush" : ""}`} ref={bug}><span className="a"><b>{round + 1}/5</b></span><span className="b"><b>{q.title}</b></span><span className="c"><b>{all}</b></span><i><em ref={bar} /></i></div>
        <button className="us-ic" onClick={sound} aria-label={save?.sound === false ? "Sound is off" : "Sound is on"}><SoundIcon on={save?.sound !== false} /></button>
      </header>
      <section className="us-dock rg-dock" ref={dock} aria-live="polite">
        {v ? <div className={`rg-v c${tone(v.pts)}`}><Up to={v.pts} /><div><h2>{v.why}</h2>{line2 && <p>{line2}</p>}</div></div>
          : <div className={`rg-q${said ? (calls!.call!.right ? " yes" : " no") : ""}`}><h2>{said ?? (look ? "Remember the reds" : d.ask ?? q.ask)}</h2>{calls ? <p>{calls.n + 1} of {calls.count}{!said && <>. {d.hint}</>}</p> : hint && <p>{hint}</p>}</div>}
        {v ? <button className="us-btn" onClick={next}><span>{round < 4 ? "Next" : "See your football IQ"}</span></button>
          : opts ? <div className={`rg-opts n${opts.length}`}>{opts.map((o, i) => <button key={o + i} className={`us-btn${d.pick === i ? " on" : ""}`} disabled={d.phase !== "ask"} onClick={() => { snd.current!.key(); d.choose(i); }}><span>{o}</span></button>)}</div>
          : <button className="us-btn" disabled={!d.ready} onClick={() => { snd.current!.key(); d.confirm(); }}><span>{(deep3 && d.go) || q.go}</span></button>}
      </section>
    </>;
  } else if (test?.over && save) front = <Result t={test} save={save} today={today} setSave={setSave} home={home} again={() => { setTest(null); open(false, save.practice, null); }} snd={snd.current!} />;
  else if (page === "how") front = <How ready={ready} first={!!wants} go={() => { const g = wants; setWants(null); if (g) g(); else setPage("home"); }} />;
  else if (page === "brain" && save) front = <Brain save={save} today={today} back={() => setPage("home")} />;
  else {
    const run = save ? streak(save, today) : 0, best = save ? Object.values(save.days).reduce((m, p) => Math.max(m, iq(sum(p))), 0) : 0;
    const [say, go] = !ready || busy ? ["Loading", undefined] : dare ? ["Take the dare", () => first(() => open(dare.daily, dare.n, dare))] : done ? ["Play an extra test", extra] : [save!.half?.n === today ? "Carry on" : "Kick off", daily];
    front = <div className="rg-home">
      <div className="rg-veil" />
      <header className="us-bar">{alone() ? (dare ? <span /> : <button className="us-demo" onClick={() => setDare({ daily: true, n: today, pts: [80, 45, 71, 58, 90], from: "Dave" })}>Try a dare</button>) : <a className="us-ic" href="/games" aria-label="All games"><Arrow /></a>}<button className="us-ic" onClick={sound} aria-label={save?.sound === false ? "Sound is off" : "Sound is on"}><SoundIcon on={save?.sound !== false} /></button></header>
      <div className="us-head"><h1 className="us-title" aria-label="Read the Game"><i>READ</i><span>THE GAME</span></h1><p className="us-tag">What&apos;s your football IQ?</p></div>
      <div className="us-low">
        {dare ? <Third small="Beat" big={iq(sum(dare.pts))} name={`${dare.from} dares you`} line="Same five rounds" /> : done ? <Third small="Test" big={today} name={`Football IQ ${iq(sum(done))}`} line={rank(iq(sum(done))).name} /> : <Third small="Test" big={today} name="Five new rounds" line="Different every day. Two minutes" />}
        {state === "old" ? <p className="us-err">This browser can&apos;t draw the pitch. Try another one.</p> : state === "failed" ? <><p className="us-err">The match did not load. Check your signal.</p><button className="us-btn" onClick={begin}><span>Try again</span></button></> : <button className="us-btn" disabled={!go} onClick={go}><span>{say}</span></button>}
        <nav className="us-nav">
          {done && !dare ? <button onClick={daily}><ListIcon />Today&apos;s marks</button> : <button onClick={extra} disabled={!ready}><MoreIcon />Extra test</button>}
          <button onClick={() => setPage("brain")} disabled={!save}><BrainIcon />Your brain</button>
          <button onClick={() => setPage("how")}><AskIcon />How to play</button>
        </nav>
        {(done || run > 1 || best > 0) && <p className="us-foot">{done && <NextIn />}{run > 1 && <span>{run} days in a row</span>}{best > 0 && <span>Best {best}</span>}</p>}
      </div>
    </div>;
  }
  return <div className="us rg" data-star-game><div className="us-in"><canvas className="rg-stage" ref={canvas} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} /><canvas className="rg-stage" style={{ visibility: playing && inYard(d) ? "visible" : "hidden" }} ref={grass} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />{front}</div></div>;
}

function Third({ small, big, name, line }: { small: string; big: number; name: string; line: string }) { return <div className="us-third"><div className="n"><small>{small}</small><b>{big}</b></div><div className="w"><b>{name}</b><small>{line}</small></div></div>; }
const BrainIcon = () => <svg viewBox="0 0 24 24" width="25" height="25" aria-hidden><path d="M11 4.300A3.200 3.200 0 0 0 5.500 6 3.400 3.400 0 0 0 3.300 11a3.500 3.500 0 0 0 1.200 5.600A3.300 3.300 0 0 0 11 18.200zM13 4.300A3.200 3.200 0 0 1 18.500 6a3.400 3.400 0 0 1 2.200 5 3.500 3.500 0 0 1-1.200 5.600 3.300 3.300 0 0 1-6.500 1.600z" fill="currentColor" /><path d="M7.200 9.200c1 0 1.800.7 1.800 1.700M16.800 9.200c-1 0-1.800.7-1.800 1.700M8 14.800c.8-.3 1.300-.9 1.300-1.700M16 14.800c-.8-.3-1.300-.9-1.300-1.700" fill="none" stroke="#0e1628" strokeWidth="1.500" strokeLinecap="round" /></svg>;

/** A number that runs up to its value. */
function Up({ to, ms = 550 }: { to: number; ms?: number }) {
  const [n, setN] = useState(() => (calm() ? to : 0));
  useEffect(() => { if (calm()) { setN(to); return; } let id = 0; const t0 = performance.now(), go = (t: number) => { const f = Math.min(1, (t - t0) / ms); setN(Math.round(to * (1 - Math.pow(1 - f, 3)))); if (f < 1) id = requestAnimationFrame(go); }; id = requestAnimationFrame(go); return () => cancelAnimationFrame(id); }, [to, ms]);
  return <b>{n}</b>;
}
/** Time to the next test: midnight in the UK. */
function NextIn() {
  const [t, setT] = useState("");
  useEffect(() => { const tick = () => { const [h, m, s] = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(new Date()).split(":").map(Number), left = 86400 - (h * 3600 + m * 60 + s); setT(`${Math.floor(left / 3600)}h ${String(Math.floor((left % 3600) / 60)).padStart(2, "0")}m`); }; tick(); const id = setInterval(tick, 20_000); return () => clearInterval(id); }, []);
  return <span>Next test in {t}</span>;
}
const Rows = ({ names, pts, them }: { names: string[]; pts: (number | null)[]; them?: number[] }) => <div className={`rg-rows${them ? " vs" : ""}`}>{names.map((k, i) => <div key={k} className={`c${tone(pts[i] ?? 0)}`}><span>{k}</span><i><em style={{ width: `${pts[i] ?? 0}%` }} /></i><b>{pts[i] ?? "–"}</b>{them && <b className="them">{them[i]}</b>}</div>)}</div>;
const Score = ({ q, small }: { q: number; small: string }) => { const r = rank(q); return <div className="rg-iq"><small>{small}</small><Up to={q} ms={900} /><strong>{r.name}</strong><i><em style={{ width: `${Math.round((r.next ? r.part : 1) * 100)}%` }} /></i><small style={{ fontSize: 18 }}>{r.next ? `Next: ${r.next}` : "As good as it gets"}</small></div>; };

function Result({ t, save, today, setSave, home, again, snd }: { t: Test; save: Save; today: number; setSave: (f: (s: Save) => Save) => void; home: () => void; again: () => void; snd: NightSound }) {
  const total = sum(t.pts), q = iq(total), run = streak(save, today), [told, setTold] = useState(""), [naming, setNaming] = useState(false), [me, setMe] = useState(save.me), them = t.dare ? iq(sum(t.dare.pts)) : 0;
  const base = () => (alone() ? `https://${SITE}` : location.origin + location.pathname), title = `🧠⚽ Read the Game${t.daily ? ` ${t.n}` : ""}`;
  const send = async (text: string, url: string) => {
    snd.play("tick", 0.7);
    try { if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) { await navigator.share({ text, url: url || undefined }); return; } await navigator.clipboard.writeText(url ? `${text}\n${url}` : text); setTold("Copied. Paste it to a mate"); } catch (e) { if ((e as Error).name !== "AbortError") setTold("Could not copy it here"); }
    setTimeout(() => setTold(""), 2600);
  };
  const share = () => send(`${title}\nFootball IQ ${q}\n${t.pts.map((p) => SQUARES[tone(p)]).join("")}`, base());
  const dare = (from: string) => { setNaming(false); setSave((s) => ({ ...s, me: from })); void send(`${title}: my football IQ is ${q}. Bet yours isn't.`, `${base()}?vs=${packDare({ daily: t.daily, n: t.n, pts: t.pts, from })}`); };
  return (
    <div className="rg-over">
      <header><button className="us-ic" onClick={home} aria-label="Home"><Arrow /></button><span>{t.daily ? `Test ${t.n}` : "Extra test"}{t.daily && run > 1 ? ` · ${run} days in a row` : ""}</span><span className="us-ic" /></header>
      <Score q={q} small="Your football IQ" />
      {t.dare && <div className="rg-duel"><div className="rg-bug"><span className="n"><b>You</b></span><span className={`v${q > them ? " win" : ""}`}><b>{q}</b></span><span className={`v${q < them ? " win" : ""}`}><b>{them}</b></span><span className="n"><b>{t.dare.from}</b></span></div></div>}
      <Rows names={(t.daily ? daySkills(save, t.n) : t.rounds.map((r) => ROUNDS[r.kind])).map((r) => r.title)} pts={t.pts} them={t.dare?.pts} />
      <div className="rg-feet">
        {naming ? <form className="us-name" onSubmit={(e) => { e.preventDefault(); dare(cleanName(me).trim() || "Your mate"); }}><input autoFocus value={me} onChange={(e) => setMe(cleanName(e.target.value))} placeholder="Your name" aria-label="Your name on the dare" maxLength={12} /><button className="us-btn"><span>Send</span></button></form>
          : <div className="us-two"><button className="us-btn" onClick={() => (save.me ? dare(save.me) : setNaming(true))}><span>Dare a mate</span></button><button className="us-btn dark" onClick={share}><span>Share</span></button></div>}
        <div className="us-two small"><button className="us-txt" onClick={again}>Extra test</button>{told ? <span>{told}</span> : <NextIn />}</div>
      </div>
    </div>
  );
}
/** What you are good at, over everything you have played. */
function Brain({ save, today, back }: { save: Save; today: number; back: () => void }) {
  const s = skills(save), any = s[0] !== null, all = Object.values(save.days).map((p) => iq(sum(p))), avg = any ? iq(average(save)) : 0;
  return <div className="us-page rg-brain">
    <header><button className="us-ic" onClick={back} aria-label="Back"><Arrow /></button><h2>Your football brain</h2></header>
    {any ? <><Score q={avg} small="Average football IQ" /><Rows names={SKILLS} pts={s} /><div className="rg-three"><span><b>{played(save)}</b>{played(save) === 1 ? "test" : "tests"}</span><span><b>{all.length ? Math.max(...all) : "–"}</b>best daily</span><span><b>{streak(save, today)}</b>{streak(save, today) === 1 ? "day" : "days"} in a row</span></div></> : <p className="us-empty">Play a test and your five skills show here</p>}
  </div>;
}
function How({ go, first, ready }: { go: () => void; first: boolean; ready: boolean }) {
  const L: [string, ReactNode][] = [["goal", <>Real goals: <b>who scores?</b></>], ["pen", <>Real penalties: <b>read him</b></>], ["dark", <>Real matches: <b>what do you see?</b></>], ["trick", <>Trick shots: <b>where does it go?</b></>], ["skill", <>Skills: <b>which way?</b></>]];
  return <div className="us-page us-how rg-how">
    <header><h2>Five rounds, new every day</h2></header>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <ol>{L.map(([k, say]) => <li key={k}><img src={asset(`/read-the-game/img/how-${k}.webp`)} alt="" /><p>{say}</p></li>)}</ol>
    <button className="us-btn" onClick={go} disabled={first && !ready}><span>{!first ? "Got it" : ready ? "Kick off" : "Loading"}</span></button>
    {!first && <small className="us-cred">Goals, penalties, free kicks and chances: Wyscout, Pappalardo et al. 2019, CC BY 4.0. Player positions: Deutsche Fußball Liga (DFL), Bassek et al. 2025, CC BY 4.0, and SkillCorner Open Data, MIT. Changes made. The takers, places and corners are real; the ball&apos;s flight, the keepers and the skills are ours.</small>}
  </div>;
}
