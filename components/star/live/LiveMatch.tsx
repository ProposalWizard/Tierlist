"use client";

/**
 * LIVE MATCH: the screen (v2). The Road (eight clubs), today's challenge, the
 * lessons, and practice. Nothing here reads or writes a career.
 * Match and rules: lib/star/live/sim.ts. One sitting: lib/star/live/session.ts.
 * Picture: lib/star/live/view.ts. What you've won: lib/star/live/progress.ts.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./live.css";
import { CELEB, CHIPS, Session, type Btn, type Hud, type NetIn, type Report, type Setup } from "@/lib/star/live/session";
import { SITS, type SitId } from "@/lib/star/live/situations";
import { ROAD, STYLES, type Rival, type StyleId } from "@/lib/star/live/teams";
import { daily, goalsFor, KITS, lift, kitOf, load, open, owned, perkWaiting, pointsLeft, settle, settleNet, settlePro, shareText, skipPro, store, today, total, hangUp, type Paid, type Save } from "@/lib/star/live/progress";
import { DIVISIONS, division, grown, leagueFoe, levelOf, meets, MOST, NEMESIS, overall, PERKS, shown, STATS } from "@/lib/star/live/career";
import { BENCH, mates, TEAMS, worn, type Fixture } from "@/lib/star/live/season";
import { place, swap, type Answer } from "@/lib/star/live/board";
import Board, { mine } from "./Board";
import Career, { meOf } from "./Career";
import Opening from "./Opening";
import { Backdrop } from "./Talk";
import { LOOK, newTrial, onPitch, taleOf, TRIAL } from "@/lib/star/live/story";
import { setSfxOn, useSfxOn } from "@/lib/star/sfx";
import Online from "./Online";
import { cleanCode, Link, type Game } from "@/lib/star/live/online";
import { buzz, moveFocus, PAD_NAME, pressFocus, watchPad, type PadKind } from "@/lib/star/live/pad";
import type { Skills } from "@/lib/star/live/base";
import type { CamMode } from "@/lib/star/live/camera";
import type { ViewLook } from "@/lib/star/live/view";
import { afterLoss, HEAL_DELAY_MS, newHealState } from "@/lib/star/three3d/autoHeal";
import { parseQuality3d } from "@/lib/star/three3d/quality";
import { detectScheme } from "@/lib/star/play3d/controlScheme";

type Tod = "golden" | "day" | "night"; type Hard = "easy" | "normal" | "hard";
interface Prefs { style: StyleId; hard: Hard; cam: CamMode; minutes: number }
const PREFS: Prefs = { style: "striker", hard: "normal", cam: "close", minutes: 6 }, HELP = { easy: 1, normal: 0.65, hard: 0.25 }, LEVEL = { easy: 0.86, normal: 1, hard: 1.14 };
type Tab = "title" | "home" | "online" | "more" | "player" | "options";
const NAME: Record<Tab, string> = { title: "", home: "", online: "Play online", more: "Other games", player: "Your player", options: "Settings" };
interface Start extends Prefs { mode: Setup["mode"]; club: number; /** An endless-league match, not the Road. */ league?: boolean; /** A career match. */ pro?: Fixture; /** The trial that starts it all. */ trial?: boolean; /** Against somebody, live. */ net?: Game; sit: SitId; tod: Tod; rain: number; kit: string }

/** How different two colours look, near enough. */
const gap = (a: string, b: string) => { const n = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16); return Math.hypot(...[0, 1, 2].map((i) => (n(a, i) - n(b, i)) * [0.8, 1.2, 0.6][i])); };
/** Who you meet: a club on the Road, or the next one in the league. */
const foeOf = (o: { club: number; league?: boolean; pro?: Fixture; net?: Game }, s: Save): Rival => (o.net ? { ...ROAD[0], id: "friend", name: o.net.pal.name, short: o.net.pal.name.slice(0, 3).toUpperCase(), kit: kitOf(o.net.pal.kit) } : o.pro ? o.pro.foe : o.league ? leagueFoe(s.ln, s.cups) : ROAD[o.club]);
function kitsFor(kit: string, them: Rival): Pick<ViewLook, "kits" | "keepers"> {
  const k = kitOf(kit); let foe = them.kit; if (gap(k.shirt, foe.shirt) < 95) foe = gap(k.shirt, "#f3f5f8") > 150 ? { shirt: "#f3f5f8", trim: foe.shirt, shorts: "#f3f5f8", socks: "#f3f5f8" } : { shirt: "#23262d", trim: foe.shirt, shorts: "#23262d", socks: "#23262d" };
  const gk = [{ shirt: "#19a35b", trim: "#0b3d1d" }, { shirt: "#f0b429", trim: "#3a2a05" }, { shirt: "#e05a9c", trim: "#4a1030" }, { shirt: "#8b95a5", trim: "#23262d" }], far = (c: string) => Math.min(gap(c, k.shirt), gap(c, foe.shirt)), best = [...gk].sort((a, b) => far(b.shirt) - far(a.shirt));
  return { kits: [k, foe], keepers: [best[1], best[0]] };
}

