"use client";
/** Everything round the match: home, album and team, one sticker, packets, the result. Screens open on the tap itself; only packets and results have a reveal. */
import { useMemo, useState } from "react";
import { CARDS, CARD_IDS, RARITY_ORDER, deckCost, levelMult, type CardId, type PlayerStats, type TacticStats } from "@/lib/gaffers/cards";
import { DIVISIONS, MAX_LEVEL, NEED, canLevel, divisionOf, levelOf, levelUp, openPack, type Pull, type Save } from "@/lib/gaffers/save";
import type { Sound } from "@/lib/gaffers/view/audio";
import Sticker, { artOf } from "./Sticker";
import type { Final } from "./MatchScreen";

const some = (s: Save) => s.decks[s.deck];
export function Shield({ d }: { d: number }) { const D = DIVISIONS[d]; return <svg className="gf-shield" viewBox="0 0 50 56" aria-hidden><path d="M25 3 46 9v20c0 12-9 20-21 25C13 49 4 41 4 29V9z" fill={D.col} stroke="#fff" strokeWidth="4" /><path d="M25 8v41C15 44 9 38 9 29V13z" fill={D.dark} opacity=".5" /><text x="25" y="35" textAnchor="middle" fontSize="23" fill="#fff" stroke="#191c3d" strokeWidth="4" paintOrder="stroke" fontFamily="GfTitan">{6 - d}</text></svg>; }
function Progress({ points }: { points: number }) { const d = divisionOf(points), a = DIVISIONS[d].at, b = DIVISIONS[d + 1]?.at; return <div className="gf-prog"><i style={{ transform: `scaleX(${b ? Math.min(1, (points - a) / (b - a)) : 1})` }} /><span>{points} pts</span></div>; }
const Up = ({ s, c }: { s: Save; c: CardId }) => { const k = s.cards[c]!, max = k.level >= MAX_LEVEL; return <div className={"gf-up" + (canLevel(s, c) ? " ok" : "")}><i style={{ transform: `scaleX(${max ? 1 : Math.min(1, k.have / NEED[k.level])})` }} /><span>{max ? "Max" : canLevel(s, c) ? "Level up" : `${k.have}/${NEED[k.level]}`}</span></div>; };

const Two = () => <svg viewBox="0 0 34 26" width="30" height="23" aria-hidden stroke="#191c3d" strokeWidth="2.600" strokeLinejoin="round"><circle cx="11" cy="7.500" r="5" fill="#2f7dff" /><path d="M2 24c0-6 4-9 9-9s9 3 9 9z" fill="#2f7dff" /><circle cx="24" cy="7.500" r="5" fill="#ff6d1f" /><path d="M15 24c0-6 4-9 9-9s8 3 8 9z" fill="#ff6d1f" /></svg>;

export type Tab = "album" | "home" | "packs";
export function Tabs({ tab, s, go }: { tab: Tab; s: Save; go: (t: Tab) => void }) {
  const ups = CARD_IDS.filter((c) => canLevel(s, c)).length + s.fresh.length;
  return <nav className="gf-tabs" data-bubble-clear>
    <button className={tab === "album" ? "on" : ""} onClick={() => go("album")}><svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinejoin="round"><path d="M5 4h14l4 4v16H5z" fill="#ffc52e33" /><path d="M9 10h5v6H9zM16 18h3M9 20h5" /></svg>Team{ups > 0 && <i className="gf-dot" style={{ fontStyle: "normal" }}>{ups}</i>}</button>
    <button className={tab === "home" ? "on" : ""} onClick={() => go("home")}><svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinejoin="round"><circle cx="14" cy="14" r="10.500" /><path d="m14 9 4.700 3.400-1.800 5.600h-5.800l-1.800-5.600z" fill="currentColor" /></svg>Play</button>
    <button className={tab === "packs" ? "on" : ""} onClick={() => go("packs")}><svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinejoin="round"><path d="M6 3h16v22H6zM6 8h16M6 20h16" fill="#ff6d1f44" /></svg>Packs{s.packs > 0 && <i className="gf-dot" style={{ fontStyle: "normal" }}>{s.packs}</i>}</button>
  </nav>;
}

