"use client";
/**
 * KNOWITBALL STADIUM ROYALE. What sits over the land: two counters, two big buttons, and whatever you have just tapped.
 * It only shows what game.ts says and passes taps on. Nothing here (or below it) may import from next/*:
 * the game also runs as a plain folder (tools/club/page.mjs).
 */
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { BUILDINGS, BUILDING_IDS, CLEAR, KICKS, OPEN, PLAYERS, PLAYER_IDS, STADIUM_NAMES, STADIUM_WANTS, type BuildingId, type Coin, type Price } from "../../lib/club/data";
import { GOALS, ready } from "../../lib/club/goals";
import { boostOf, buildersOf, openFoes, pot, byId, countOf, holds, hourly, limitOf, priceOf, squadRoom, squadSize, standing, stadiumLevel, ticketsFor, waiting, whyNotClear, whyNotPlace, whyNotTrain, whyNotUpgrade, type Building, type Club, type Happening, type No, type Visit } from "../../lib/club/rules";
import type { CreateClubView } from "../../lib/club/view-api";
import { FOES } from "../../lib/club/foes";
import { bubble, Game, SAY, signs, type Shot } from "./game";
import { Arrows, Boot, Bricks, Coins, Clock, Cross, Finger, Hat, Loud, Lock, Spade, Star, Tick, Trophy, Up } from "./icons";
import { asset } from "./asset";
import "./club.css";

let fonts = false;
function useFonts() { useEffect(() => { if (fonts || typeof FontFace === "undefined") return; fonts = true; for (const [n, f, w] of [["CbSofia", "sofia-700", "700"], ["CbSofia", "sofia-900", "900"], ["CbArchivo", "archivo-900", "900"]] as const) new FontFace(n, `url(${asset(`/unsaveable/fonts/${f}.woff2`)})`, { weight: w, display: "swap" }).load().then((x) => document.fonts.add(x)).catch(() => undefined); }, []); }

/** The picture: the real one, or plain boxes with ?boxes. */
const picture = async (): Promise<CreateClubView> => { const boxes = async () => (await import("./standin")).createStandIn; return new URLSearchParams(location.search).has("boxes") ? boxes() : (await import("./view")).createClubView; };

export default function ClubBuilder() {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), [game, setGame] = useState<Game | null>(null); useFonts();
  useEffect(() => {
    const el = canvas.current!, g = new Game(root.current!, el); setGame(g); if (new URLSearchParams(location.search).has("test")) (window as unknown as { club?: Game }).club = g; void picture().then((make) => g.start(make)).catch((e) => { console.error(e); g.broke(); });
    const ro = new ResizeObserver(() => g.fit()); ro.observe(root.current!); const on: [EventTarget, string, (e: never) => void, AddEventListenerOptions?][] = [
      [el, "pointerdown", (e: PointerEvent) => { e.preventDefault(); g.down(e); }], [el, "pointermove", (e: PointerEvent) => g.over(e)], [el, "pointerup", (e: PointerEvent) => g.up(e)], [el, "pointercancel", (e: PointerEvent) => g.up(e, true)], [el, "wheel", (e: WheelEvent) => g.wheel(e), { passive: false }], [el, "contextmenu", (e: Event) => e.preventDefault()],
      [document, "visibilitychange", () => g.hidden(document.hidden)], [window, "pagehide", () => g.save()], [window, "storage", (e: StorageEvent) => g.other(e)], [window, "keydown", (e: KeyboardEvent) => g.key(e)]]; for (const [t, n, f, o] of on) t.addEventListener(n, f as EventListener, o);
    return () => { ro.disconnect(); for (const [t, n, f, o] of on) t.removeEventListener(n, f as EventListener, o); g.dispose(); };
  }, []);
  return <div ref={root} className="cb" data-star-game><canvas ref={canvas} aria-label="Your club" />{game && <Over g={game} />}</div>;
}