export default function LiveMatch() {
  const [p, setP] = useState<Prefs>(PREFS), [save, setSave] = useState<Save | null>(null), [go, setGo] = useState<Start | null>(null), [run, setRun] = useState(0), [tab, setTab] = useState<Tab>("title"), [sure, setSure] = useState(false), sound = useSfxOn(), [padOn, setPadOn] = useState<PadKind | null>(null);
  useEffect(() => { // ?sit=round-keeper, ?play=match|moments|lesson|daily opens one straight away
    const s = load(); setSave(s); let n = PREFS; try { n = { ...PREFS, ...JSON.parse(localStorage.getItem("gb-live-prefs") ?? "{}") }; } catch { /* private */ }
    const q = new URLSearchParams(window.location.search), sit = q.get("sit"), play = q.get("play"), style = q.get("style"), tod = q.get("tod"), cam = q.get("cam"); if (style && style in STYLES) n = { ...n, style: style as StyleId }; if (cam === "high" || cam === "tv" || cam === "close") n = { ...n, cam }; if (q.get("min")) n = { ...n, minutes: Math.max(1, Math.min(15, Number(q.get("min")) || 6)) }; if (!(n.style in STYLES)) n = { ...n, style: "striker" }; setP(n);
    const extra = { club: Math.max(0, Math.min(7, Number(q.get("club")) || 0)), tod: (tod === "day" || tod === "night" ? tod : "golden") as Tod, rain: q.get("rain") ? 0.75 : 0, kit: s.kit, sit: "three-two" as SitId };
    if (sit && SITS.some((c) => c.id === sit)) setGo({ ...n, ...extra, mode: "practice", sit: sit as SitId }); else if (play === "match" || play === "moments" || play === "lesson" || play === "daily") setGo({ ...n, ...extra, mode: play });
  }, []);
  // a room, kept open from one match to the next
  const [link, setLink] = useState<Link | null>(null), [, look] = useState(0), [join, setJoin] = useState(""), room = useRef<Link | null>(null), pNow = useRef(p); pNow.current = p;
  useEffect(() => { const c = cleanCode(new URLSearchParams(window.location.search).get("join") ?? ""); if (c.length === 5) { setJoin(c); setTab("online"); } const bye = () => room.current?.leave(); window.addEventListener("pagehide", bye); return () => { window.removeEventListener("pagehide", bye); bye(); room.current = null; }; }, []);
  const shut = () => { room.current?.leave(); room.current = null; setLink(null); };
  const enter = (code: string, host: boolean, name: string) => { room.current?.leave(); const s = load(), k = s.pro?.club ?? s.kit, l = new Link(code, host, { name: name || s.nick || s.pro?.name || "Player", style: pNow.current.style, kit: k }); room.current = l; l.onChange = () => { if (room.current === l) look((n) => n + 1); }; l.onGo = (g) => { if (room.current !== l) return; setRun((r) => r + 1); setGo({ ...pNow.current, mode: "match", club: 0, sit: "three-two", tod: (["golden", "day", "night"] as const)[g.seed % 3], rain: 0, minutes: 4, kit: k, net: g }); }; setLink(l); };
  const pref = (n: Partial<Prefs>) => setP((o) => { const v = { ...o, ...n }; try { localStorage.setItem("gb-live-prefs", JSON.stringify(v)); } catch { /* private */ } return v; });
  const put = (f: (s: Save) => Save) => setSave((o) => { const n = f(o ?? load()); store(n); return n; });
  const start = (mode: Setup["mode"], x: Partial<Start> = {}) => { setRun((r) => r + 1); setGo({ ...p, mode, club: 0, sit: "three-two", tod: "golden", rain: 0, kit: save?.kit ?? "royal", ...x }); }, club = (i: number) => start("match", { club: i, tod: ROAD[i].tod, rain: ROAD[i].rain }), league = () => { const s = save ?? load(), f = leagueFoe(s.ln, s.cups); start("match", { league: true, tod: f.tod, rain: f.rain, minutes: 4 }); }, career = (f: Fixture) => { const c = (save ?? load()).pro; if (c) start("match", { pro: f, tod: f.foe.tod, rain: f.foe.rain, minutes: 4, kit: f.kind === "nations" ? `nation-${c.nation}` : c.club }); };
  // a controller works the menus too
  const menu = useRef<HTMLDivElement>(null), playing = !!go; useEffect(() => { if (playing) return; return watchPad({ stick() {}, turn() {}, button() {}, ok: () => { pressFocus(menu.current); return true; }, menu: (n) => { if (n) moveFocus(menu.current, n); return true; }, pause() {}, camera() {}, chosen: (k) => setPadOn(k), defending: () => false }); }, [playing]);
  // and so do the arrow keys
  useEffect(() => { if (playing) return; const f = (e: KeyboardEvent) => { const el = e.target as HTMLElement | null; if (el?.tagName === "INPUT") return; const n = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0; if (n) { e.preventDefault(); moveFocus(menu.current, n); } }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [playing]);
  useEffect(() => { const h = document.documentElement, was = h.style.overflow; h.style.overflow = "hidden"; return () => { h.style.overflow = was; }; }, []);
  if (!save) return <div className="lm" />;
  if (go) return <Play key={run} o={go} save={save} put={put} link={link} onTrial={(won) => { put((s) => (s.trial ? { ...s, trial: { ...s.trial, won, at: 4 } } : s)); setGo(null); }} onLeave={() => { if (go.trial && go.mode === "lesson") put((s) => (s.learnt && s.trial ? { ...s, trial: { ...s.trial, at: 3 } } : s)); if (go.net) { shut(); setTab("online"); } setGo(null); }} onAgain={() => (go.league ? league() : setRun((r) => r + 1))} onClub={club} onLeague={league} onGrow={() => { setGo(null); setTab("player"); }} />;
  const got = total(save), next = ROAD.findIndex((c) => !save.stars[c.id]), at = next < 0 ? 7 : next, day = today(), d = daily(day), tries = save.day.d === day ? save.day.tries : 0, dn = SITS.find((s) => s.id === d.sit)!, lv = levelOf(save.xp), left = pointsLeft(save), wait = perkWaiting(save), div = division(save.cups), foe = leagueFoe(save.ln, save.cups), up = DIVISIONS[div + 1];
  const Pick = ({ on, label, sub, act }: { on: boolean; label: string; sub?: string; act: () => void }) => <button type="button" className="lms-o" aria-pressed={on} onClick={act}><b>{label}</b>{sub && <span>{sub}</span>}</button>;
  const me = meOf(save), pro = save.pro, busy = !!save.trial, title = () => { setSure(false); setTab("title"); }, fresh = () => { put((s) => ({ ...(s.pro && s.pro.phase !== "done" ? hangUp(s) : s), pro: null, trial: newTrial(Math.floor(Math.random() * 1e9)) })); setSure(false); setTab("home"); };
  const trial = (mode: "moments" | "lesson") => start(mode, { trial: true, tod: "day", rain: mode === "lesson" ? 0 : 0.75 });
  const shell = (body: React.ReactNode) => createPortal(<div className="lm lmg" ref={menu}>{body}</div>, document.body);
  if (tab === "title" || tab === "home" && !pro && !save.trial) return shell(<>
    <Backdrop me={me} place="night" />
    <div className="lmg-start"><h1>Pro Career</h1><p>{pro && pro.phase !== "done" ? `${pro.name}, ${pro.age}. ${TEAMS[pro.club].name}.` : busy ? "Trial day. They're waiting for you." : "One player. One life in football."}</p>
      <nav>{(busy || pro) && <button type="button" className="lms-go" onClick={() => setTab("home")}>{pro?.phase === "done" ? "Your last career" : "Continue"}</button>}
        {pro && pro.phase !== "done" && sure ? <button type="button" onClick={fresh}>Yes, retire {pro.name} and start again</button> : <button type="button" className={busy || pro ? "" : "lms-go"} onClick={() => (pro && pro.phase !== "done" ? setSure(true) : fresh())}>New career</button>}
        <button type="button" onClick={() => setTab("online")}>Play online</button><button type="button" onClick={() => setTab("more")}>Other games</button><button type="button" onClick={() => setTab("options")}>Settings</button><a href="/">Leave</a></nav></div>
  </>);
  if (tab === "home") return shell(save.trial ? <Opening t={save.trial} save={save} put={put} onStyle={(s) => pref({ style: s })} onLesson={() => trial("lesson")} onTrial={() => trial("moments")} onLeave={title} /> : <Career save={save} put={put} style={p.style} onPlay={career} onPlayer={() => setTab("player")} onLeave={title} onNew={fresh} />);
  return shell(
    <div className="lmg-page"><header className="lmg-head"><div><b>{NAME[tab]}</b></div><button type="button" onClick={() => (tab === "player" && pro ? setTab("home") : title())}>Back</button></header><div className="lms">
      {tab === "online" && <Online save={save} put={put} link={link} first={join} onOpen={enter} onLeave={shut} />}
      {tab === "more" && <>
        <div className="lms-hero" style={{ borderColor: ROAD[at].kit.shirt }}>
          <div><small>Next on the Road</small><h2>{ROAD[at].name}</h2><p>{ROAD[at].line}</p><ul>{["Win", ...goalsFor(at).map((g) => g.text)].map((t) => <li key={t}>{t}</li>)}</ul></div><button type="button" className="lms-go" onClick={() => club(at)}>Play</button>
        </div>
        {<section><h3>Quick league</h3><div className="lms-day lms-lg" style={{ borderColor: foe.kit.shirt }}><div><small>{DIVISIONS[div].name}, {save.cups} trophies</small><b>Next: {foe.name}</b><span>{foe.line}</span>{up && <u><i style={{ width: `${(save.cups - DIVISIONS[div].at) / (up.at - DIVISIONS[div].at) * 100}%` }} /></u>}<span>{up ? `${up.at - save.cups} trophies to ${up.name}.` : "The top division. How high can you go?"}{meets(save.ln) && save.him[0] + save.him[1] > 0 ? ` You ${save.him[0]}, ${NEMESIS} ${save.him[1]}.` : ""}</span></div><button type="button" className="lms-go sm" onClick={league}>Play, 4 minutes</button></div></section>}
        <Board save={save} />
        <section><h3>The Road: {got} of 24 stars</h3><ol className="lms-road">{ROAD.map((c, i) => { const n = save.stars[c.id] ?? 0, ok = open(save, i); return <li key={c.id}><button type="button" disabled={!ok} className={i === at ? "now" : ""} onClick={() => club(i)}><i style={{ background: c.kit.shirt, borderColor: c.kit.trim }} /><b>{c.name}</b><span>{ok ? c.line : `Beat ${ROAD[i - 1].name} first`}</span>{ok && <em aria-label={`${n} of 3 stars`}>{"★".repeat(n)}<u>{"★".repeat(3 - n)}</u></em>}</button></li>; })}</ol></section>
        <section><h3>Today&apos;s challenge</h3><div className="lms-day"><div><b>{dn.name}</b><span>{dn.line} The same for everyone, and it changes every day.{save.streak > 1 ? ` ${save.streak} played so far.` : ""}</span>{tries > 0 && <span>Your best today: {save.day.best} points</span>}</div><button type="button" className="lms-go sm" onClick={() => start("daily")}>{tries ? "Play again" : "Three tries"}</button></div></section>
        <section><h3>All at once</h3><div className="lms-modes"><Pick on={false} label="Moments" sub="Eight big moments, one after another." act={() => start("moments")} /><Pick on={false} label="Lessons" sub="Run, pass, use your feet, beat a man, shoot, win it back." act={() => start("lesson")} /></div></section>
        <section><h3>One situation, as often as you like</h3><div className="lms-sits">{SITS.map((s) => <Pick key={s.id} on={false} label={s.name} sub={s.line} act={() => start("practice", { sit: s.id })} />)}</div></section>
      </>}
      {tab === "player" && <>
        <div className="lms-me big"><strong>{overall(p.style, save.spent)}</strong><span><b>Level {lv.level}</b><u><i style={{ width: `${lv.into / lv.of * 100}%` }} /></u><small>{lv.of - lv.into} experience to level {lv.level + 1}. Every match earns some, win or lose.</small></span></div>
        <section><h3>{left > 0 ? `${left} ${left === 1 ? "point" : "points"} to spend` : "What he's good at"}</h3><div className="lms-st">{STATS.map((s) => { const n = save.spent[s.id] ?? 0; return <div key={s.id}><b>{s.name}</b><strong>{shown(p.style, save.spent, s.id)}</strong><span>{s.line}</span><u><i style={{ width: `${n / MOST * 100}%` }} /></u><button type="button" disabled={left < 1 || n >= MOST} aria-label={`Add a point to ${s.name}`} onClick={() => put((v) => (pointsLeft(v) > 0 && (v.spent[s.id] ?? 0) < MOST ? { ...v, spent: { ...v.spent, [s.id]: (v.spent[s.id] ?? 0) + 1 } } : v))}>{n >= MOST ? "Full" : "+1"}</button></div>; })}</div>{lv.level > 1 && <button type="button" className="lms-reset" onClick={() => put((v) => ({ ...v, spent: {}, perks: [] }))}>Take every point and move back, and choose again (free)</button>}</section>
        <section><h3>Signature moves</h3><div className="lms-pk">{PERKS.map((t) => { const ok = lv.level >= t.at, got1 = t.pick.find((q) => save.perks.includes(q.id)); return <div key={t.at}><small>{ok ? got1 ? `Level ${t.at}` : "Choose one" : `Opens at level ${t.at}`}</small><div className="lms-modes">{t.pick.map((q) => <button key={q.id} type="button" className="lms-o" disabled={!ok || !!got1 && got1.id !== q.id} aria-pressed={got1?.id === q.id} onClick={() => put((v) => (t.pick.some((z) => v.perks.includes(z.id)) ? v : { ...v, perks: [...v.perks, q.id] }))}><b>{q.name}</b><span>{q.line}</span></button>)}</div></div>; })}</div></section>
        <section><h3>How you play</h3><div className="lms-modes">{(Object.keys(STYLES) as StyleId[]).map((s) => <Pick key={s} on={s === p.style} label={STYLES[s].label} sub={STYLES[s].line} act={() => pref({ style: s })} />)}</div></section>
        <section><h3>Your kit</h3><div className="lms-kits">{[...save.been.map(kitOf), ...KITS].map((k) => <button key={k.id} type="button" disabled={!owned(save, k)} aria-pressed={save.kit === k.id} onClick={() => put((s) => ({ ...s, kit: k.id }))}><i style={{ background: `linear-gradient(${k.shirt} 0 62%, ${k.shorts} 62%)`, borderColor: k.trim }} /><b>{k.name}</b><span>{!owned(save, k) ? k.div !== undefined ? DIVISIONS[k.div].name : `${k.stars} stars` : save.kit === k.id ? "Wearing it" : "Wear it"}</span></button>)}</div></section>
      </>}
      {tab === "options" && <>
        <section><h3>How hard</h3><div className="lms-modes"><Pick on={p.hard === "easy"} label="Easy" sub="More time on the ball, more help." act={() => pref({ hard: "easy" })} /><Pick on={p.hard === "normal"} label="Normal" sub="A fair fight." act={() => pref({ hard: "normal" })} /><Pick on={p.hard === "hard"} label="Hard" sub="Quick tackles, little help." act={() => pref({ hard: "hard" })} /></div></section>
        <section><h3>Match length</h3><div className="lms-line">{[4, 6, 10].map((m) => <Pick key={m} on={p.minutes === m} label={`About ${m} minutes`} act={() => pref({ minutes: m })} />)}</div></section>
        <section><h3>Sound in scenes and films</h3><div className="lms-line"><Pick on={sound} label="On" act={() => setSfxOn(true)} /><Pick on={!sound} label="Off" act={() => setSfxOn(false)} /></div></section>
        <section><h3>How to play</h3><div className="lms-how"><div><b>Mouse and keyboard</b><span>W A S D to run. Left click passes to whoever you point at. Hold right click to shoot where you point.</span></div><div><b>PS5 or Xbox controller</b><span>{padOn ? "Connected. Up and down to choose, then press " + (padOn === "ps" ? "✕" : "A") + "." : "Plug it in or pair it, then press any button on it."}</span></div><div><b>Phone</b><span>Left thumb runs, right thumb plays. Tap a team-mate to pass to him.</span></div></div></section>
        <section><h3>Camera</h3><div className="lms-line">{([["close", "Behind you"], ["high", "High"], ["tv", "Side on, like TV"]] as const).map(([k, l]) => <Pick key={k} on={p.cam === k} label={l} act={() => pref({ cam: k })} />)}</div></section>
      </>}
    </div></div>);
}

const plus = (k: Skills, a?: Partial<Skills>): Skills => { const o = { ...k }; for (const q in a) o[q as keyof Skills] = Math.min(99, o[q as keyof Skills] + (a[q as keyof Skills] ?? 0)); return o; }, all = (k: Partial<Skills>, n: number): Partial<Skills> => Object.fromEntries(Object.entries(k).map(([q, v]) => [q, (v ?? 0) + n])) as Partial<Skills>;
const ORDER: Btn[] = ["through", "skill", "pass", "shoot"], OF: Record<string, Btn> = { e: "pass", q: "through", " ": "shoot", f: "skill" };
type Dev = "touch" | "keys" | "mouse" | PadKind;
/** What each job is called on whatever you are playing with. */
function names(d: Dev): Record<string, string> {
  if (d === "touch") return { move: "Left thumb", sprint: "Push further", look: "Drag slowly on the right", feet: "Quick swipe on the right", pass: "Pass", through: "Through", shoot: "Shoot", skill: "Skill", press: "Press", tackle: "Tackle", slide: "Slide", left: "Slide left", right: "Slide right" };
  if (d === "mouse") return { move: "W A S D", sprint: "Shift", look: "Hold the wheel and drag", feet: "Hold F and flick the mouse", point: "Pointer", pass: "Left click", through: "Q", shoot: "Right click", skill: "F", press: "Left click", tackle: "Right click", slide: "Space", left: "Pointer", right: "Pointer" };
  if (d === "keys") return { move: "W A S D", sprint: "Shift", look: "Arrow keys, off the ball", feet: "Arrow keys", pass: "E", through: "Q", shoot: "Space", skill: "F", press: "E", tackle: "F", slide: "Space", left: "A", right: "D" };
  const p = PAD_NAME[d]; return { move: "Left stick", sprint: p.rt, look: "Right stick", feet: `Hold ${p.lt}, flick a stick`, pass: p.a, through: p.y, shoot: p.b, skill: p.x, press: p.a, tackle: p.b, slide: p.x, left: "Left stick left", right: "Left stick right" };
}
const say = (t: string, n: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => n[k] ?? k);

const ARROW: Record<string, [number, number]> = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] };
/** Finds quick flicks in the way a finger or the mouse moves: far enough, fast enough. Coming straight back is a second one. */
interface Flicker { p: { x: number; y: number; t: number }[]; way: number | null }
const newFlicker = (): Flicker => ({ p: [], way: null });
function flicked(f: Flicker, x: number, y: number, t: number, far: number): { x: number; y: number; v: number } | null {
  f.p.push({ x, y, t }); while (f.p.length > 1 && t - f.p[0].t > 110) f.p.shift(); if (f.p.length < 2) { if (f.way !== null) f.way = null; return null; } // it stopped: ready for another
  const a = f.p[0], dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy), w = Math.atan2(dy, dx), turned = f.way === null ? 9 : Math.abs(Math.atan2(Math.sin(w - f.way), Math.cos(w - f.way))); if (d < far || turned < 1.9) return null;
  f.way = w; f.p = [{ x, y, t }]; const speed = d / Math.max(8, t - a.t); return { x: dx / d, y: dy / d, v: Math.max(1.8, Math.min(4.6, 1.5 + speed * 1.7)) };
}