export function Home({ s, foe, ready, onPlay, onFriend, onExit, onSets }: { s: Save; foe: { name: string; line: string }; ready: number; onPlay: () => void; onFriend: () => void; onExit: () => void; onSets: () => void }) {
  const d = divisionOf(s.points), trio = useMemo(() => { const p = some(s).filter((c) => CARDS[c].stats.kind === "player").sort((a, b) => CARDS[b].cost - CARDS[a].cost); return [p[1], p[0], p[2]].filter(Boolean); }, [s]);
  return <div className="gf-home">
    <div className="gf-bar gf-col"><button className="gf-ic" aria-label="Back to Knowitball" onClick={onExit}><svg viewBox="0 0 24 24"><path d="M14 5 7 12l7 7" stroke="#191c3d" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg></button><div className="gf-div"><Shield d={d} /><div style={{ flex: 1, minWidth: 0 }}><h2>{DIVISIONS[d].name}</h2><Progress points={s.points} /></div></div><button className="gf-ic" aria-label="Settings" onClick={onSets}><svg viewBox="0 0 24 24" fill="none" stroke="#191c3d" strokeWidth="3" strokeLinecap="round"><path d="M4 7h16M4 17h16" /><circle cx="9" cy="7" r="2.600" fill="#ffc52e" /><circle cx="15" cy="17" r="2.600" fill="#ffc52e" /></svg></button></div>
    <h1 className="gf-word">Gaff<b>ers</b></h1>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <div className={"gf-hero" + (trio.length === 3 ? " trio" : "")}>{trio.map((c) => <img key={c} src={artOf(c)} alt={CARDS[c].name} draggable={false} />)}</div>
    <div className="gf-foot" data-bubble-clear><p>Next up: {foe.name}<small>{foe.line}</small></p><button className="gf-btn big" disabled={ready < 1} onClick={onPlay}>{ready < 1 ? "Warming up" : "Play"}</button><button className="gf-btn pap gf-mate" onClick={onFriend}><Two />Play a friend</button></div>
  </div>;
}

export function Album({ s, set, open, swap, setSwap, sound }: { s: Save; set: (s: Save) => void; open: (c: CardId) => void; swap: CardId | null; setSwap: (c: CardId | null) => void; sound: Sound }) {
  const deck = some(s), rest = useMemo(() => CARD_IDS.filter((c) => !deck.includes(c)).sort((a, b) => +!s.cards[a] - +!s.cards[b] || CARDS[a].cost - CARDS[b].cost || RARITY_ORDER.indexOf(CARDS[a].rarity) - RARITY_ORDER.indexOf(CARDS[b].rarity)), [deck, s.cards]); const have = CARD_IDS.filter((c) => s.cards[c]).length;
  const tapDeck = (c: CardId) => { if (!swap) return open(c); sound.ui("stick"); set({ ...s, decks: s.decks.map((x, i) => (i === s.deck ? x.map((k) => (k === c ? swap : k)) : x)) }); setSwap(null); };
  return <div className="gf-scroll gf-paper" style={{ padding: 0 }}>
    <div className={"gf-deck" + (swap ? " gf-swap" : "")} style={{ paddingTop: "calc(18px + env(safe-area-inset-top))", position: swap ? "sticky" : "relative", top: 0, zIndex: 3 }}><div className="gf-col" style={{ padding: "0 8px" }}>
      <div className="gf-head"><h2>{swap ? "Who comes off?" : "Your team"}</h2>{swap ? <button className="gf-btn pap" style={{ minHeight: 40, fontSize: 16, padding: "0 14px" }} onClick={() => { sound.ui("back"); setSwap(null); }}>Cancel</button> : <div className="gf-seg">{[0, 1, 2].map((i) => <button key={i} aria-label={"Team " + (i + 1)} className={i === s.deck ? "on" : ""} onClick={() => { sound.ui("tap"); set({ ...s, deck: i }); }}>{i + 1}</button>)}</div>}</div>
      <div className="gf-grid">{deck.map((c) => <button key={c} data-deck={c} onClick={() => tapDeck(c)} aria-label={CARDS[c].name}><Sticker card={c} level={levelOf(s, c)} />{canLevel(s, c) && !swap && <Up s={s} c={c} />}</button>)}</div>
      <p style={{ margin: "14px 0 4px", color: "#fff", textAlign: "center", font: "400 16px/1 GfTitan" }}>Average tempo {deckCost(deck)}</p></div></div>
    <div className="gf-col" style={{ padding: "18px 18px 28px" }}><div className="gf-head"><h2>Album</h2><span className="gf-d" style={{ fontSize: 18 }}>{have} of {CARD_IDS.length}</span></div>
      <div className="gf-grid">{rest.map((c) => { const mine = !!s.cards[c]; return <button key={c} data-card={c} onClick={() => open(c)} aria-label={CARDS[c].name}><Sticker card={c} missing={!mine} cost={mine} level={mine ? levelOf(s, c) : undefined} />{s.fresh.includes(c) && <span className="gf-new">New</span>}{mine ? <Up s={s} c={c} /> : <span className="gf-where">{CARDS[c].unlock > divisionOf(s.best) ? DIVISIONS[CARDS[c].unlock].name : "In packs now"}</span>}</button>; })}</div></div>
  </div>;
}

