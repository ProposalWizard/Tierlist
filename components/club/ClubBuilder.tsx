"use client";
/**
 * KNOWITBALL STADIUM ROYALE. What sits over the land: two counters, two big buttons, and whatever you have just tapped.
 * It only shows what game.ts says and passes taps on. Nothing here (or below it) may import from next/*:
 * the game also runs as a plain folder (tools/club/page.mjs).
 */
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { BAG, BUILDINGS, BUILDING_IDS, CAPTAIN, CLEAR, CLUB_KITS, CUPS, DIVISIONS, KICKS, LANDS, PLAYERS, PLAYER_IDS, STADIUM_NAMES, STADIUM_WANTS, type BuildingId, type Coin, type Price } from "../../lib/club/data";
import { GOALS, ready } from "../../lib/club/goals";
import { bagHolds, captainLevel, climb, divisionOf, gate, hasMatches, matchReady, visitors, whyNotCaptain, boostOf, buildersOf, openFoes, pot, byId, countOf, holds, hourly, limitOf, priceOf, squadRoom, squadSize, standing, stadiumLevel, ticketsFor, waiting, wallLevel, whyNotClear, whyNotDrill, pitchLevel, whyNotLand, nextLand, whyNotPlace, whyNotTrain, whyNotUpgrade, type Building, type Club, type Happening, type No, type Visit } from "../../lib/club/rules";
import { LAND, type CreateClubView } from "../../lib/club/view-api";
import { FOES } from "../../lib/club/foes";
import { bubble, Game, PLAN, SAY, signs, type Shot } from "./game";
import { Arrows, Boot, Bricks, Coins, Clock, Cross, Finger, Hat, Loud, Lock, Spade, Star, Tick, Trophy, Up } from "./icons";
import { asset } from "./asset";
import Football from "./pitch/Football";
import { drill, drillCost, main, mine, theirs, TOP_WORK, topWork, trained, type Footballer } from "../../lib/club/pitch/teams";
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
function Picture({ g, type, level, kit }: { g: Game; type: BuildingId; level: number; kit?: [string, string] }) { const [src, set] = useState(""); useEffect(() => { let on = true; void g.picture(type, level, kit)?.then((s) => on && set(s)); return () => { on = false; }; }, [g, type, level, kit]); return src ? <img src={src} alt="" draggable={false} /> : <i className="cb-nopic" />; }