function Play({ link, o, save, put, onLeave, onAgain, onClub, onLeague, onGrow, onTrial }: { onTrial: (won: number) => void; link: Link | null; onLeague: () => void; onGrow: () => void; o: Start; save: Save; put: (f: (s: Save) => Save) => void; onLeave: () => void; onAgain: () => void; onClub: (i: number) => void }) {
  const box = useRef<HTMLDivElement>(null), map = useRef<HTMLCanvasElement>(null), ses = useRef<Session | null>(null), stickP = useRef<{ id: number; x: number; y: number } | null>(null), looks = useRef(new Map<number, { x: number; y: number; far: number; aim: boolean; at: number; f: Flicker; swiped: boolean }>()), keys = useRef(new Set<string>()), fHeld = useRef<{ at: number; used: boolean } | null>(null), flk = useRef<Flicker>(newFlicker()), shootP = useRef<{ id: number; x: number; y: number; on: boolean } | null>(null);
  const [hud, setHud] = useState<Hud | null>(null), [ld, setLoad] = useState<{ s: string; k: number } | null>({ s: "Opening the stadium", k: 0.05 }), [err, setErr] = useState(false), [rep, setRep] = useState<Report | null>(null), [paused, setPaused] = useState(false), [mute, setMute] = useState(false), [build, setBuild] = useState(0), [walkOff, setWalkOff] = useState(false);
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null), [dev, setDev] = useState<Dev>("touch"), [wide, setWide] = useState(false), [day] = useState(today); const touch = dev === "touch", lastTouch = useRef(-1e9), lastMouse = useRef(-1e9), click = useRef(new Map<number, Btn | "look">()), devNow = useRef<Dev>("touch"), nm = names(dev), root = useRef<HTMLDivElement>(null), wasd = useRef(false); const heal = useRef(newHealState()), [club] = useState(() => foeOf(o, save)), kits = useRef(kitsFor(o.kit, club)), [paid, setPaid] = useState<Paid | null>(null), [ranks, setRanks] = useState<Answer | null>(null), sent = useRef(false);

  useEffect(() => {
    let dead = false; setDev(detectScheme() === "touch" ? "touch" : "mouse"); setWide(!!document.fullscreenEnabled); const q = new URLSearchParams(window.location.search), full = o.mode === "match";
    const lift1 = o.pro && save.pro ? onPitch(save.pro, o.pro) : null; const g = o.net, net = g && link ? { host: g.host, a: g.a, b: g.b, post: (m: Parameters<Link["send"]>[0]) => link.send(m), hear: () => {}, left: () => link.state === "left", direct: () => link.direct } as NetIn : undefined; if (net && link && !ses.current) link.onData = (m) => net.hear(m);
    if (!ses.current) ses.current = new Session({ net, mode: o.mode, style: o.style, name: "You", level: (full ? club.level : 1) * LEVEL[o.mode === "daily" ? "normal" : o.hard], help: HELP[o.mode === "daily" ? "normal" : o.hard] + (full ? (o.pro ? lift1?.help ?? 0 : lift(save, o.league ? "league" : club.id, o.hard === "hard")) : 0), list: o.trial && o.mode === "moments" ? [...TRIAL] : undefined, sk: full ? plus(worn(grown(o.style, save.spent, save.perks), o.pro ? save.pro?.age ?? 0 : 0), lift1?.me) : undefined, perks: full ? save.perks : undefined, nemesis: o.pro?.vance || o.league && meets(save.ln) ? NEMESIS : undefined, mates: o.pro && save.pro ? all(mates(save.pro, o.pro), lift1?.mates ?? 0) : undefined, knock: o.pro?.knock, bench: o.pro?.bench ?? undefined, rival: full ? club : undefined, goals: o.pro ? save.matches : o.league ? save.ln : o.club, day, rain: o.rain, seed: g?.seed || Number(q.get("seed")) || Math.floor(Math.random() * 1e6), cam: o.cam, sit: o.sit, minutes: o.minutes });
    const s = ses.current; s.onHud = (h) => { if (!dead) { setHud(h); radar(map.current, s, kits.current.kits[1].shirt); } }; s.onEnd = (r) => { if (dead) return; if (o.trial) { keepIt(r); s.stop(); if (r.mode === "lesson") onLeave(); else onTrial(r.won); return; } setRep(r); keepIt(r); }; s.onBuzz = (h, ms) => { const d = devNow.current; if (d === "ps" || d === "xbox") buzz("pad", h, ms); else if (d === "touch") buzz("phone", h, ms); };
    const look: ViewLook = { ...kits.current, tod: o.tod, rain: o.rain, quality: parseQuality3d(q.get("q")) ?? undefined };
    const face = save.trial?.look ?? (save.pro ? taleOf(save.pro).look : LOOK); void Promise.all([import("@/lib/star/live/view"), import("@/lib/star/style3d/toon/bodies")]).then(([{ createLiveView }, { setToonYou }]) => { if (save.pro || save.trial) setToonYou({ body: "c1", head: face.head, skin: face.skin, hair: face.hair, hairLook: undefined }); return createLiveView(box.current!, s.S, look, { isDead: () => dead, onStep: (t, k) => { if (!dead) setLoad({ s: t, k }); }, onLost: () => { if (dead) return; if (afterLoss(heal.current, Date.now()) === "give-up") { setErr(true); return; } setLoad({ s: "Back in a moment", k: 0.3 }); setTimeout(() => { if (!dead) setBuild((b) => b + 1); }, HEAL_DELAY_MS); } }); }).then((v) => {
      if (dead) { v.dispose(); return; } s.view = v; v.loop((dt) => s.frame(dt)); setLoad(null);
      // test handle: step the match by hand, as fast as the machine can
      if (process.env.NODE_ENV === "development") (window as unknown as { __live?: unknown }).__live = { s, v, link, go: (sec: number, f?: (s: Session, t: number) => unknown) => { v.loop(null); const n = Math.round(sec * 60), t0 = performance.now(); let worst = 0, i = 0; for (; i < n; i++) { if (f?.(s, i / 60) === false) break; const a = performance.now(); s.frame(1 / 60); worst = Math.max(worst, performance.now() - a); } return { frames: i, ms: Math.round((performance.now() - t0) / Math.max(1, i) * 100) / 100, worst: Math.round(worst) }; }, run: () => v.loop((dt) => s.frame(dt)) };
    }).catch((e) => { if (!dead) { console.error("live match failed to open", e); setErr(true); } });
    return () => { dead = true; s.view?.loop(null); s.view?.dispose(); s.view = null; };
  }, [build]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Stars, streaks and bests. Only this mode's own record. */
  const keepIt = (r: Report) => { if (o.net) { put((s) => settleNet(s, r.win)); link?.over(r.win); } else if (r.mode === "match") { const d = o.pro ? settlePro(save, r, o.pro) : settle(save, r, club, !!o.league); setPaid(d.paid); put(() => d.save); } else put((s) => {
    if (r.mode === "lesson") return { ...s, learnt: true }; if (o.trial) return s; if (r.mode === "moments") return { ...s, best: Math.max(s.best, r.won) };
    if (r.mode === "daily") { const same = s.day.d === day;  return { ...s, day: { d: day, tries: (same ? s.day.tries : 0) + 1, best: Math.max(same ? s.day.best : 0, ...r.pts) }, streak: s.last === day ? s.streak : s.streak + 1, last: day }; }
    return s;
  }); };
  // the save has your new bests in it by now: send them, and see where that puts you
  useEffect(() => { if (!rep || sent.current || rep.mode !== "daily" && !(rep.mode === "match" && o.league)) return; sent.current = true; let gone = false; void swap(mine(save)).then((a) => { if (!gone) setRanks(a); }); return () => { gone = true; }; }, [rep, save, o.league]);
  useEffect(() => { const h = document.documentElement, was = h.style.overflow; h.style.overflow = "hidden"; return () => { h.style.overflow = was; ses.current?.snd.stop(); }; }, []);
  const pause = useCallback((p: boolean) => { const s = ses.current; if (s) { s.paused = p; if (p) { s.stick = { x: 0, y: 0 }; s.charge = null; for (const b of ORDER) if (b !== "shoot") s.press(b, false); } } setPaused(p); }, []);
  useEffect(() => { const f = () => { if (document.hidden) pause(true); }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, [pause]);

  useEffect(() => { devNow.current = dev; const s = ses.current; if (s && dev !== "mouse") s.mouse.on = false; }, [dev]);
  // the controller went flat or came unplugged: stop the match, don't lose it
  useEffect(() => { const f = () => { if (devNow.current === "ps" || devNow.current === "xbox") pause(true); }; window.addEventListener("gamepaddisconnected", f); return () => window.removeEventListener("gamepaddisconnected", f); }, [pause]);

  // ── keyboard ──
  useEffect(() => {
    const s = () => ses.current, k = keys.current; const move = () => { if (["w", "a", "s", "d"].some((c) => k.has(c))) wasd.current = true; const ax = (k.has("arrowright") ? 1 : 0) - (k.has("arrowleft") ? 1 : 0), ay = (k.has("arrowdown") ? 1 : 0) - (k.has("arrowup") ? 1 : 0), w = wasd.current, x = (k.has("d") ? 1 : 0) - (k.has("a") ? 1 : 0) + (w ? 0 : ax), y = (k.has("s") ? 1 : 0) - (k.has("w") ? 1 : 0) + (w ? 0 : ay), l = Math.hypot(x, y) || 1, q = s(); if (q) { q.stick = { x: x / l * (x || y ? 0.9 : 0), y: y / l * (x || y ? 0.9 : 0) }; q.sprint = k.has("shift"); q.turn = w && !(q.dribbling || q.S.owner === q.S.you) ? { x: ax, y: ay } : { x: 0, y: 0 }; } };
    const dn = (e: KeyboardEvent) => {
      const c = e.key.toLowerCase(), q = s(); if (!q || e.metaKey || e.altKey) return; q.snd.start(); if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(c)) e.preventDefault(); if (e.repeat) return; if ((c === "e" || c === " ") && performance.now() - lastMouse.current > 5000 && q.side !== "defend") setDev("keys"); else setDev((d) => (d === "keys" ? d : "mouse")); k.add(c); move(); if (c === "escape") { pause(!q.paused); return; } if (q.paused) return;
      if (q.reading) { if (c === "enter" || c === " ") q.ready(); return; }
      const ar = ARROW[c]; if (ar && wasd.current && q.dribbling) { const two = ["arrowup", "arrowdown", "arrowleft", "arrowright"].filter((n) => k.has(n)).map((n) => ARROW[n]); q.swipe(two.reduce((a, b) => a + b[0], 0) || ar[0], two.reduce((a, b) => a + b[1], 0) || ar[1], 3.4); return; }
      // the mouse is free: hold it and flick. A plain tap is still the skill move, and with a man coming in it goes at once
      if (OF[c] === "skill" && devNow.current === "mouse" && q.dribbling && !q.S.lunge) { fHeld.current = { at: performance.now(), used: false }; flk.current = newFlicker(); return; }
      if (OF[c]) q.press(OF[c], true); else if (c === "c") q.cycleCam(); else if (c === "r") q.whatIf(); else if (c === "enter") { if (q.S.adv) q.foul(true); else q.next(); } else if (/^[1-7]$/.test(c)) q.chip = CHIPS[Number(c) - 1].id;
    };
    const up = (e: KeyboardEvent) => { const c = e.key.toLowerCase(); k.delete(c); move(); if (OF[c] === "skill" && fHeld.current) { const f = fHeld.current; fHeld.current = null; if (!f.used && performance.now() - f.at < 350) { s()?.press("skill", true); s()?.press("skill", false); } return; } if (OF[c]) s()?.press(OF[c], false); };
    const blur = () => { fHeld.current = null; k.clear(); move(); for (const b of ORDER) s()?.press(b, false); }; window.addEventListener("keydown", dn); window.addEventListener("keyup", up); window.addEventListener("blur", blur); return () => { window.removeEventListener("keydown", dn); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur); };
  }, [pause]);

  // ── controller ──
  useEffect(() => {
    const q = () => ses.current, sheet = () => root.current?.querySelector(".lm-sheet") ?? null;
    return watchPad({
      stick: (x, y, run) => { const s = q(); if (s) { s.stick = { x, y }; s.sprint = run; } }, turn: (x, y) => { const s = q(); if (s) s.turn = { x, y }; }, button: (k, d) => {
        const s = q(); if (!s) return; if (d) s.snd.start(); const i = ORDER.indexOf(k);
        if (d && s.S.adv) { s.foul(k !== "shoot" && k !== "skill"); return; } if (d && s.S.phase === "goal" && s.S.kickTeam === 1 && !s.replaying) { s.celebrate(CELEB[i].id); return; } s.press(k, d);
      }, shield: (on) => q()?.setShield(on), feet: (t) => { const s = q(); if (!s) return false; s.two = t; return !!t && s.S.owner === s.S.you && s.S.phase === "play" && !s.charge; }, bend: (h) => { const s = q(); if (s) s.chip = h === "curl" ? "finesse" : h === "chip" ? "chip" : "auto"; }, again: () => { const s = q(); if (s?.canWhatIf) s.whatIf(); }, back: () => { if (q()?.paused) pause(false); },
      menu: (n) => { const s = q(); if (s?.reading) return true; const el = sheet(); if (!el) return false; if (n) moveFocus(el, n); return true; }, ok: () => { const s = q(); if (s?.reading) s.ready(); else pressFocus(sheet()); return true; },
      pause: () => { const s = q(); if (s) { if (s.reading) s.ready(); else pause(!s.paused); } }, camera: () => { const s = q(); if (s) s.setup.cam = s.cycleCam(); }, chosen: (k) => setDev(k), defending: () => q()?.side === "defend",
    });
  }, [pause]);

  // ── the mouse: point and click. Left passes to whoever you point at, right shoots where you point ──
  const mouseAt = (e: { clientX: number; clientY: number }) => { const s = ses.current, r = box.current?.getBoundingClientRect(); if (s && r) { s.mouse.x = e.clientX - r.left; s.mouse.y = e.clientY - r.top; s.mouse.on = true; } };
  const mouseDown = (e: React.MouseEvent) => {
    const s = ses.current; e.preventDefault(); if (!s || performance.now() - lastTouch.current < 1500) return; (document.activeElement as HTMLElement | null)?.blur?.(); s.snd.start(); lastMouse.current = performance.now(); setDev("mouse"); mouseAt(e);
    if (e.button === 1) { click.current.set(1, "look"); s.lookHold(true); return; } if (e.button !== 0 && e.button !== 2) return;
    if (s.S.phase === "goal" && !s.replaying) { s.point(s.mouse.x, s.mouse.y, true); return; }
    const k: Btn = e.button === 0 ? "pass" : s.side === "defend" ? "skill" : "shoot"; click.current.set(e.button, k); s.press(k, true);
  };
  useEffect(() => {
    const up = (e: MouseEvent) => { const k = click.current.get(e.button), s = ses.current; if (!k) return; click.current.delete(e.button); if (k === "look") s?.lookHold(false); else s?.press(k, false); };
    const mv = (e: MouseEvent) => { if (performance.now() - lastTouch.current < 1500 || !e.movementX && !e.movementY) return; const s = ses.current; if (!s) return; if (fHeld.current) { const g = flicked(flk.current, e.clientX, e.clientY, performance.now(), 30); if (g) { fHeld.current.used = true; s.swipe(g.x, g.y, g.v); } return; } if (click.current.get(1) === "look") s.look(e.movementX, e.movementY); if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) { lastMouse.current = performance.now(); setDev((d) => (d === "keys" || d === "touch" ? "mouse" : d)); } if (devNow.current === "mouse") mouseAt(e); };
    window.addEventListener("mouseup", up); window.addEventListener("mousemove", mv); return () => { window.removeEventListener("mouseup", up); window.removeEventListener("mousemove", mv); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── thumbs: left side runs, anywhere else looks round, and a tap on a man passes to him ──
  const R = 56, at = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };
  const down = (e: React.PointerEvent) => {
    const s = ses.current; if (!s || e.pointerType === "mouse") return; lastTouch.current = performance.now(); s.snd.start(); try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* gone */ } const { x, y, w, h } = at(e); s.mouse.on = false; setDev("touch");
    if (x < w * 0.44 && y > h * 0.3 && !stickP.current) { stickP.current = { id: e.pointerId, x, y }; setStick({ x, y, dx: 0, dy: 0 }); return; }
    const aim = s.point(x, y, false) === "aim"; looks.current.set(e.pointerId, { x, y, far: 0, aim, at: performance.now(), f: newFlicker(), swiped: false }); flicked(looks.current.get(e.pointerId)!.f, e.clientX, e.clientY, performance.now(), 30); if (!aim) s.lookHold(true);
  };
  const moveP = (e: React.PointerEvent) => {
    const s = ses.current; if (!s) return; const { x, y } = at(e), st = stickP.current, a = looks.current.get(e.pointerId);
    if (st && st.id === e.pointerId) { let dx = x - st.x, dy = y - st.y; const l = Math.hypot(dx, dy); if (l > R * 1.35) { st.x += dx * (1 - R * 1.35 / l); st.y += dy * (1 - R * 1.35 / l); dx = x - st.x; dy = y - st.y; } const m = Math.min(1, l / R), u = Math.max(l, 1e-6); s.stick = { x: dx / u * m, y: dy / u * m }; s.sprint = l > R * 1.08; setStick({ x: st.x, y: st.y, dx: dx / u * m * R, dy: dy / u * m * R }); }
    else if (a) {
      const dx = x - a.x, dy = y - a.y; if (a.aim) { s.pointMove(x, y); return; } a.far += Math.hypot(dx, dy);
      // with the ball, a quick swipe is a touch. A slow drag still looks round
      if (s.dribbling && looks.current.size === 1 || a.swiped) { const g = flicked(a.f, e.clientX, e.clientY, performance.now(), 30); if (g) { a.swiped = true; s.swipe(g.x, g.y, g.v); } a.x = x; a.y = y; if (a.swiped || performance.now() - a.at < 170) return; }
      if (a.far < 8) return;
      const two = Array.from(looks.current.values()).filter((q) => !q.aim); if (two.length > 1) { const b = two.find((q) => q !== a)!, was = Math.hypot(a.x - b.x, a.y - b.y), now = Math.hypot(x - b.x, y - b.y); if (was > 10) s.zoom(was / Math.max(10, now)); } else s.look(dx, dy); a.x = x; a.y = y;
    }
  };
  const upP = (e: React.PointerEvent) => {
    const s = ses.current; if (!s || e.pointerType === "mouse") return; lastTouch.current = performance.now(); const st = stickP.current, a = looks.current.get(e.pointerId);
    if (st && st.id === e.pointerId) { stickP.current = null; s.stick = { x: 0, y: 0 }; s.sprint = false; setStick(null); }
    else if (a) { looks.current.delete(e.pointerId); if (a.aim) s.pointUp(); else if (a.far < 8 && e.type !== "pointercancel") s.point(a.x, a.y, true); if (!looks.current.size) s.lookHold(false); }
  };
  // hold Shoot, and slide your thumb to pick the spot
  const btnDown = (k: Btn) => (e: React.PointerEvent) => { e.preventDefault(); const s = ses.current; if (!s) return; if (e.pointerType !== "mouse") { lastTouch.current = performance.now(); s.mouse.on = false; setDev("touch"); } s.snd.start(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* gone */ } if (k === "shoot") shootP.current = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false }; s.press(k, true); };
  const btnMove = (e: React.PointerEvent) => { const p = shootP.current; if (!p || p.id !== e.pointerId) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if (Math.hypot(dx, dy) > 14) p.on = true; if (p.on) ses.current?.aimTo(dx / 62, 0.35 - dy / 90); };
  const btnUp = (k: Btn) => () => { if (k === "shoot") shootP.current = null; ses.current?.press(k, false); };

  const s = ses.current, h = hud, leave = () => { s?.stop(); onLeave(); }, off = () => { const S = s?.S; if (S) put((v) => skipPro(v, [...S.score] as [number, number], Math.max(0, 1 - S.clock / 5400))); leave(); }, again = () => { if (o.net) { link?.again(); return; } s?.stop(); onAgain(); }, quit = () => { if (!rep) put((v) => settleNet(v, false)); leave(); }, quiet = !h || !!h.replay || !!rep || !!h.verdict, live = !!h && !quiet && !h.lesson?.card && h.phase !== "goal" && !h.cut, full = o.mode === "match", L = h?.lesson;
  return createPortal(
    <div className="lm" data-live-match ref={root}>
      <div className="lm-pic" ref={box} />
      <div className={`lm-pad${dev === "mouse" ? " m" : ""}`} onMouseDown={mouseDown} onPointerDown={down} onPointerMove={moveP} onPointerUp={upP} onPointerCancel={upP} onWheel={(e) => s?.zoom(e.deltaY > 0 ? 1.08 : 0.926)} onContextMenu={(e) => e.preventDefault()} />
      {h && !h.replay && !rep && <div className="lm-top">
        {full ? <div className="lm-sb"><div className="lm-score"><i style={{ background: kits.current.kits[0].shirt }} /><b>YOU</b><span className="n">{h.score[0]} - {h.score[1]}</span><b>{club.short}</b><i style={{ background: kits.current.kits[1].shirt }} /><span className="c">{h.clock}</span></div><ul className="lm-goals">{h.goals.map((g) => <li key={g.text} className={g.now >= g.n ? "ok" : ""}>{g.now >= g.n ? "★" : "☆"} {g.text}{g.n > 1 && g.now < g.n ? ` (${g.now})` : ""}</li>)}{h.duel && <li className="him">You {h.duel.you}, {h.duel.name} {h.duel.he}</li>}</ul></div>
          : L ? L.card ? <div /> : <div className="lm-sit"><em>Lesson {L.n} of {L.of}{L.got && ` · ${L.got}`}</em><b>{L.name}</b><span>{L.line}</span><span className="how">{say((dev === "mouse" && L.mouse || L).short, nm)}</span></div>
          : h.sit ? <div className="lm-sit"><em>{o.mode === "daily" ? `Try ${h.sit.n} of ${h.sit.of} · ${h.sit.pts} points` : o.trial ? `Chance ${h.sit.n} of ${h.sit.of}` : h.sit.of ? `${h.sit.n} of ${h.sit.of} · won ${h.sit.won}` : `Won ${h.sit.won} of ${h.sit.tries}`}</em><b>{h.sit.name}</b>{h.sit.line && <span>{h.sit.line}</span>}</div> : <div />}
        <div className="lm-tools">{L && !L.card && <button type="button" onClick={() => s?.showCard()}>Help</button>}{L && <button type="button" onClick={() => s?.skipLesson()}>Skip</button>}<button type="button" onClick={() => { if (s) { const c = s.cycleCam(); s.setup.cam = c; } }}>Camera</button><button type="button" aria-label="Pause" onClick={() => pause(true)}>Pause</button></div>
      </div>}
      {L?.card && !paused && !ld && <div className="lm-card"><div><em>Lesson {L.n} of {L.of}</em><h2>{L.name}</h2><p>{L.line}</p><dl>{(dev === "mouse" && L.mouse || L).how.map(([k, t]) => <div key={k + t}><dt><kbd>{nm[k]}</kbd></dt><dd>{t}</dd></div>)}</dl><button type="button" className="lm-solid" onClick={() => s?.ready()}>Start{dev === "keys" || dev === "mouse" ? " (Enter)" : dev === "touch" ? "" : ` (${nm.pass})`}</button></div></div>}
      {h && live && <div className={`lm-side ${h.side}`}>{h.sandbox ? "What if? (doesn't count)" : h.sideText}</div>}
      <canvas ref={map} className={`lm-map${touch ? " t" : ""}`} width={148} height={228} style={{ display: live && full && !paused ? "block" : "none" }} aria-hidden />
      {h && !quiet && h.note && !h.big && !h.cut && <div className="lm-note">{h.note}</div>}
      {h?.big && !h.replay && <div className={`lm-big ${h.big.tone}`}><b>{h.big.text}</b>{h.big.sub && <span>{h.big.sub}</span>}</div>}
      {h?.line && !rep && !ld && <div className="lm-line" role="status">{h.line}</div>}
      {h && live && !h.note && h.hint && <div className="lm-hint"><span>{h.hint}</span></div>}
      {h && live && h.mates.map((m) => <div key={m.id} className={`lm-mate${m.pick ? " on" : ""}`} style={{ left: m.x, top: m.y, borderColor: m.color }}>{m.num}</div>)}
      {h && live && h.ballOff && <div className="lm-ball" style={{ left: h.ballOff.x, top: h.ballOff.y }}><i style={{ transform: `rotate(${h.ballOff.a}rad)` }} /><b>{h.ballOff.d} m</b></div>}
      {h && live && h.charge >= 0 && <div className={`lm-pow${h.charge > 0.98 ? " over" : h.charge > 0.34 && h.charge < 0.86 ? " good" : ""}`}><i style={{ width: `${Math.min(100, h.charge / 1.12 * 100)}%` }} /></div>}
      {touch && live && !stick && <div className="lm-rest">Run</div>}
      {stick && <div className={`lm-stick${s?.sprint ? " run" : ""}`} style={{ left: stick.x, top: stick.y }}><i style={{ transform: `translate(${stick.dx}px, ${stick.dy}px)` }} /></div>}
      {h && live && !h.foul && <div className={`lm-btns ${touch ? "t" : "k"} ${h.side}`}>{ORDER.map((k) => { const b = h.btn[k]; return <button key={k} type="button" className={`lm-b ${k}${b.label ? "" : " none"}${b.on ? "" : " dim"}${b.hot ? " hot" : ""}`} onPointerDown={btnDown(k)} onPointerMove={k === "shoot" ? btnMove : undefined} onPointerUp={btnUp(k)} onPointerCancel={btnUp(k)}>{!touch && <kbd>{h.side === "defend" && k === "skill" ? nm.tackle : h.side === "defend" && k === "shoot" ? nm.slide : h.side === "defend" ? nm.press : nm[k]}</kbd>}<span>{b.label}</span></button>; })}</div>}
      {h && h.foul > 0 && <div className="lm-foul"><i style={{ transform: `scaleX(${h.foul})` }} /><button type="button" onClick={() => s?.foul(true)}>Stay up</button><button type="button" onClick={() => s?.foul(false)}>{h.foulBox ? "Take the penalty" : "Take the free kick"}</button></div>}
      {h && !h.replay && !rep && !h.verdict && (h.celebrate || h.whatIf) && <div className="lm-act">{h.celebrate ? CELEB.map((c) => <button key={c.id} type="button" onClick={() => s?.celebrate(c.id)}>{c.label}</button>) : <button type="button" className="q" onClick={() => s?.whatIf()}>What if?{dev === "keys" || dev === "mouse" ? " (R)" : ""}</button>}</div>}
      {h?.verdict && !rep && <><div className={`lm-big ${h.verdict.won ? "good" : "plain"}`}><b style={{ fontSize: "clamp(34px, 9vw, 72px)" }}>{h.verdict.text}</b>{o.mode === "daily" && <span>{h.verdict.pts} points</span>}</div><div className="lm-act"><button type="button" onClick={() => (o.mode === "practice" ? s?.again() : s?.next())}>{o.mode === "practice" ? "Go again" : h.sit && h.sit.n >= h.sit.of ? o.trial ? "Walk off" : "See how you did" : o.trial ? "Next chance" : o.mode === "daily" ? "Next try" : "Next moment"}</button>{o.mode !== "daily" && !o.trial && <button type="button" className="q" onClick={() => s?.whatIf()}>What if?</button>}{o.mode === "practice" && <button type="button" className="q" onClick={leave}>Pick another</button>}</div></>}
      {h?.replay && !rep && <div className="lm-replay"><span>Replay</span><small>{h.replay} · {touch ? "tap" : "click"} to skip</small></div>}
      <div className={`lm-cut${h?.cut ? " on" : ""}`} aria-hidden={!h?.cut}><b>{h?.cut}</b><span>{h?.clock}</span></div>
      {ld && !err && <div className="lm-load">{ld.s}<div><i style={{ width: `${ld.k * 100}%` }} /></div></div>}
      {err && <div className="lm-load">The 3D stopped on this device.<button type="button" className="lm-solid" onClick={() => { heal.current = newHealState(); setErr(false); setLoad({ s: "Opening the stadium", k: 0.05 }); setBuild((b) => b + 1); }}>Try again</button><button type="button" onClick={leave}>Leave</button></div>}
      {paused && !ld && !rep && <div className="lm-sheet"><div>
        <h2>{o.net ? "The match is still going" : "Paused"}</h2>
        <div className="lm-keys">{touch ? <><b>Run</b><span>Left thumb. Push further to sprint. Stand still to shield the ball.</span><b>Pass, Through</b><span>Push towards a man and tap. Through plays it in front of him.</span><b>Shoot</b><span>Hold, let go in the green. Slide your thumb to pick the spot. Tap Skill while you hold it to chip.</span><b>Skill</b><span>Red ring closing? Push past him and tap.</span><b>Swipe on the right</b><span>With the ball: a touch that way. Faster goes further. Two quick ones are a trick: out and in, the same way twice, or back then forward. Back and across is a chop.</span><b>Defending</b><span>Hold Press, tap Tackle when you&apos;re close, Slide from further off.</span><b>Look round</b><span>Drag slowly on the right. Pinch to zoom.</span></> : dev === "mouse" ? <><b>W A S D, Shift</b><span>Run, sprint. Stand still to shield the ball.</span><b>Left click</b><span>Pass to whoever you point at. Call for it. Hold it to press when defending.</span><b>Right click</b><span>Point where you want it, hold, let go in the green. Tackle when defending.</span><b>Q</b><span>Through ball, towards the pointer. Without the ball, asks for it where you point.</span><b>F</b><span>Skill move. Chip while you hold right click.</span><b>Hold F, flick the mouse</b><span>A touch that way. Faster goes further. Two quick ones are a trick: out and in, the same way twice, or back then forward. Back and across is a chop.</span><b>Space</b><span>Shoots too. Slide when defending.</span><b>Arrow keys</b><span>With the ball, touches and tricks too. Without it, look round. Or hold the wheel down and drag. Roll it to zoom.</span><b>1 to 7</b><span>Kind of shot: {CHIPS.map((c) => c.label.toLowerCase()).join(", ")}.</span><b>C, R, Esc</b><span>Camera, What if?, pause</span></> : dev !== "keys" ? <><b>Left stick, {nm.sprint}</b><span>Run, sprint. Stand still to shield the ball.</span><b>{nm.pass}</b><span>Pass. Call for it. Hold it to press when defending.</span><b>{nm.through}</b><span>Through ball. Call for it long.</span><b>{nm.shoot}</b><span>Hold to shoot, let go in the green. Tackle when defending.</span><b>{nm.skill}</b><span>Skill move. Slide when defending.</span><b>{PAD_NAME[dev as PadKind].rb}, {PAD_NAME[dev as PadKind].lb}</b><span>Hold with shoot: curl it, chip it.</span><b>Hold {PAD_NAME[dev as PadKind].lt}</b><span>Each stick is a foot. Flick one and the ball goes that way. A faster flick hits it harder. Leave them still to shield the ball.</span><b>{PAD_NAME[dev as PadKind].lt} tricks</b><span>Stepover: roll a stick round the front. Elastico: one stick out, then in. La croqueta: one stick in, then the other. Chop: hold one forward, flick the other across. Rainbow: both back, then both forward.</span><b>Right stick</b><span>Look round.</span><b>{PAD_NAME[dev as PadKind].view}, {PAD_NAME[dev as PadKind].start}</b><span>Camera, pause.</span></> : <><b>W A S D, Shift</b><span>Run, sprint. Stand still to shield the ball.</span><b>E</b><span>Pass. Call for it. Hold it to press when defending.</span><b>Q</b><span>Through ball. Call for it long.</span><b>Space</b><span>Hold to shoot, let go in the green. Slide when defending.</span><b>F</b><span>Skill move. Chip while you hold Space. Tackle when defending.</span><b>Arrow keys</b><span>With the ball, a touch that way. Two quick ones are a trick: out and in, the same way twice, or back then forward. Without it, look round.</span><b>Mouse</b><span>Click once to aim with it instead.</span><b>1 to 7</b><span>Kind of shot: {CHIPS.map((c) => c.label.toLowerCase()).join(", ")}.</span><b>C, R, Esc</b><span>Camera, What if?, pause</span></>}</div>
        <div className="lm-act in"><button type="button" onClick={() => { s?.snd.start(); pause(false); }}>Carry on</button><button type="button" className="q" onClick={() => { s?.snd.mute(!mute); setMute(!mute); }}>{mute ? "Sound on" : "Sound off"}</button>{touch && wide && <button type="button" className="q" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => setWide(false)); }}>Full screen</button>}{o.net ? <button type="button" className="q" onClick={() => (walkOff ? quit() : setWalkOff(true))}>{walkOff ? "Yes, give up" : "Give up"}</button> : o.pro ? <button type="button" className="q" onClick={() => (walkOff ? off() : setWalkOff(true))}>{walkOff ? "Yes, walk off" : "Walk off"}</button> : <><button type="button" className="q" onClick={again}>Start again</button><button type="button" className="q" onClick={leave}>Leave</button></>}</div>{o.pro && walkOff && <p>Your team finishes the match without you, and the result counts.</p>}
      </div></div>}
      {rep && <End link={link} rank={ranks && "rows" in ranks ? place(ranks.rows, rep.mode === "daily") : ""} r={rep} o={o} save={save} day={day} club={club} paid={paid} onLeague={() => { s?.stop(); onLeague(); }} onGrow={() => { s?.stop(); onGrow(); }} onAgain={again} onLeave={leave} onClub={(i) => { s?.stop(); onClub(i); }} />}
    </div>, document.body);
}