const TOP = { hp: 2500, dmg: 190, speed: 4.6, shot: 330 };
export function CardPage({ s, c, set, back, use, sound }: { s: Save; c: CardId; set: (s: Save) => void; back: () => void; use: () => void; sound: Sound }) {
  const C = CARDS[c], mine = !!s.cards[c], lv = levelOf(s, c), ok = canLevel(s, c), p = C.stats.kind === "player" ? (C.stats as PlayerStats) : null, t = p ? null : (C.stats as TacticStats), [pop, setPop] = useState(0);
  const bars = p ? ([["Stamina", (p.hp * p.count) / TOP.hp, 1], ["Tackle", (p.dmg * p.count) / TOP.dmg, 1], ["Speed", p.speed / TOP.speed, 0], ["Shooting", p.shot / TOP.shot, 1]] as const).filter((b) => b[1] > 0) : [];
  return <div className="gf-page gf-paper" style={{ zIndex: 5 }}><div className="gf-scroll" style={{ padding: "calc(8px + env(safe-area-inset-top)) 0 0" }}><div className="gf-cardpg">
    <div key={pop} className={pop ? "gf-pop" : ""}><Sticker card={c} missing={!mine} cost={mine} level={mine ? lv : undefined} name={false} /></div><h1 style={{ fontSize: 34, lineHeight: 1 }}>{mine ? C.name : "Not found yet"}</h1>
    <span className="gf-tag" style={{ background: { common: "#1c5fb0", rare: "#a84a00", epic: "#6b1fa0", icon: "#7a580c" }[C.rarity] }}>{{ common: "Common", rare: "Rare", epic: "Epic", icon: "Icon" }[C.rarity]}{t ? " tactic" : ""}</span><p>{mine ? C.line : C.unlock > divisionOf(s.best) ? `Turns up in packs from the ${DIVISIONS[C.unlock].name}.` : "In packs right now. Keep opening."}</p>
    {mine && bars.length > 0 && <div className="gf-stat">{bars.map(([n, v, g]) => <StatRow key={n} n={n} v={(v * (g ? levelMult(lv) : 1)) / levelMult(MAX_LEVEL)} nx={ok && g ? (v * levelMult(lv + 1)) / levelMult(MAX_LEVEL) : 0} />)}</div>}
    {mine && <div style={{ width: "100%", maxWidth: 340 }}><Up s={s} c={c} /></div>}
  </div></div><div className="gf-backbar"><button className="gf-btn pap" onClick={back}>Back</button>{ok ? <button className="gf-btn sun" onClick={() => { sound.ui("levelup"); sound.bark(c, 0, 0.8); set(levelUp(s, c)); setPop(pop + 1); }}>Level up</button> : mine && !some(s).includes(c) ? <button className="gf-btn" onClick={use}>Bring on</button> : null}</div></div>;
}
const StatRow = ({ n, v, nx }: { n: string; v: number; nx: number }) => <><span>{n}</span><div>{nx > 0 && <i className="nx" style={{ transform: `scaleX(${Math.min(1, nx)})` }} />}<i style={{ transform: `scaleX(${Math.max(0.03, Math.min(1, v))})` }} /></div></>;