/** Your badge: a shield in your colours with your letter on it. */
function Badge({ c, s = 46 }: { c: Club; s?: number }) { const [a, b] = CLUB_KITS[c.kit] ?? CLUB_KITS[0]; return <svg width={s} height={s * 1.12} viewBox="0 0 50 56" aria-hidden><path d="M25 2 47 8v22c0 12-9 19-22 24C12 49 3 42 3 30V8Z" fill={a} stroke="#f4f7ff" strokeWidth="3" /><path d="M25 5v45C14 45 6 39 6 30V10.300Z" fill="#fff" opacity=".13" /><text x="25" y="38" textAnchor="middle" fontFamily="CbSofia, sans-serif" fontWeight="900" fontSize="31" fill={b}>{c.name[0].toUpperCase()}</text></svg>; }
const Cup = ({ s = 20 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden><path d="M6.500 3h11v6.500a5.500 5.500 0 0 1-11 0Z" fill="#ffc531" /><path d="M6.500 5H3.500c0 3.500 1.200 5.500 4 5.800M17.500 5h3c0 3.500-1.200 5.500-4 5.800" fill="none" stroke="#ffc531" strokeWidth="2" /><path d="M10.800 14.500h2.400v3.500h-2.400ZM7.500 18h9v3h-9Z" fill="#c98a12" /><path d="M8.500 4.500h2v5.500c-1.300-.6-2-1.700-2-3.300Z" fill="#fff" opacity=".55" /></svg>;
const Lamp = ({ s = 26 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden><path d="M4 3h16v7H4Z" fill="currentColor" /><path d="M7 6.500h.1M12 6.500h.1M17 6.500h.1" stroke="#ffe9a0" strokeWidth="3.600" strokeLinecap="round" /><path d="M12 10v11M8 21h8" stroke="currentColor" strokeWidth="2.600" /></svg>;
const Bar = ({ k, kind }: { k: number; kind?: string }) => <span className="cb-fill" data-kind={kind}><i style={{ transform: `scaleX(${Math.max(0.015, Math.min(1, k))})` }} /></span>;
/** What stands between you and a bigger stadium: things built, and the money. */
function grow(c: Club) { const l = stadiumLevel(c), b = c.buildings.find((k) => k.type === "stadium")!, most = l >= BUILDINGS.stadium.cost.length; if (most) return null; const wants = STADIUM_WANTS[l] ? Math.min(1, standing(c) / STADIUM_WANTS[l]) : 1, cash = Math.min(1, c.cash / BUILDINGS.stadium.cost[l]); return { b, level: l + 1, k: (wants + cash) / 2, now: wants >= 1 && cash >= 1, short: wants < 1 ? "Build more to grow" : "Save up to grow" }; }

function Over({ g }: { g: Game }) {
  const s = useSyncExternalStore(g.subscribe, g.get, g.get), { club: c } = s, builders = buildersOf(c); if (!s.up) return <div className="cb-load" role="status"><div><small>Knowitball</small><b>Stadium Royale</b>{s.broke ? <button className="cb-go" onClick={() => location.reload()}>Try again</button> : <span>Mowing the pitch</span>}</div></div>;
  const b = s.sel === null ? undefined : byId(c, s.sel), o = s.sel === null ? undefined : c.obstacles.find((k) => k.id === s.sel), won = ready(c).length, busy = s.placing || s.sheet || s.away || s.match || s.won, d = divisionOf(c.cups), risen = !s.lesson && !busy && !s.party && d > c.rose, bigger = grow(c);
  const hand = s.lesson && <div className="cb-hand" ref={(el) => { g.hand = el; }}><div><Finger /><b>{s.trip ? "Tap to send them on" : s.lesson.id === "stadium" && c.cash < BUILDINGS.stadium.cost[1] ? `Save up ${BUILDINGS.stadium.cost[1]}` : s.lesson.say}</b></div></div>, toast = s.toast && <p className="cb-toast" role="status" key={s.toast.n}>{s.toast.text}</p>;
  if (s.pitch) return <Football key={s.pitch.fix.seed} fix={s.pitch.fix} done={(a, b) => g.played(a, b)} leave={() => g.leave()} />;
  if (s.match) return <Matchday g={g} s={s} />;
  if (s.trip) return <><AwayDay g={g} s={s} />{hand}{toast}</>;
  return <>
    <Signs g={g} s={s} />
    {!busy && <div className="cb-dim" />}
    {s.sheet === "attack" && <Attack g={g} s={s} />}{s.sheet === "club" && <MyClub g={g} s={s} />}{s.sheet === "build" && <Build g={g} s={s} />}
    {s.sheet === "five" && <Five g={g} s={s} />}{s.sheet === "land" && <Plots g={g} c={c} />}
    <header className="cb-top">
      {(["cash", "talent"] as Coin[]).map((k) => { const I = Coins[k], most = holds(c, k); return <div key={k} className="cb-bar" data-count={k} data-kind={k} data-full={c[k] >= most || undefined} aria-label={`${k} ${num(c[k])} of ${num(most)}`}><i style={{ transform: `scaleX(${Math.min(1, c[k] / most)})` }} /><I s={24} /><b>{c[k] >= 1e6 ? big(c[k]) : <Count n={c[k]} />}</b>{c[k] < 1e4 && <small>of {short(most)}</small>}</div>; })}
      <div className="cb-chip" aria-label={`${c.tickets} gold tickets`}><Coins.tickets s={21} /><b>{c.tickets}</b></div>
      <div className="cb-chip" data-busy={!builders.free || undefined} aria-label={`${builders.free} of ${builders.total} builders free`}><Hat s={21} /><b>{builders.free}/{builders.total}</b></div>
    </header>
    {s.party && <Party g={g} level={s.party.level} key={s.party.n} />}
    {!busy && <div className="cb-me"><button onClick={() => g.sheet("club")} aria-label="Your club"><Badge c={c} /><span><b>{c.name}</b><small><Cup s={17} />{c.cups}<Bar k={climb(c.cups)} kind="gold" /></small></span></button>
      <button className="cb-goal" onClick={() => g.sheet("goals")} aria-label="Goals"><Trophy s={26} />{won > 0 && <u>{won}</u>}</button></div>}
    {s.placing ? <Placing g={g} s={s} /> : b ? <Panel g={g} s={s} b={b} /> : o ? <Rubbish g={g} s={s} id={o.id} /> : !busy && <div className="cb-foot">
      {!s.lesson && <div className="cb-soon">
        {bigger && <button className="cb-nextup" onClick={() => g.pick(bigger.b.id)}><Picture g={g} type="stadium" level={bigger.level} /><span><small>{bigger.b.job ? "Going up" : bigger.now ? "Ready to build" : bigger.short}</small><b>{STADIUM_NAMES[bigger.level - 1]}</b><Bar k={bigger.b.job ? (s.t - bigger.b.job.start) / (bigger.b.job.end - bigger.b.job.start) : bigger.k} /></span></button>}
        {hasMatches(c) && <button className="cb-match" data-on={matchReady(c, s.t) || undefined} onClick={() => (matchReady(c, s.t) ? g.kickOff() : g.no(`Next match in ${span(c.match.next - s.t)}`))}><Lamp /><b>{matchReady(c, s.t) ? "Kick off" : span(c.match.next - s.t)}</b><small>Home match</small></button>}
      </div>}
      <nav className="cb-dock"><button className="cb-big" data-kind="attack" data-aim="attack" onClick={() => g.sheet("attack")}><Boot s={30} />Attack</button><button className="cb-big" data-aim="build" onClick={() => g.sheet("build")}><Bricks s={28} />Build</button></nav></div>}
    {risen && <Risen g={g} c={c} d={d} />}{s.won && <Opened g={g} s={s} />}
    {s.sheet === "goals" && <Goals g={g} s={s} />}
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
    {nextLand(c) && !s.lesson && !s.placing && !s.match && <div className="cb-sign" ref={(el) => { if (el) g.tags.set("land", el); else g.tags.delete("land"); }}><button className="cb-sale" data-on={!whyNotLand(c) || undefined} onClick={() => g.sheet("land")} aria-label="Land for sale"><b>For sale</b></button></div>}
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
    <div className="cb-face" data-group={d.group}><Picture g={g} type={b.type} level={Math.max(1, top || b.type === "wall" ? b.level : b.level + 1)} kit={b.type === "stadium" ? g.kit : undefined} />{!top && b.level > 0 && <small>Level {b.level + 1}</small>}</div><header><h2>{d.name}</h2>{b.level > 0 && <span>Level {b.level}</span>}<button data-aim="close" onClick={() => g.pick(null)} aria-label="Close"><Cross s={20} /></button></header>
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
    {b.type === "training" && b.level > 0 && <button className="cb-go cb-tofive" onClick={() => g.sheet("five")}>Train your five</button>}
    {!top && !b.job && f.next && <p className="cb-next"><Up s={14} />{f.next}{d.secs[b.level] > 0 && <span><Clock /> {span(d.secs[b.level] * 1000)}</span>}</p>}
  </section>;
}
function Rubbish({ g, s, id }: { g: Game; s: Shot; id: number }) {
  const { club: c, t } = s, o = c.obstacles.find((k) => k.id === id)!, d = CLEAR[o.type], why = whyNotClear(c, o);
  return <section className="cb-panel" aria-label={d.name}><header><h2>{d.name}</h2><button data-aim="close" onClick={() => g.pick(null)} aria-label="Close"><Cross s={20} /></button></header>
    <p className="cb-gives">Gives {d.talent > 0 && <><Coins.talent s={17} />{num(d.talent)}</>} {d.tickets > 0 && <><Coins.tickets s={17} />{d.tickets}</>}</p>
    <div className="cb-acts">{o.job ? <Act main icon={<Coins.tickets s={24} />} name="Finish now" sub={<Cost p={{ tickets: ticketsFor(o.job, t) }} c={c} />} onClick={() => g.finish(o.id)} /> : why === "land" ? <Act main icon={<ForSale s={26} />} name="Buy more land" sub="It is outside yours" onClick={() => g.sheet("land")} /> : <Act main={!why} wob={s.wobble} icon={<Spade />} name={`Clear it, ${span(d.secs * 1000)}`} why={why === "builders" ? "Builders busy" : null} sub={<Cost p={{ cash: d.cost }} c={c} />} onClick={() => g.clear(o.id)} />}</div></section>;
}

/** The board at the edge of your land, and what is behind it. */
const ForSale = ({ s = 40 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden><path d="M9 4v34" stroke="#5a3a22" strokeWidth="4" strokeLinecap="round" /><path d="M9 7h28v17H9Z" fill="#c9281c" /><path d="M9 7h28v5H9Z" fill="#e6503f" /><path d="M14 16h18M14 20h12" stroke="#fff4dc" strokeWidth="2.600" /></svg>;
/** Your land from above: what is yours, and the strip you would get. */
const Plot = ({ c }: { c: Club }) => { const n = nextLand(c), w = LANDS[c.land].wide, k = (v: number) => (v / LAND) * 60, sq = (v: number) => ({ x: 32 - k(v) / 2, y: 32 - k(v) / 2, width: k(v), height: k(v) }); return <svg className="cb-plot" viewBox="0 0 64 64" aria-hidden><rect x="1" y="1" width="62" height="62" rx="2" fill="#a8743f" />{n && <rect {...sq(n.wide)} fill="#ffdc70" stroke="#a01c12" strokeWidth="1.600" strokeDasharray="4 2.500" />}<rect {...sq(w)} fill="#2f8f4c" stroke="#f5e9cd" strokeWidth="1.200" /></svg>; };
function LandCard({ g, c }: { g: Game; c: Club }) {
  const n = nextLand(c), why = whyNotLand(c); if (!n) return null;
  return <button className="cb-land" data-on={!why || undefined} data-aim="land" onClick={() => g.grow()}><Plot c={c} /><span><small>{why === "stadium" ? `Needs stadium level ${n.needs}` : "Land for sale"}</small><b>{n.name}</b><Bar k={why === "stadium" ? (stadiumLevel(c) - 1) / (n.needs - 1) : Math.min(1, c.cash / n.cost)} /></span><i>{why === "stadium" ? <Lock s={26} /> : <><Cost p={{ cash: n.cost }} c={c} /><em>Buy</em></>}</i></button>;
}
function Plots({ g, c }: { g: Game; c: Club }) { return <section className="cb-panel cb-plots" aria-label="Land for sale"><header><h2>More room</h2><button onClick={() => g.sheet(null)} aria-label="Close"><Cross s={20} /></button></header><LandCard g={g} c={c} /></section>; }

/* ---------- sheets ---------- */
function Sheet({ g, name, side, children }: { g: Game; name: string; side?: ReactNode; children: ReactNode }) { return <><div className="cb-shade" onClick={() => g.sheet(null)} /><section className="cb-sheet" role="dialog" aria-label={name}><header><h2>{name}</h2>{side}<button onClick={() => g.sheet(null)} aria-label="Close"><Cross s={22} /></button></header><div className="cb-scroll">{children}</div></section></>; }
function Build({ g, s }: { g: Game; s: Shot }) {
  const { club: c } = s, lv = stadiumLevel(c), kinds = BUILDING_IDS.filter((k) => k !== "stadium"), rank = (k: BuildingId) => { const n = countOf(c, k), m = limitOf(c, k); return m === 0 ? 2 : n >= m ? 1 : 0; };
  const free = buildersOf(c).free; return <section className="cb-page" role="dialog" aria-label="Build"><header><h2>Build</h2><span className="cb-free" data-none={!free || undefined}><Hat s={22} />{free ? `${free} free` : "All busy"}</span><button onClick={() => g.sheet(null)} aria-label="Close"><Cross s={22} /></button></header><div className="cb-scroll"><LandCard g={g} c={c} /><div className="cb-grid">{[...kinds].sort((a, b) => rank(a) - rank(b)).map((k) => {
    const d = BUILDINGS[k], n = countOf(c, k), most = limitOf(c, k), why = whyNotPlace(c, k), opens = d.limit.findIndex((m) => m > n) + 1, shut = n >= most;
    return <button key={k} className="cb-card" data-group={d.group} data-off={why ? "" : undefined} data-shut={shut || undefined} data-new={most === 0 || undefined} data-aim={`buy-${k}`} onClick={() => (shut ? g.no(opens ? NEEDS(opens) : "That is all you can have") : g.buy(k))}><Picture g={g} type={k} level={k === "wall" ? wallLevel(c) : 1} /><b>{d.name}</b><small>{shut ? (opens ? NEEDS(opens) : "All built") : <Cost p={priceOf(c, k, 1)} c={c} />}</small>{most > 0 && <u>{n}/{most}</u>}{most === 0 && <i><Lock s={16} /></i>}</button>;
  })}</div></div></section>;
}
/** Your club: name, colours, and the ladder you are climbing. */
function MyClub({ g, s }: { g: Game; s: Shot }) {
  const { club: c } = s, d = divisionOf(c.cups), [name, set] = useState(c.name), list = useRef<HTMLUListElement>(null); useEffect(() => { list.current?.querySelector("[data-on]")?.scrollIntoView({ block: "center" }); }, []); const keep = () => { if (name.trim() && name !== c.name) g.name(name); else set(c.name); };
  return <section className="cb-page" role="dialog" aria-label="Your club"><header><h2>Your club</h2><button onClick={() => g.sheet(null)} aria-label="Close"><Cross s={22} /></button></header>
    <div className="cb-idcard"><Badge c={c} s={86} /><div><input value={name} maxLength={18} aria-label="Club name" onChange={(e) => set(e.target.value)} onBlur={keep} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} /><p>{c.match.won} home {c.match.won === 1 ? "win" : "wins"}, {Object.values(c.stars).reduce((n, k) => n + k, 0)} stars away</p></div></div>
    <div className="cb-kits">{CLUB_KITS.map(([a, b], i) => <button key={a} data-on={i === c.kit || undefined} onClick={() => g.wear(i)} aria-label={`Colours ${i + 1}`} style={{ background: `linear-gradient(135deg, ${a} 58%, ${b} 58%)` }} />)}</div>
    <ul className="cb-ladder" ref={list}>{DIVISIONS.map((v, i) => i).reverse().map((i) => <li key={i} data-on={i === d || undefined} data-done={i < d || undefined}><Shield n={i} s={44} /><b>{DIVISIONS[i].name}</b>{i === d && <Bar k={climb(c.cups)} kind="gold" />}{i < d && <Tick s={22} />}{i > d && <Lock s={20} />}</li>)}</ul></section>;
}
const METAL = ["#8a6a4a", "#a5785a", "#b98a5c", "#9aa7b5", "#b9c6d4", "#d9e2ea", "#e0a92c", "#ffc531", "#6fd3ff", "#f0593a"];
/** A division's shield: a better metal each time, and more bars on it. */
const Shield = ({ n, s = 44 }: { n: number; s?: number }) => <svg width={s} height={s * 1.1} viewBox="0 0 44 48" aria-hidden><path d="M22 2 41 8v18c0 11-8 16-19 20C11 42 3 37 3 26V8Z" fill={METAL[n]} stroke="#0a1020" strokeWidth="2" /><path d="M22 6v36C13 38.500 7 34 7 26V11Z" fill="#fff" opacity=".28" />{Array.from({ length: 1 + (n % 3) }, (_, i) => <path key={i} d={`M12 ${20 + i * 6}l10 5 10-5`} fill="none" stroke="#0a1020" strokeWidth="3.200" />)}{n > 5 && <path d="m22 8 2 4 4.500.600-3.300 3.100.8 4.400-4-2.100-4 2.100.8-4.400-3.300-3.100 4.500-.600Z" fill="#0a1020" />}</svg>;
const Got = ({ won }: { won: { cash: number; talent: number; tickets: number } }) => <div className="cb-haul">{won.cash > 0 && <span><Coins.cash s={34} /><RunUp n={won.cash} /></span>}{won.talent > 0 && <span><Coins.talent s={34} /><RunUp n={won.talent} /></span>}{won.tickets > 0 && <span><Coins.tickets s={34} />+{won.tickets}</span>}</div>;
function Risen({ g, c, d }: { g: Game; c: Club; d: number }) { return <div className="cb-moment" role="dialog" aria-label="Promoted"><small>{c.name} are up</small><h2>{DIVISIONS[d].name}</h2><Shield n={d} s={150} /><button className="cb-big" onClick={() => g.open("rise")}><Coins.tickets s={28} />Collect</button></div>; }
function Opened({ g, s }: { g: Game; s: Shot }) { return <div className="cb-moment" role="dialog" aria-label="What was inside"><small>{s.won!.why === "bag" ? "In the kit bag" : "Promotion bonus"}</small>{s.won!.why === "bag" ? <Sack s={170} open /> : <Shield n={divisionOf(s.club.cups)} s={150} />}<Got won={s.won!.won} /><button className="cb-big" onClick={() => g.take()}>Nice</button></div>; }
const Sack = ({ s = 54, open }: { s?: number; open?: boolean }) => <svg width={s} height={s * 0.8} viewBox="0 0 60 48" aria-hidden><path d="M20 15c0-12 20-12 20 0" fill="none" stroke="#ffc531" strokeWidth="3.500" /><path d="M5 18h50l3 20c.5 4-2 7-6 7H8c-4 0-6.500-3-6-7Z" fill="#1f63d6" /><path d="M5 18h50l1 7H4Z" fill={open ? "#ffe9a0" : "#174ca8"} /><path d="M10 28h40v11H10Z" fill="#fff" opacity=".16" />{open && <path d="M12 18 7 2M30 16V0M48 18l5-16" stroke="#ffe9a0" strokeWidth="3" />}<path d="m30 27 1.900 3.900 4.300.600-3.100 3 .7 4.300-3.800-2-3.800 2 .7-4.300-3.100-3 4.300-.600Z" fill="#ffc531" /></svg>;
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
const RULES = ["Half the ground", "Break in", "Beat their team"], CAME = ["Half the ground", "The stadium", "Everything"];
const Stars = ({ n, s = 22 }: { n: number; s?: number }) => <span className="cb-stars" aria-label={`${n} of 3 stars`}>{[1, 2, 3].map((k) => <Star key={k} s={s} on={n >= k} />)}</span>;
const Kit = ({ of }: { of: [string, string] }) => <svg className="cb-kit" width="46" height="46" viewBox="0 0 46 46" aria-hidden><path d="M15 5 3 12l5 10 5-3v22h20V19l5 3 5-10-12-7c-2 4-14 4-16 0Z" fill={of[0]} stroke={of[1]} strokeWidth="2.500" strokeLinejoin="round" /></svg>;
/** Who to visit. A whole page, not a sheet: the counters stay on top. */
function Attack({ g, s }: { g: Game; s: Shot }) {
  const { club: c, t } = s, open = openFoes(c), found = FOES.findIndex((_, i) => i < open && (c.stars[i] ?? 0) < 3), next = found < 0 ? open - 1 : found, f = FOES[next], had = c.stars[next] ?? 0, tired = c.resting.reduce((n, r) => n + r.n, 0), cap = captainLevel(c), no = whyNotCaptain(c), home = f.ground.buildings.find((b) => b.type === "stadium")!, bagOn = t >= c.bag.from, bagFull = c.bag.stars >= BAG.stars, can = squadSize(c) < squadRoom(c);
  return <section className="cb-page" role="dialog" aria-label="Attack"><header><h2>Attack</h2><button onClick={() => g.sheet(null)} aria-label="Close"><Cross s={22} /></button></header><div className="cb-scroll cb-flush">
    <div className="cb-hero" data-land={f.land}><Picture g={g} type="stadium" level={home.level} kit={f.kit} /><div><small>Next up</small><b>{f.name}</b><Stars n={had} s={30} /></div>
      <ul><li><Coins.cash s={20} />{num(pot(c, next, f.ground.cash, t))}</li><li><Coins.talent s={20} />{num(pot(c, next, f.ground.talent, t))}</li><li><Cup s={20} />{had < 3 ? (3 - had) * CUPS.fresh(next) : CUPS.again * 3}</li></ul>
      <button className="cb-big" data-kind="attack" data-aim="visit" onClick={() => g.visit(next)}><Boot s={28} />Go</button></div>
    <div className="cb-squad"><div><b>{squadSize(c)}{squadRoom(c) > 0 && <small>/{squadRoom(c)}</small>}</b><span>{PLAYER_IDS.filter((p) => c.players[p] > 0).map((p) => `${c.players[p]} ${PLAYERS[p].name}${c.players[p] > 1 ? "s" : ""}`).join(", ") || "Nobody signed yet"}{tired > 0 && <em>{tired} getting their breath back</em>}</span></div>{squadRoom(c) > 0 && <button data-main={can || undefined} onClick={() => g.fill()}>{can ? "Fill squad" : "Full"}</button>}</div>
    {cap > 0 ? <div className="cb-squad" data-cap><Armband s={46} /><div><b>Captain</b><span>Level {cap}{c.captain.end > t && <em>Back in {span(c.captain.end - t)}</em>}</span></div><button data-main={!no || undefined} onClick={() => g.promote()}>{no === "top" ? "Top level" : no === "stadium" ? <>Needs<br />stadium {cap + 1}</> : <Cost p={{ talent: CAPTAIN.cost[cap] }} c={c} />}</button></div> : <div className="cb-squad" data-shut><Armband s={46} /><div><b>Captain</b><span>Joins at stadium 2</span></div><i><Lock s={20} /></i></div>}
    <div className="cb-squad"><Kit of={g.kit} /><div><b>Your five</b><span>They play once you break in</span></div><button data-main onClick={() => g.sheet("five")}>Train</button></div>
    <button className="cb-bag" data-full={bagFull || undefined} onClick={() => (bagFull ? g.open("bag") : g.no(bagOn ? "Win stars to fill it" : `The next bag starts in ${span(c.bag.from - t)}`))}><Sack /><span><b>{bagFull ? "Open the kit bag" : "Kit bag"}</b><span className="cb-stars">{Array.from({ length: BAG.stars }, (_, i) => <Star key={i} s={24} on={i < c.bag.stars} />)}</span></span>{!bagOn && <small>{span(c.bag.from - t)}</small>}</button>
    {c.visits.length > 0 && <ul className="cb-came"><h3>They came to you</h3>{c.visits.slice(0, 2).map((v) => <li key={v.at}><div><b>{FOES[v.foe].name}</b><small>{took(v)}</small></div><button onClick={() => g.watch(v)}>Watch</button>{c.owed[v.foe] && <button data-main onClick={() => g.visit(v.foe)}>Revenge</button>}</li>)}</ul>}
    <ul className="cb-foes">{FOES.map((f, i) => { const n = c.stars[i] ?? 0, shut = i >= open; return <li key={f.name} data-shut={shut || undefined}><Kit of={f.kit} /><div><b>{f.name}</b>{shut ? <small>Win a star at {FOES[i - 1].name}</small> : <small><Coins.cash s={17} />{num(pot(c, i, f.ground.cash, t))} <Coins.talent s={17} />{num(pot(c, i, f.ground.talent, t))}</small>}</div><Stars n={n} />{shut ? <i><Lock s={20} /></i> : <button onClick={() => g.visit(i)}>Go</button>}</li>; })}</ul></div></section>;
}
const Armband = ({ s = 40 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden><path d="M5 10c9-4 21-4 30 0v20c-9 4-21 4-30 0Z" fill="#ffc531" /><path d="M5 10c9-4 21-4 30 0v4c-9-4-21-4-30 0Z" fill="#fff" opacity=".45" /><text x="20" y="29" textAnchor="middle" fontFamily="CbSofia, sans-serif" fontWeight="900" fontSize="22" fill="#0a1020">C</text></svg>;
/** A home match: the score, the clock, and a ring that closes on the ball. */
function Matchday({ g, s }: { g: Game; s: Shot }) {
  const m = s.match!, f = FOES[m.foe], c = s.club, min = Math.min(90, Math.floor((m.at / PLAN.end) * 90)), won = m.won;
  return <div className="cb-night" onPointerDown={(e) => { if (won) return; e.preventDefault(); g.strike(); }}>
    <header><div><Badge c={c} s={38} /><b>{c.name}</b></div><strong>{m.mine}<i />{m.theirs}</strong><div><b>{f.name}</b><Kit of={f.kit} /></div><time>{won ? "Full time" : `${min}'`}</time></header>
    {m.ring && <div className="cb-sign" ref={(el) => { if (el) g.tags.set("ring", el); else g.tags.delete("ring"); }} key={m.ring.n}><div className="cb-ring"><i style={{ animationDuration: `${PLAN.close * 1.35}s` }} /><b /></div></div>}
    {m.hit && <p className="cb-call" key={m.hit.n} data-good={m.hit.good || undefined}>{m.hit.good ? "Goal!" : "Missed"}</p>}
    {!won && <footer>{m.ring ? "Tap when the ring meets the ball" : m.at < PLAN.chance[0] ? "Three chances are coming" : "\u00a0"}</footer>}
    {won && <div className="cb-moment" data-low><h2>{m.mine > m.theirs ? "You win" : m.mine === m.theirs ? "A draw" : "Beaten"}</h2><small>Through the gate tonight</small><Got won={won} /><button className="cb-big" onClick={() => g.home1()}>Home</button></div>}
  </div>;
}
/** Over somebody else's ground: the three things worth a star, the clock, and your men. */
function AwayDay({ g, s }: { g: Game; s: Shot }) {
  const d = s.trip!, f = FOES[d.foe], w = d.score, rules = d.watch ? CAME : RULES, won = [w.half, w.stadium, !!d.watch && w.all], [sure, setSure] = useState(false), left = Math.ceil(d.left); if (d.phase === "end") return d.watch ? <Seen g={g} s={s} /> : <FullTime g={g} s={s} />; if (d.phase === "in") return <BrokenIn g={g} s={s} />;
  return <>
    <header className="cb-day"><div><button onClick={() => (d.watch || d.phase === "look" || sure ? g.whistle() : setSure(true))}>{d.watch ? "Skip" : d.phase === "look" ? "Leave" : sure ? "Sure?" : "End"}</button><b>{f.name}{d.watch && " at yours"}</b><time data-low={left <= 30 || undefined}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</time></div>
      <ul>{rules.map((r, i) => <li key={r} data-won={won[i] || undefined}><Star s={19} on={won[i]} />{r}{(i === 0 || (i === 2 && d.watch)) && !won[i] && <i style={{ transform: `scaleX(${Math.min(1, i ? w.part : w.part * 2)})` }} />}</li>)}</ul></header>
    <div className="cb-take"><span data-take="cash"><Coins.cash s={24} /><Count n={d.watch ? w.cash : pot(s.club, d.foe, w.cash, s.t)} /></span><span data-take="talent"><Coins.talent s={24} /><Count n={d.watch ? w.talent : pot(s.club, d.foe, w.talent, s.t)} /></span></div>
    {s.lit && s.lit.which >= 0 && (d.watch || s.lit.which < 2) && <div className="cb-lit" key={s.lit.n} data-which={s.lit.which} aria-live="polite"><Star s={150} /><b>{s.lit.which === 1 && !d.watch ? "You broke in!" : rules[s.lit.which]}</b></div>}
    {!d.watch && w.stadium && <button className="cb-go cb-inside" onClick={() => g.whistle()}><Boot s={30} />Play their team</button>}
    {!d.watch && d.captain && d.captain !== "bench" && <button className="cb-rally" data-state={d.captain} onClick={() => g.rally()}><Armband s={40} /><b>{d.captain === "ready" ? "Rally!" : d.captain === "on" ? "Come on!" : d.captain === "off" ? "Off" : "Done"}</b></button>}{!d.watch && <div className="cb-sign" ref={(el) => { if (el) g.tags.set("cap", el); else g.tags.delete("cap"); }}><em className="cb-c">C</em></div>}
    <nav className="cb-bench" data-watch={d.watch ? "" : undefined} data-cap={d.captain === "bench" || undefined}>{!d.watch && d.captain === "bench" && <button className="cb-capt" data-on={d.pick === "captain" || undefined} onClick={() => g.choose("captain")}><Armband s={34} /><small>Captain</small></button>}{!d.watch && PLAYER_IDS.map((p) => <button key={p} data-on={d.pick === p && d.bench[p] > 0 || undefined} data-off={!d.bench[p] || undefined} onClick={() => g.choose(p)}><b>{PLAYERS[p].name}</b><small>{KICKS[p].how}</small><u>{d.bench[p]}</u></button>)}<button className="cb-fast" aria-pressed={d.fast} data-on={d.fast || undefined} onClick={() => g.hurry()} aria-label="Twice as fast"><b>2x</b></button></nav>
  </>;
}
function FullTime({ g, s }: { g: Game; s: Shot }) {
  const d = s.trip!, k = d.got!, w = k.score, won = [w.half, w.stadium, !!k.match && k.match[0] > k.match[1]], opens = (s.club.stars[d.foe] ?? 0) > 0 && k.best === w.stars && k.tickets === w.stars && w.stars > 0 ? FOES[d.foe + 1] : undefined;
  return <div className="cb-full" role="dialog" aria-label="Full time">
    <header><small>{FOES[d.foe].name}</small><h2>{w.stars === 3 ? "Beat them at home" : w.stars ? "Good day out" : "Not today"}{k.match && <em className="cb-score">{k.match[0]} : {k.match[1]}</em>}</h2></header>
    <ul>{RULES.map((r, i) => <li key={r} data-won={won[i] || undefined} style={{ "--wait": `${0.4 + i * 0.62}s` } as CSSProperties}><em><Star s={i === 1 ? 104 : 84} on={false} /><i><Star s={i === 1 ? 104 : 84} /></i></em><b>{r}</b></li>)}</ul>
    <footer><div className="cb-haul">{k.cash > 0 && <span><Coins.cash s={30} /><RunUp n={k.cash} /></span>}{k.talent > 0 && <span><Coins.talent s={30} /><RunUp n={k.talent} /></span>}{k.tickets > 0 && <span><Coins.tickets s={30} />{k.tickets}</span>}{k.cups !== 0 && <span data-down={k.cups < 0 || undefined}><Cup s={30} />{k.cups > 0 ? "+" : "-"}{Math.abs(k.cups)}</span>}{k.cash + k.talent + k.tickets === 0 && k.cups === 0 && <span>Nothing this time</span>}</div>
    {k.full ? <p>No room for more cash</p> : opens && <p>Next: {opens.name}</p>}
    <div className="cb-two"><button className="cb-go" data-plain onClick={() => g.back()}>Home</button><button className="cb-go" onClick={() => { g.back(); g.sheet("attack"); }}>Next</button></div></footer></div>;
}
/** Their stadium is down. What comes next is football. */
function BrokenIn({ g, s }: { g: Game; s: Shot }) {
  const d = s.trip!, f = FOES[d.foe], us = mine(s.club.five), them = theirs(d.foe, FOES.length);
  return <div className="cb-full cb-in" role="dialog" aria-label="You are in"><header><small>{f.name}</small><h2>You broke in</h2></header><ul />
    <footer><div className="cb-versus"><Team name={s.club.name} kit={g.kit} five={us} /><b>v</b><Team name={f.name} kit={f.kit} five={them} /></div>{d.score.all && <p className="cb-extra">You shut everything: one extra attack</p>}<button className="cb-go" data-aim="kick" onClick={() => g.playThem()}>Kick off</button></footer></div>;
}
const LINES = [["Attack", ["dax", "t0"], "shot"], ["Pace", ["ike", "t1"], "pace"], ["Passing", ["sol", "t2"], "pass"], ["Defence", ["bram", "t3"], "tackle"], ["Keeper", ["wil", "t4"], "keep"]] as const;
const Team = ({ name, kit, five }: { name: string; kit: [string, string]; five: Footballer[] }) => <div><Kit of={kit} /><strong>{name}</strong>{LINES.map(([say, ids, k]) => <span key={say}><small>{say}</small><Bar k={five.find((p) => (ids as readonly string[]).includes(p.id))!.skills[k] / 100} /></span>)}</div>;
/** Your five: who they are, how good they have got, and a drill for each. */
function Five({ g, s }: { g: Game; s: Shot }) {
  const { club: c } = s, top = topWork(pitchLevel(c)), done = s.drilled;
  return <section className="cb-page" role="dialog" aria-label="Your five"><header><h2>Your five</h2><button onClick={() => g.sheet(null)} aria-label="Close"><Cross s={22} /></button></header><div className="cb-scroll cb-flush">
    <p className="cb-lead">{top ? "Break in, and these five play for the third star. Each has his own drill." : "Break in, and these five play for the third star. Build a training pitch to make them better."}</p>
    <ul className="cb-five">{c.five.map((work, i) => { const p = trained(i, work), q = drill(i, c.five), why = whyNotDrill(c, i), k = main(p), was = done?.who === i ? done : null; return <li key={p.id + (was ? done!.now : "")} data-fresh={was ? "" : undefined}><Kit of={p.keeper ? ["#37c978", "#12352a"] : g.kit} /><div><b>{p.name}</b><span className="cb-fill"><i style={{ transform: `scaleX(${p.skills[k] / 100})` }} /><u style={{ left: `${trained(i, Math.min(top || work, TOP_WORK)).skills[k]}%` }} /></span><small>{was ? `${was.good} out of 3. ${p.good} up` : p.good}</small></div>
      <button data-main={!why || undefined} onClick={() => g.drill(i)}>{why === "top" ? <small>Needs a<br />bigger pitch</small> : why === "locked" ? <Lock s={22} /> : <><b>{q.name}</b><Cost p={{ talent: drillCost(work) }} c={c} /></>}</button></li>; })}</ul></div></section>;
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
  const at = (k: BuildingId, l: number) => BUILDINGS[k].limit[l - 1], fresh = BUILDING_IDS.filter((k) => at(k, level) > 0 && at(k, level - 1) === 0), more = BUILDING_IDS.filter((k) => at(k, level) > at(k, level - 1)), land = nextLand(g.get().club)?.needs === level, list = (fresh.length ? fresh : more).slice(0, 4).map((k) => BUILDINGS[k].name.toLowerCase());
  return <button className="cb-party" onClick={() => g.shut()}><small>Stadium level {level}</small><b>{STADIUM_NAMES[level - 1]}</b><span>{[...(land ? ["New land for sale"] : []), ...(fresh.length || !land ? [fresh.length ? list.join(", ") : `More to build: ${list.join(", ")}`] : [])].join(", ")}</span></button>;
}