/** The little map: everyone, the ball, and which way you're going (up). */
function radar(c: HTMLCanvasElement | null, s: Session, foe: string) {
  const g = c?.getContext("2d"); if (!c || !g || c.style.display === "none") return; const W = c.width, H = c.height, k = (H - 12) / 105, X = (x: number) => W / 2 + (x - 34) * k * 1.0, Y = (y: number) => 6 + y * k, S = s.S;
  g.clearRect(0, 0, W, H); g.fillStyle = "rgba(9,38,26,.62)"; g.fillRect(X(0), Y(0), 68 * k, 105 * k); g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = 1.5; g.strokeRect(X(0), Y(0), 68 * k, 105 * k); g.beginPath(); g.moveTo(X(0), Y(52.5)); g.lineTo(X(68), Y(52.5)); g.stroke(); g.strokeRect(X(13.8), Y(0), 40.4 * k, 16.5 * k); g.strokeRect(X(13.8), Y(88.5), 40.4 * k, 16.5 * k);
  const dot = (x: number, y: number, r: number, f: string, st?: string) => { g.beginPath(); g.arc(X(x), Y(y), r, 0, 7); g.fillStyle = f; g.fill(); if (st) { g.strokeStyle = st; g.lineWidth = 2; g.stroke(); } };
  for (const m of S.men) if (!m.off && m.team === 1) dot(m.x, m.y, 4, foe, "rgba(0,0,0,.5)"); for (const m of S.men) if (!m.off && m.team === 0 && !m.you) dot(m.x, m.y, 4, "#7db4ff", "rgba(0,0,0,.5)"); const y = S.men[S.you]; dot(y.x, y.y, 5.5, "#ffd84a", "#17202f"); dot(S.ball.x, S.ball.y, 3.6, "#fff", "#000");
}