/* ---------- words and numbers ---------- */
const num = (n: number) => Math.floor(n).toLocaleString("en-GB");
const short = (n: number) => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)}m` : n >= 1e4 ? `${+(n / 1e3).toFixed(1)}k` : num(n));
export function span(ms: number) { const s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return d ? `${d}d ${h}h` : h ? `${h}h${m ? ` ${m}m` : ""}` : m ? `${m}m${s % 60 && m < 10 ? ` ${s % 60}s` : ""}` : `${s}s`; }
function Cost({ p, c }: { p: Price; c: Club }) { return <>{(Object.entries(p) as [keyof Price, number][]).map(([k, n]) => { const I = Coins[k]; return <span key={k} className="cb-cost" data-short={c[k] < n || undefined}>{n ? <><I s={17} />{num(n)}</> : "Free"}</span>; })}</>; }
/** A number that runs up to its new value. */
function Count({ n }: { n: number }) {
  const [v, set] = useState(n), at = useRef(n);
  useEffect(() => { const from = at.current, t0 = performance.now(); if (from === n) return; let raf = 0; const go = (t: number) => { const k = Math.min(1, (t - t0) / 380); at.current = Math.round(from + (n - from) * (1 - (1 - k) ** 3)); set(at.current); if (k < 1) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); return () => cancelAnimationFrame(raf); }, [n]);
  return <>{num(v)}</>;
}
function Picture({ g, type, level }: { g: Game; type: BuildingId; level: number }) { const [src, set] = useState(""); useEffect(() => { let on = true; void g.picture(type, level)?.then((s) => on && set(s)); return () => { on = false; }; }, [g, type, level]); return src ? <img src={src} alt="" draggable={false} /> : <i className="cb-nopic" />; }

function Over({ g }: { g: Game }) {
  const s = useSyncExternalStore(g.subscribe, g.get, g.get), { club: c } = s, builders = buildersOf(c); if (!s.up) return <div className="cb-load" role="status"><div><small>Knowitball</small><b>Stadium Royale</b>{s.broke ? <button className="cb-go" onClick={() => location.reload()}>Try again</button> : <span>Mowing the pitch</span>}</div></div>;
  const b = s.sel === null ? undefined : byId(c, s.sel), o = s.sel === null ? undefined : c.obstacles.find((k) => k.id === s.sel), won = ready(c).length, busy = s.placing || s.sheet || s.away;
  const hand = s.lesson && <div className="cb-hand" ref={(el) => { g.hand = el; }}><div><Finger /><b>{s.trip ? "Tap to send them on" : s.lesson.id === "stadium" && c.cash < BUILDINGS.stadium.cost[1] ? `Save up ${BUILDINGS.stadium.cost[1]}` : s.lesson.say}</b></div></div>, toast = s.toast && <p className="cb-toast" role="status" key={s.toast.n}>{s.toast.text}</p>;
  if (s.trip) return <><AwayDay g={g} s={s} />{hand}{toast}</>;
  return <>
    <Signs g={g} s={s} />
    {s.sheet === "attack" && <Attack g={g} s={s} />}
    <header className="cb-top">
      {(["cash", "talent"] as Coin[]).map((k) => { const I = Coins[k], most = holds(c, k); return <div key={k} className="cb-bar" data-count={k} data-kind={k} data-full={c[k] >= most || undefined} aria-label={`${k} ${num(c[k])} of ${num(most)}`}><i style={{ transform: `scaleX(${Math.min(1, c[k] / most)})` }} /><I s={24} /><b>{c[k] >= 1e6 ? big(c[k]) : <Count n={c[k]} />}</b>{c[k] < 1e5 && <small>of {short(most)}</small>}</div>; })}
      <div className="cb-chip" aria-label={`${c.tickets} gold tickets`}><Coins.tickets s={21} /><b>{c.tickets}</b></div>
      <div className="cb-chip" data-busy={!builders.free || undefined} aria-label={`${builders.free} of ${builders.total} builders free`}><Hat s={21} /><b>{builders.free}/{builders.total}</b></div>
    </header>
    {s.party && <Party g={g} level={s.party.level} key={s.party.n} />}
    {s.placing ? <Placing g={g} s={s} /> : b ? <Panel g={g} s={s} b={b} /> : o ? <Rubbish g={g} s={s} id={o.id} /> : !busy && <nav className="cb-dock">
      <button className="cb-side" data-aim="attack" onClick={() => g.sheet("attack")}><Boot /><span>Attack</span></button>
      <button className="cb-side" onClick={() => g.sheet("goals")}><Trophy /><span>Goals</span>{won > 0 && <u>{won}</u>}</button>
      <button className="cb-go" data-aim="build" onClick={() => g.sheet("build")}><Bricks s={26} />Build</button>
    </nav>}
    {s.sheet === "build" && <Build g={g} s={s} />}{s.sheet === "goals" && <Goals g={g} s={s} />}
    {s.away && <WhileAway g={g} s={s} />}
    {hand}
    {toast}
  </>;
}

/** Coins over full buildings, and a bar over busy ones. */
function Signs({ g, s }: { g: Game; s: Shot }) {
  const { club: c, t } = s, hold = (id: number) => (el: HTMLElement | null) => { if (el) g.tags.set(String(id), el); else g.tags.delete(String(id)); }; if (s.away) return null;
  const lit = signs(c, t, s.sel);
  return <div className="cb-signs" data-dim={s.placing || s.sheet ? "" : undefined}>
    {c.buildings.map((b) => { const w = bubble(c, b, t); if (s.placing?.of === b.id) return null;
      if (b.job) return <Busy key={b.id} hold={hold(b.id)} job={b.job} t={t} />;
      if (w && lit.has(b.id)) { const I = Coins[w.coin], full = c[w.coin] >= holds(c, w.coin); return <div key={b.id} className="cb-sign" ref={hold(b.id)}><button className="cb-bub" data-full={full || undefined} data-lots={w.n >= w.of || undefined} onClick={() => g.gather(b.id)} aria-label={`Collect ${w.n} ${w.coin} from ${BUILDINGS[b.type].name}`}>{full ? <b>Full</b> : <I s={25} />}</button></div>; }
      if (b.queue?.length) return <Busy key={b.id} hold={hold(b.id)} job={{ start: b.queue[0].end - PLAYERS[b.queue[0].player].secs * 1000, end: b.queue[0].end }} t={t} kind="train" />; return null; })}
    {c.obstacles.map((o) => o.job && <Busy key={o.id} hold={hold(o.id)} job={o.job} t={t} />)}
  </div>;
}
function Busy({ hold, job, t, kind }: { hold: (el: HTMLElement | null) => void; job: { start: number; end: number }; t: number; kind?: string }) { return <div className="cb-sign" ref={hold}><div className="cb-busy" data-kind={kind}><i style={{ transform: `scaleX(${Math.min(1, Math.max(0, (t - job.start) / (job.end - job.start)))})` }} /><b>{span(job.end - t)}</b></div></div>; }

/** The tick and the cross ride with the building in hand. */
function Placing({ g, s }: { g: Game; s: Shot }) {
  const p = s.placing!, d = BUILDINGS[p.type]; return <>
    <div className="cb-sign cb-put" ref={(el) => { if (el) g.tags.set("place", el); else g.tags.delete("place"); }}><div><button className="cb-x" onClick={() => g.drop()} aria-label="Cancel"><Cross /></button><button className="cb-ok" data-aim="tick" data-no={!p.ok || undefined} key={s.wobble} onClick={() => g.put()} aria-label="Put it here"><Tick s={32} /></button></div></div>
    <footer className="cb-hint"><b>{d.name}</b>{p.of === null && <Cost p={priceOf(s.club, p.type, 1)} c={s.club} />}{p.more > 0 ? <em>Earns {Math.round(p.more * 100)}% more here</em> : d.likes ? <span>Best near {d.likes.near === "stadium" ? "the stadium" : d.likes.near === "turnstiles" ? "the turnstiles" : "the training pitch"}</span> : <span>{p.type === "wall" && p.of === null ? `Drag to lay a line. ${limitOf(s.club, "wall") - countOf(s.club, "wall")} left` : "Drag to move"}</span>}</footer>
  </>;
}

/* ---------- what you tapped ---------- */
function Act({ onClick, icon, name, sub, why, main, aim, wob }: { onClick: () => void; icon: ReactNode; name: ReactNode; sub?: ReactNode; why?: string | null; main?: boolean; aim?: string; wob?: number }) { return <button className="cb-act" data-main={main || undefined} data-off={why ? "" : undefined} data-aim={aim} onClick={onClick} key={why ? wob : 0}><span className="cb-ic">{icon}</span><b>{name}</b><small>{why || sub}</small></button>; }
const NEEDS = (n: number) => `Needs stadium ${n}`;
function whyWords(c: Club, b: Building, why: No | null) { if (!why || why === "money") return null; if (why === "stadium") return NEEDS(BUILDINGS[b.type].needs[b.level]); if (why === "wants") return `Build ${STADIUM_WANTS[b.level] - standing(c)} more first`; if (why === "builders") return "Builders busy"; return SAY[why]; }
/** One line that says what it does now, and one that says what the next level brings. */
function facts(c: Club, b: Building): { now: ReactNode; next?: string } {
  const d = BUILDINGS[b.type], i = Math.max(0, b.level - 1), j = b.level, more = boostOf(c, b), plus = more ? <em> +{Math.round(more * 100)}%</em> : null, can = j < d.cost.length;
  if (d.flow) return { now: <>{num(hourly(c, b) / 60)} a minute{plus}, holds {num(d.flow.holds[i])}</>, next: can ? `${num(d.flow.hour[j] / 60)} a minute, holds ${short(d.flow.holds[j])}` : undefined };
  if (d.batch) return { now: more ? <>Earns more here{plus}</> : d.about, next: can ? `${num(d.batch.short.pay[j])} or ${num(d.batch.long.pay[j])} a go` : undefined };
  if (d.store) return { now: `Room for ${num(d.store.adds[i])} more ${d.store.coin}`, next: can ? `Room for ${num(d.store.adds[j])}` : undefined };
  if (d.room) return { now: `${squadSize(c)} of ${squadRoom(c)} pegs taken`, next: can ? `${d.room[j]} pegs` : undefined };
  if (b.type === "stadium") return { now: STADIUM_NAMES[i], next: can ? STADIUM_NAMES[j] : undefined };
  if (b.type === "training") return { now: `${squadSize(c)} of ${squadRoom(c)} in the squad`, next: PLAYER_IDS.filter((p) => PLAYERS[p].level === j + 1).map((p) => `Brings the ${PLAYERS[p].name}`)[0] };
  if (b.type === "wall") return { now: countOf(c, "wall") === 1 ? "1 piece" : `${countOf(c, "wall")} pieces, all the same level`, next: can ? "Every piece at once" : undefined };
  if (d.cheer) return { now: `Cash buildings near it earn ${Math.round(d.cheer[i] * 100)}% more`, next: can ? `${Math.round(d.cheer[j] * 100)}% more` : undefined };
  return { now: d.about };
}
function Panel({ g, s, b }: { g: Game; s: Shot; b: Building }) {
  const { club: c, t, wobble } = s, d = BUILDINGS[b.type], f = facts(c, b), top = b.level >= d.cost.length, why = whyNotUpgrade(c, b), w = waiting(c, b, t), going = b.batch && t < b.batch.end ? b.batch : null;
  return <section className="cb-panel" aria-label={d.name}>
    <header><h2>{d.name}</h2>{b.level > 0 && <span>Level {b.level}</span>}<button data-aim="close" onClick={() => g.pick(null)} aria-label="Close"><Cross s={20} /></button></header>
    <p>{b.level < 1 ? d.about : f.now}</p>
    <div className="cb-acts">
      {b.job ? <Act main icon={<Coins.tickets s={24} />} name="Finish now" sub={<Cost p={{ tickets: ticketsFor(b.job, t) }} c={c} />} onClick={() => g.finish(b.id)} />
        : top ? d.cost.length > 1 && <Act icon={<Up />} name="Top level" sub="For now" onClick={() => g.no("This is as big as it goes for now")} />
        : <Act main={!why} aim="upgrade" wob={wobble} icon={<Up />} name={<>Level {b.level + 1}</>} why={whyWords(c, b, why)} sub={<Cost p={priceOf(c, b.type, b.level + 1)} c={c} />} onClick={() => g.upgrade(b.id)} />}
      {w && w.n > 0 && !b.job && <Act icon={((I) => <I s={24} />)(Coins[w.coin])} aim="collect" name="Collect" sub={num(w.n)} onClick={() => g.collect(b.id)} />}
      {d.batch && b.level > 0 && !(w && w.n > 0) && (["short", "long"] as const).map((k) => <Act key={k} icon={((I) => <I s={24} />)(Coins[d.batch!.coin])} name={d.batch![k].name} sub={going?.size === k ? <span className="cb-on">{span(going.end - t)} left</span> : <>{num(d.batch![k].pay[b.level - 1] * (1 + boostOf(c, b)))} in {span(d.batch![k].secs * 1000)}</>} onClick={() => (going?.size === k ? g.no("Already on it") : g.batch(b.id, k))} />)}
      <Act icon={<Arrows />} name="Move" onClick={() => g.move(b.id)} />
    </div>
    {b.type === "training" && b.level > 0 && <div className="cb-men">{PLAYER_IDS.map((p) => { const q = PLAYERS[p], no = whyNotTrain(c, b, p), n = (b.queue ?? []).filter((k) => k.player === p).length; return <button key={p} data-off={no ? "" : undefined} data-aim={p === "sunday" ? "train" : undefined} onClick={() => g.train(b.id, p)}><b>{q.name}</b><small>{no === "locked" ? `Pitch level ${q.level}` : <><Cost p={{ talent: q.cost }} c={c} /> {span(q.secs * 1000)}</>}</small><u>{c.players[p]}{n > 0 && <em> +{n}</em>}</u></button>; })}</div>}
    {!top && !b.job && f.next && <p className="cb-next"><Up s={14} />{f.next}{d.secs[b.level] > 0 && <span><Clock /> {span(d.secs[b.level] * 1000)}</span>}</p>}
  </section>;
}
function Rubbish({ g, s, id }: { g: Game; s: Shot; id: number }) {
  const { club: c, t } = s, o = c.obstacles.find((k) => k.id === id)!, d = CLEAR[o.type], why = whyNotClear(c, o);
  return <section className="cb-panel" aria-label={d.name}><header><h2>{d.name}</h2><button data-aim="close" onClick={() => g.pick(null)} aria-label="Close"><Cross s={20} /></button></header>
    <p className="cb-gives">Gives {d.talent > 0 && <><Coins.talent s={17} />{num(d.talent)}</>} {d.tickets > 0 && <><Coins.tickets s={17} />{d.tickets}</>}</p>
    <div className="cb-acts">{o.job ? <Act main icon={<Coins.tickets s={24} />} name="Finish now" sub={<Cost p={{ tickets: ticketsFor(o.job, t) }} c={c} />} onClick={() => g.finish(o.id)} /> : <Act main={!why} wob={s.wobble} icon={<Spade />} name={`Clear it, ${span(d.secs * 1000)}`} why={why === "stadium" ? "Outside your land" : why === "builders" ? "Builders busy" : null} sub={<Cost p={{ cash: d.cost }} c={c} />} onClick={() => g.clear(o.id)} />}</div></section>;
}

/* ---------- sheets ---------- */
function Sheet({ g, name, side, children }: { g: Game; name: string; side?: ReactNode; children: ReactNode }) { return <><div className="cb-shade" onPointerDown={(e) => { e.preventDefault(); g.sheet(null); }} /><section className="cb-sheet" role="dialog" aria-label={name}><header><h2>{name}</h2>{side}<button onClick={() => g.sheet(null)} aria-label="Close"><Cross s={22} /></button></header><div className="cb-scroll">{children}</div></section></>; }
function Build({ g, s }: { g: Game; s: Shot }) {
  const { club: c } = s, lv = stadiumLevel(c), kinds = BUILDING_IDS.filter((k) => k !== "stadium"), rank = (k: BuildingId) => { const n = countOf(c, k), m = limitOf(c, k); return m === 0 ? 2 : n >= m ? 1 : 0; };
  return <Sheet g={g} name="Build"><div className="cb-grid">{[...kinds].sort((a, b) => rank(a) - rank(b)).map((k) => {
    const d = BUILDINGS[k], n = countOf(c, k), most = limitOf(c, k), why = whyNotPlace(c, k), opens = d.limit.findIndex((m) => m > n) + 1, shut = n >= most;
    return <button key={k} className="cb-card" data-off={why ? "" : undefined} data-shut={shut || undefined} data-aim={`buy-${k}`} onClick={() => (shut ? g.no(opens ? NEEDS(opens) : "That is all you can have") : g.buy(k))}><Picture g={g} type={k} level={Math.max(1, lv === 1 ? 1 : Math.min(d.cost.length, 1))} /><b>{d.name}</b><small>{shut ? (opens ? NEEDS(opens) : "All built") : <Cost p={priceOf(c, k, 1)} c={c} />}</small>{most > 0 && <u>{n}/{most}</u>}{most === 0 && <i><Lock s={16} /></i>}</button>;
  })}</div></Sheet>;
}
function Goals({ g, s }: { g: Game; s: Shot }) {
  const { club: c } = s, left = GOALS.filter((k) => !c.claimed.includes(k.id)), won = left.filter((k) => k.have(c) >= k.want), next = left.filter((k) => !won.includes(k)).slice(0, 5), [sure, setSure] = useState(false);
  return <Sheet g={g} name="Goals" side={<button onClick={() => g.quiet()} aria-label={s.muted ? "Sound on" : "Sound off"}><Loud off={s.muted} /></button>}>
    <ul className="cb-goals">{[...won, ...next].map((k) => { const have = Math.min(k.want, k.have(c)), done = have >= k.want; return <li key={k.id} data-done={done || undefined}><div><b>{k.name}</b><span className="cb-line"><i style={{ transform: `scaleX(${have / k.want})` }} /></span></div>{done ? <button onClick={() => g.claim(k.id)}><Coins.tickets s={20} />{k.tickets}</button> : <span><Coins.tickets s={20} />{k.tickets}</span>}</li>; })}{!left.length && <li><b>Every goal done</b></li>}</ul>
    {!asset("") && <a className="cb-out" href="/games">All games</a>}
    <div className="cb-test"><span>For testing</span><button onClick={() => g.skip(1)}>Skip 1 hour</button><button onClick={() => g.skip(8)}>Skip 8 hours</button><button onClick={() => (sure ? g.again() : setSure(true))}>{sure ? "Sure? Lose it all" : "Start again"}</button></div>
  </Sheet>;
}
function WhileAway({ g, s }: { g: Game; s: Shot }) {
  const a = s.away!, built = a.done.filter((h): h is Extract<Happening, { what: "built" }> => h.what === "built"), men = a.done.filter((h) => h.what === "trained").length, cleared = a.done.filter((h) => h.what === "cleared").length;
  return <div className="cb-away" role="dialog" aria-label="While you were away"><h2>While you were away</h2><p>{span(a.ms)}</p>
    {a.visit && <div className="cb-visit"><Kit of={FOES[a.visit.foe].kit} /><div><b>{FOES[a.visit.foe].name} {a.visit.stars ? "got in" : "were seen off"}</b><small>{a.visit.stars ? took(a.visit) : <><Coins.tickets s={18} />+1</>}</small></div><button onClick={() => g.watch(a.visit!)}>Watch</button></div>}
    {built.length > 0 && <ul>{built.slice(0, 6).map((h) => <li key={`${h.id}-${h.level}`}><Picture g={g} type={h.type} level={h.level} /><b>{BUILDINGS[h.type].name}</b><small>{h.level === 1 ? "Open" : `Level ${h.level}`}</small></li>)}</ul>}
    {men > 0 && <p>{men} {men === 1 ? "player" : "players"} ready</p>}{cleared > 0 && <p>{cleared} cleared</p>}
    <div className="cb-haul">{a.cash > 0 && <span><Coins.cash s={34} />{num(a.cash)}</span>}{a.talent > 0 && <span><Coins.talent s={34} />{num(a.talent)}</span>}</div>
    <button className="cb-go" onClick={() => g.collectAll()}>{a.cash + a.talent > 0 ? "Collect it all" : "Carry on"}</button></div>;
}
/* ---------- away days ---------- */
/** 1,482,300 as 1.48M, never rounded up to more than there is. */
const big = (n: number) => `${(Math.floor(n / 1e4) / 100).toFixed(2)}M`;
const RULES = ["Half the ground", "The stadium", "Everything"];
const Stars = ({ n, s = 22 }: { n: number; s?: number }) => <span className="cb-stars" aria-label={`${n} of 3 stars`}>{[1, 2, 3].map((k) => <Star key={k} s={s} on={n >= k} />)}</span>;
const Kit = ({ of }: { of: [string, string] }) => <svg className="cb-kit" width="46" height="46" viewBox="0 0 46 46" aria-hidden><path d="M15 5 3 12l5 10 5-3v22h20V19l5 3 5-10-12-7c-2 4-14 4-16 0Z" fill={of[0]} stroke={of[1]} strokeWidth="2.500" strokeLinejoin="round" /></svg>;
/** Who to visit. A whole page, not a sheet: the counters stay on top. */
function Attack({ g, s }: { g: Game; s: Shot }) {
  const { club: c, t } = s, open = openFoes(c), next = FOES.findIndex((_, i) => i < open && (c.stars[i] ?? 0) < 3), tired = c.resting.reduce((n, r) => n + r.n, 0), back = Math.max(0, ...c.resting.map((r) => r.end - t));
  return <section className="cb-page" role="dialog" aria-label="Attack"><header><h2>Attack</h2><button onClick={() => g.sheet(null)} aria-label="Close"><Cross s={22} /></button></header>
    {c.visits.length > 0 && <ul className="cb-came"><h3>They came to you</h3>{c.visits.slice(0, 2).map((v) => <li key={v.at}><div><b>{FOES[v.foe].name}</b><small>{took(v)}</small></div><button onClick={() => g.watch(v)}>Watch</button>{c.owed[v.foe] && <button data-main onClick={() => g.visit(v.foe)}>Revenge</button>}</li>)}</ul>}
    <ul className="cb-rules">{RULES.map((r) => <li key={r}><Star s={20} />{r}</li>)}</ul>
    <ul className="cb-foes">{FOES.map((f, i) => { const n = c.stars[i] ?? 0, shut = i >= open; return <li key={f.name} data-shut={shut || undefined}><Kit of={f.kit} /><div><b>{f.name}</b>{shut ? <small>Win a star at {FOES[i - 1].name}</small> : <small><Coins.cash s={17} />{num(pot(c, i, f.ground.cash, t))} <Coins.talent s={17} />{num(pot(c, i, f.ground.talent, t))}</small>}</div><Stars n={n} />{shut ? <i><Lock s={20} /></i> : <button data-aim={i === next ? "visit" : undefined} data-main={i === next || undefined} onClick={() => g.visit(i)}>Go</button>}</li>; })}</ul>
    <footer>{PLAYER_IDS.filter((p) => c.players[p] > 0).map((p) => <span key={p}><b>{c.players[p]}</b> {PLAYERS[p].name}{c.players[p] > 1 && "s"}</span>)}{tired > 0 && <span className="cb-tired"><b>{tired}</b> resting, {span(back)}</span>}{squadSize(c) === 0 && <span>No players yet. Sign some at the training pitch</span>}</footer></section>;
}
/** Over somebody else's ground: the three things worth a star, the clock, and your men. */
function AwayDay({ g, s }: { g: Game; s: Shot }) {
  const d = s.trip!, f = FOES[d.foe], w = d.score, won = [w.half, w.stadium, w.all], [sure, setSure] = useState(false), left = Math.ceil(d.left); if (d.phase === "end") return d.watch ? <Seen g={g} s={s} /> : <FullTime g={g} s={s} />;
  return <>
    <header className="cb-day"><div><button onClick={() => (d.watch || d.phase === "look" || sure ? g.whistle() : setSure(true))}>{d.watch ? "Skip" : d.phase === "look" ? "Leave" : sure ? "Sure?" : "End"}</button><b>{f.name}{d.watch && " at yours"}</b><time data-low={left <= 30 || undefined}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</time></div>
      <ul>{RULES.map((r, i) => <li key={r} data-won={won[i] || undefined}><Star s={19} on={won[i]} />{r}{i !== 1 && !won[i] && <i style={{ transform: `scaleX(${Math.min(1, i ? w.part : w.part * 2)})` }} />}</li>)}</ul></header>
    <div className="cb-take"><span data-take="cash"><Coins.cash s={24} /><Count n={d.watch ? w.cash : pot(s.club, d.foe, w.cash, s.t)} /></span><span data-take="talent"><Coins.talent s={24} /><Count n={d.watch ? w.talent : pot(s.club, d.foe, w.talent, s.t)} /></span></div>
    {s.lit && s.lit.which >= 0 && <div className="cb-lit" key={s.lit.n} data-which={s.lit.which} aria-live="polite"><Star s={150} /><b>{RULES[s.lit.which]}</b></div>}
    <nav className="cb-bench" data-watch={d.watch ? "" : undefined}>{!d.watch && PLAYER_IDS.map((p) => <button key={p} data-on={d.pick === p && d.bench[p] > 0 || undefined} data-off={!d.bench[p] || undefined} onClick={() => g.choose(p)}><b>{PLAYERS[p].name}</b><small>{KICKS[p].how}</small><u>{d.bench[p]}</u></button>)}<button className="cb-fast" aria-pressed={d.fast} data-on={d.fast || undefined} onClick={() => g.hurry()} aria-label="Twice as fast"><b>2x</b></button></nav>
  </>;
}
function FullTime({ g, s }: { g: Game; s: Shot }) {
  const d = s.trip!, k = d.got!, w = k.score, won = [w.half, w.stadium, w.all], opens = (s.club.stars[d.foe] ?? 0) > 0 && k.best === w.stars && k.tickets === w.stars && w.stars > 0 ? FOES[d.foe + 1] : undefined;
  return <div className="cb-full" role="dialog" aria-label="Full time">
    <header><small>{FOES[d.foe].name}</small><h2>{w.stars === 3 ? "Shut the lot" : w.stars ? "Good day out" : "Not today"}</h2></header>
    <ul>{RULES.map((r, i) => <li key={r} data-won={won[i] || undefined} style={{ "--wait": `${0.4 + i * 0.62}s` } as CSSProperties}><em><Star s={i === 1 ? 104 : 84} on={false} /><i><Star s={i === 1 ? 104 : 84} /></i></em><b>{r}</b></li>)}</ul>
    <footer><div className="cb-haul">{k.cash > 0 && <span><Coins.cash s={30} /><RunUp n={k.cash} /></span>}{k.talent > 0 && <span><Coins.talent s={30} /><RunUp n={k.talent} /></span>}{k.tickets > 0 && <span><Coins.tickets s={30} />{k.tickets}</span>}{k.cash + k.talent + k.tickets === 0 && <span>Nothing this time</span>}</div>
    {k.full ? <p>No room for more cash</p> : opens && <p>Next: {opens.name}</p>}
    <button className="cb-go" onClick={() => g.back()}>Home</button></footer></div>;
}
/** What somebody else's visit came to. */
const took = (v: Visit) => (v.stars ? <>{v.cash > 0 && <><Coins.cash s={18} />-{num(v.cash)} </>}{v.talent > 0 && <><Coins.talent s={18} />-{num(v.talent)}</>}{v.cash + v.talent === 0 && "Took nothing"}</> : <>Seen off <Coins.tickets s={18} />+1</>);
function Seen({ g, s }: { g: Game; s: Shot }) {
  const v = s.trip!.watch!, able = squadSize(s.club) > 0;
  return <div className="cb-full" role="dialog" aria-label="How it went"><header><small>{FOES[v.foe].name}</small><h2>{v.stars ? "They got in" : "Seen off"}</h2></header><ul />
    <footer><div className="cb-haul"><span>{took(v)}</span></div>{v.stars === 0 ? <p>{v.beaten} walked home early</p> : s.club.owed[v.foe] && <p>Go back and their till is full</p>}
      <div className="cb-two">{s.club.owed[v.foe] && able && <button className="cb-go" onClick={() => { g.back(); g.visit(v.foe); }}>Revenge</button>}<button className="cb-go" data-plain={(s.club.owed[v.foe] && able) || undefined} onClick={() => g.back()}>Home</button></div></footer></div>;
}
const RunUp = ({ n }: { n: number }) => { const [v, set] = useState(0); useEffect(() => { const k = window.setTimeout(() => set(n), 500); return () => clearTimeout(k); }, [n]); return <Count n={v} />; };
/** The stadium has gone up: the one big moment. */
function Party({ g, level }: { g: Game; level: number }) {
  const at = (k: BuildingId, l: number) => BUILDINGS[k].limit[l - 1], fresh = BUILDING_IDS.filter((k) => at(k, level) > 0 && at(k, level - 1) === 0), more = BUILDING_IDS.filter((k) => at(k, level) > at(k, level - 1)), land = OPEN[level - 1] > OPEN[level - 2], list = (fresh.length ? fresh : more).slice(0, 4).map((k) => BUILDINGS[k].name.toLowerCase());
  return <button className="cb-party" onClick={() => g.shut()}><small>Stadium level {level}</small><b>{STADIUM_NAMES[level - 1]}</b><span>{[...(land ? ["New land"] : []), ...(fresh.length || !land ? [fresh.length ? list.join(", ") : `More to build: ${list.join(", ")}`] : [])].join(", ")}</span></button>;
}