export function Packs({ s, set, sound, home }: { s: Save; set: (s: Save) => void; sound: Sound; home: () => void }) {
  const [pulls, setPulls] = useState<Pull[] | null>(null), [up, setUp] = useState<boolean[]>([]), [tear, setTear] = useState(false);
  const open = () => { if (tear || s.packs < 1) return; sound.ui("rip"); setTear(true); const r = openPack(s); setTimeout(() => { set(r.save); setPulls(r.pulls); setUp(r.pulls.map(() => false)); setTear(false); sound.ui("flip", 0.8); }, 480); };
  const turn = (i: number) => { if (up[i]) return; setUp((u) => u.map((v, k) => v || k === i)); const c = pulls![i], r = CARDS[c.card].rarity; sound.ui("flip"); if (c.isNew || r === "epic" || r === "icon") sound.ui(r === "epic" || r === "icon" ? "shiny" : "shine", 0.9); setTimeout(() => sound.bark(c.card, 0, 0.7), 260); };
  const all = up.length > 0 && up.every(Boolean);
  if (pulls) return <div className="gf-page gf-open" style={{ gap: 48, zIndex: 6 }} onClick={() => { const i = up.indexOf(false); if (i >= 0) turn(i); }}><div className="gf-reveal">{pulls.map((p, i) => <button key={i} className={"gf-flip" + (up[i] ? " up" : "") + (CARDS[p.card].rarity === "epic" ? " glow" : "")} style={{ animationDelay: i * 0.07 + "s" }} onClick={(e) => { e.stopPropagation(); turn(i); }} aria-label={up[i] ? CARDS[p.card].name : "Turn over"}><div><span className="f"><Sticker card={p.card} /></span><span className="b">G</span></div>{up[i] && <em className={p.isNew ? "n" : ""}>{p.isNew ? "New!" : `+${p.count}`}</em>}</button>)}</div>
    <div style={{ minHeight: 60 }}>{all ? <button className="gf-btn" onClick={(e) => { e.stopPropagation(); sound.ui("tap"); setPulls(null); if (s.packs < 1) home(); }}>{s.packs > 0 ? "Next pack" : "Done"}</button> : <span className="gf-d" style={{ color: "#fff", fontSize: 20 }}>Tap to turn over</span>}</div></div>;
  return <div className="gf-page gf-open" style={{ gap: 30, position: "relative", flex: 1 }}>{s.packs > 0 || tear ? <><button className={"gf-pack " + (tear ? "tear" : "idle")} onClick={open} aria-label="Open pack"><h3>Gaffers</h3>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={artOf("bigunit")} alt="" draggable={false} /><small>4 stickers</small></button><span className="gf-d" style={{ color: "#fff", fontSize: 24 }}>{s.packs > 1 ? `${s.packs} packs. Tap to open` : "Tap to open"}</span></> : <><div className="gf-pack" style={{ filter: "grayscale(1) brightness(.6)" }}><h3>Gaffers</h3></div><span className="gf-d" style={{ color: "#fff", fontSize: 22, textAlign: "center" }}>Win a match to get a pack</span><button className="gf-btn" onClick={home}>Go and win one</button></>}</div>;
}

export function Result({ f, s, change, packs, up, names, again, pack, home }: { f: Final; s: Save; change: number; packs: number; up: number | null; names: [string, string]; again: () => void; pack: () => void; home: () => void }) {
  const [seen, setSeen] = useState(up === null);
  if (!seen && up !== null) { const D = DIVISIONS[up], fresh = CARD_IDS.filter((c) => CARDS[c].unlock === up); return <div className="gf-page gf-open" style={{ gap: 22, padding: 20 }}><h1 className="gf-pop" style={{ fontSize: 46, color: "#ffd23e", WebkitTextStroke: "9px #191c3d", paintOrder: "stroke fill" }}>Promoted!</h1><div className="gf-pop" style={{ transform: "scale(2.300)", margin: "44px 0" }}><Shield d={up} /></div><h2 style={{ color: "#fff", fontSize: 30 }}>{D.name}</h2>{fresh.length > 0 && <><span style={{ color: "#fff", fontSize: 17, fontWeight: 800 }}>Now in packs</span><div style={{ display: "grid", gridTemplateColumns: `repeat(${fresh.length > 4 ? Math.ceil(fresh.length / 2) : fresh.length}, 74px)`, gap: 12 }}>{fresh.map((c) => <Sticker key={c} card={c} />)}</div></>}<button className="gf-btn" onClick={() => setSeen(true)}>Lovely</button></div>; }
  return <div className="gf-page gf-res"><h1 style={{ color: f.result === "win" ? "#ffd23e" : "#fff" }}>{f.result === "win" ? "You win!" : f.result === "loss" ? "Beaten" : "All square"}</h1><div className="gf-panel"><div className="score"><b style={{ background: "#2f7dff" }}>{f.goals}</b><span style={{ fontSize: 24 }}>v</span><b style={{ background: "#d9530c" }}>{f.against}</b></div><span className="gf-d" style={{ fontSize: 17 }}>{f.how || `v ${names[1]}`}</span>
    <div style={{ display: "flex", alignItems: "center", gap: 10, textAlign: "left" }}><Shield d={divisionOf(s.points)} /><div style={{ flex: 1 }}><div className="gf-line"><span>{DIVISIONS[divisionOf(s.points)].name}</span><span style={{ color: change >= 0 ? "#1a7034" : "#a52a12" }}>{change >= 0 ? "+" : ""}{change}</span></div><Progress points={s.points} /></div></div>
    <div className="gf-line"><span>Shots {f.shots}</span><span>Saves {f.saves}</span></div>{packs > 0 && <button className="gf-btn sun" onClick={pack}>{packs > 1 ? `Open your ${packs} packs` : "Open your pack"}</button>}</div>
    <div className="gf-row"><button className="gf-btn pap" onClick={home}>Home</button><button className="gf-btn" onClick={again}>Next match</button></div></div>;
}