function End({ link, rank, r, o, save, day, club: c, paid, onAgain, onLeave, onClub, onLeague, onGrow }: { link: Link | null; rank: string; club: Rival; paid: Paid | null; onLeague: () => void; onGrow: () => void; r: Report; o: Start; save: Save; day: string; onAgain: () => void; onLeave: () => void; onClub: (i: number) => void }) {
  const [sent, setSent] = useState(""), S = r.S, [a, b] = S.stats, m = S.me, poss = Math.round(a.poss / Math.max(1, a.poss + b.poss) * 100), won = r.win, net = o.net, next = !o.league && !o.pro && !net && o.club + 1 < ROAD.length && open(save, o.club + 1), stars = total(save), kit = o.league || o.pro || net ? undefined : KITS.filter((k) => k.div === undefined && k.stars > stars)[0], left = pointsLeft(save), wait = perkWaiting(save), pro = paid?.pro, thru = S.pens !== undefined, help = !o.pro && !net && lift(save, o.league ? "league" : c.id, o.hard === "hard") > 0;
  const row = (n: string, x: string | number, y: string | number) => <tr><td>{x}</td><td>{n}</td><td>{y}</td></tr>, d = daily(day), best = Math.max(0, ...r.pts);
  const share = async () => { const t = shareText(day, d.n, SITS.find((q) => q.id === d.sit)!.name, r.pts); try { if (navigator.share && detectScheme() === "touch") await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); setSent("Copied"); } } catch { setSent("Couldn't share it here"); } };
  return <div className="lm-sheet"><div>
    {r.mode === "match" ? <>
      <h2>{r.left ? "They left, so you win" : pro?.career.cup.won && o.pro?.kind === "cup" ? "You won the cup!" : pro?.career.nat?.won ? "Champions of the world!" : won ? !o.league && !o.pro && !net && o.club === 7 ? "You won the Golden Ball match" : thru ? "You won on penalties" : "You won" : thru ? "You lost on penalties" : S.score[0] < S.score[1] ? "You lost" : "A draw"}</h2><div className="lm-res">{S.score[0]} - {S.score[1]}</div><p>against {c.name}{S.golden && !thru ? ", after extra time" : ""}</p>
      {pro && <div className="lm-news"><b>{pro.headline}</b><span>{pro.lines.length ? pro.lines.join(" ") : pro.trust > 1 ? "The manager liked that." : pro.trust < -1 ? `The manager wasn't impressed.${pro.career.trust < BENCH + 15 && pro.career.trust >= BENCH ? " Another like it and you could be dropped." : ""}` : ""}</span></div>}
      {paid?.cups && <div className="lm-cups"><b>{paid.cups.to - paid.cups.from >= 0 ? "+" : ""}{paid.cups.to - paid.cups.from}</b><span>{paid.cups.to} trophies{paid.cups.up ? `. Up to ${paid.cups.up}!` : DIVISIONS[division(save.cups) + 1] ? `, ${DIVISIONS[division(save.cups) + 1].at - save.cups} from ${DIVISIONS[division(save.cups) + 1].name}` : ""}</span></div>}
      {net && link && link.tally[0] + link.tally[1] > 1 && <p className="lm-rank">You {link.tally[0]}, {c.name} {link.tally[1]}</p>}
      {rank && <p className="lm-rank">{rank}</p>}
      {!o.league && !o.pro && !net && <div className="lm-stars">{[0, 1, 2].map((i) => <i key={i} className={i < r.stars ? "ok" : ""} style={{ animationDelay: `${0.2 + i * 0.25}s` }}>★</i>)}</div>}
      {paid?.him && <p className="lm-him"><b>{paid.him.won ? `You got the better of ${NEMESIS}` : paid.him.you === paid.him.he ? `Honours even with ${NEMESIS}` : `${NEMESIS} got the better of you`}</b> ({paid.him.you} to {paid.him.he} today). Overall: you {paid.him.all[0]}, him {paid.him.all[1]}.</p>}
      {paid && <Grew paid={paid} />}{!net && (left > 0 || wait) && <button type="button" className="lm-solid lm-grow" onClick={onGrow}>{wait ? "Choose a new signature move" : `Spend ${left} ${left === 1 ? "point" : "points"}`}</button>}
      {!net && <ul className="lm-list"><li className={won ? "ok" : ""}>Win the match</li>{r.goals.map((g) => <li key={g.text} className={g.done ? "ok" : ""}>{g.text}</li>)}</ul>}
      {!o.league && !o.pro && !net && !won && r.goals.some((g) => g.done) && <p>Win to bank the stars.</p>}{help && <p>They&apos;ve had the better of you lately, so you&apos;ll get a bit more time on the ball next match.</p>}{kit && <p>{kit.stars - stars} more {kit.stars - stars === 1 ? "star" : "stars"} for the {kit.name} kit.</p>}
      <p><b>Your rating: {r.rating.toFixed(1)}</b></p><p>{m.goals} goals, {m.assists} assists, {m.shots} shots, {m.passOk} of {m.passes} passes, {m.beaten} men beaten, {m.tackles} won back. Top speed {(m.top * 3.6).toFixed(0)} km/h.</p>
      {r.learnt.map((l) => <p key={l}>{l}</p>)}
      <table className="lm-tab"><tbody>{row("Shots", a.shots, b.shots)}{row("On target", a.on, b.on)}{row("Possession", `${poss}%`, `${100 - poss}%`)}{row("Passes", a.passes, b.passes)}{row("Corners", a.corners, b.corners)}{row("Fouls", a.fouls, b.fouls)}{row("Saves", a.saves, b.saves)}</tbody></table>
    </> : r.mode === "lesson" ? <><h2>You&apos;re ready</h2><p>That&apos;s everything you need. Your first match is against {ROAD[0].name}: {ROAD[0].line.toLowerCase()}</p></>
      : r.mode === "daily" ? <><h2>Today&apos;s challenge</h2><div className="lm-res">{best}</div><p>points, your best of three</p>{rank && <p className="lm-rank">{rank}</p>}<p>{r.pts.join(", ")}</p><p>{save.streak > 1 ? `${save.streak} challenges played. ` : ""}A new one tomorrow.</p></>
      : <><h2>Moments</h2><div className="lm-res">{r.won} of {r.of}</div><p>{r.won >= 6 ? "Brilliant. You made them count." : r.won >= 3 ? "Good going. A few got away." : "Tough run. Practise the ones that caught you out."}</p>{save.best > r.won && <p>Your best is {save.best}.</p>}</>}
    <div className="lm-act in">{r.mode === "lesson" ? <button type="button" onClick={() => onClub(0)}>Play your first match</button> : r.mode === "daily" ? <button type="button" onClick={() => void share()}>{sent || "Share"}</button> : null}{o.league && <button type="button" onClick={onLeague}>Next match</button>}{o.pro && <button type="button" onClick={onLeave}>{pro?.over ? "See how the season ended" : "Carry on"}</button>}{r.mode === "match" && won && next && <button type="button" onClick={() => onClub(o.club + 1)}>Next: {ROAD[o.club + 1].name}</button>}{net && link && (link.state !== "together" ? <p>{c.name} has gone.</p> : <button type="button" disabled={link.ready} onClick={onAgain}>{link.ready ? `Waiting for ${c.name}` : link.palReady ? `Play again (${c.name} is ready)` : "Play again"}</button>)}{!o.league && !o.pro && !net && <button type="button" className={r.mode === "lesson" || r.mode === "daily" || won && next ? "q" : ""} onClick={onAgain}>{r.mode === "lesson" ? "Do them again" : "Play again"}</button>}{!o.pro && <button type="button" className="q" onClick={onLeave}>Leave</button>}</div>
  </div></div>;
}

/** The experience bar filling, level by level (the movement itself is in live.css). */
function Grew({ paid }: { paid: Paid }) {
  const { from, to, lines, xp } = paid.gain, a = levelOf(from), z = levelOf(to), up = z.level - a.level, [n, setN] = useState(-1);
  useEffect(() => { if (n >= up) return; const t = setTimeout(() => setN(n + 1), n < 0 ? 500 : 750); return () => clearTimeout(t); }, [n, up]);
  // -1: where you were. 0..up-1: this level fills right up. up: where you are now.
  const level = a.level + Math.max(0, n), k = n < 0 ? a.into / a.of : n < up ? 1 : z.into / z.of;
  return <div className="lm-xp"><p><b>Level {level}</b><span>+{xp}</span></p><u><i key={level} style={{ width: `${k * 100}%` }} /></u>{up > 0 && n >= up && <strong>Level up! {up === 1 ? "1 point" : `${up} points`} to spend</strong>}<ul>{lines.map(([t, x]) => <li key={t}>{t}<span>+{x}</span></li>)}</ul></div>;
}
