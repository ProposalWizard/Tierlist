"use client";
/** The first page, and the full pages that open over the board. */
import type { ReactNode } from "react";
import { RIVALS } from "@/lib/footballchess/ladder";
import { LINES, NAMES, type Kind } from "@/lib/footballchess/rules";
import { NAME, UNDER } from "@/lib/footballchess/name";
import { PACK } from "@/lib/footballchess/puzzles";
import { Bust, Icon, Man, Studs, hue, useTable } from "./Bits";
import { Lobby } from "./Lobby";
import { HOW, today, type Table } from "./table";

export function Front({ t }: { t: Table }) {
  useTable(t); const next = Math.min(t.save.beat + 1, RIVALS.length - 1), g = t.save.game, day = t.save.days[today()], all = t.save.beat + 1 >= RIVALS.length;
  return <div className="fc-front"><header><h1><span>{NAME}</span><span>{UNDER}</span></h1></header><div className="fc-hole" /><nav>
    {g && g.moves.length ? <button className="fc-go fc-big" onClick={() => t.resume()}>{g.mode === "two" ? <Man t={t} side={0} k={6} /> : <Bust t={t} i={g.rival} />}<span><b>Carry on</b><small>{g.mode === "two" ? "Your two-player game" : `Your game with ${RIVALS[g.rival]?.name}`}</small></span></button> : <button className="fc-go fc-big" onClick={() => t.meet(next)}><Bust t={t} i={next} /><span><b>Play {RIVALS[next].name}</b><small>{all ? "All eight beaten" : RIVALS[next].line}</small></span></button>}
    <div className="fc-six"><button onClick={() => t.open("rivals")}><Bust t={t} i={Math.min(7, next + 1)} /><span><b>The regulars</b><Studs n={t.save.beat + 1} /></span></button><button onClick={() => { t.lobby(); t.net?.seek(); }}><Man t={t} side={1} k={6} /><span><b>Find a match</b></span></button><button onClick={() => t.lobby()}><Man t={t} side={0} k={4} /><span><b>Play a friend</b></span></button><button onClick={() => t.open("puzzles")}><Man t={t} side={1} k={5} /><span><b>Puzzles</b>{!day && <em>New today</em>}</span></button><button onClick={() => t.two()}><Man t={t} side={0} k={3} /><span><b>Two players</b></span></button><button onClick={() => t.open("men")}><Man t={t} side={0} k={1} /><span><b>The six men</b></span></button></div></nav>
    <button className="fc-key fc-sound" onClick={() => t.mute()} aria-label={t.save.sound ? "Sound on" : "Sound off"}><Icon d={t.save.sound ? "on" : "off"} /></button></div>;
}
const TITLE: Record<string, string> = { menu: NAME, rivals: "Who will you play?", puzzles: "Puzzles", men: "The six men", online: "Play somebody" };
export function Pages({ t }: { t: Table }) {
  useTable(t); return <section className={`fc-page fc-p-${t.page}`} role="dialog" aria-label={TITLE[t.page]}><header><h1>{TITLE[t.page]}</h1><button className="fc-key" onClick={() => t.back()} aria-label="Close"><Icon d="close" /></button></header>
    {t.page === "menu" ? <Menu t={t} /> : t.page === "rivals" ? <Rivals t={t} /> : t.page === "puzzles" ? <Puzzles t={t} /> : t.page === "men" ? <Men t={t} /> : <Lobby t={t} />}</section>;
}
function Menu({ t }: { t: Table }) {
  const net = t.mode === "net"; return <div className="fc-list fc-slim"><button className="fc-go fc-tall" onClick={() => t.back()}>Carry on</button><button className="fc-row" onClick={() => t.open("men")}><Man t={t} side={0} k={5} /><span><b>The six men</b><small>How each one moves, and the rules</small></span></button>{!net && <button className="fc-row" onClick={() => t.again()}><Icon d="again" s={34} /><span><b>Start again</b></span></button>}{t.mode === "puzzle" ? <button className="fc-row" onClick={() => t.open("puzzles")}><Man t={t} side={0} k={4} /><span><b>All puzzles</b></span></button> : t.mode === "cpu" ? <button className="fc-row" onClick={() => t.open("rivals")}><Bust t={t} i={t.rival} /><span><b>Somebody else</b></span></button> : null}<button className="fc-row" onClick={() => t.mute()}><Icon d={t.save.sound ? "on" : "off"} s={34} /><span><b>Sound {t.save.sound ? "on" : "off"}</b></span></button><button className="fc-row" onClick={() => (net && !t.over ? t.giveUp() : t.home())}><Icon d="close" s={34} /><span><b>{net && !t.over ? "Give up" : "Leave the table"}</b></span></button></div>;
}
function Rivals({ t }: { t: Table }) {
  return <div className="fc-list fc-eight">{RIVALS.map((r, i) => { const beaten = i <= t.save.beat || (t.save.wins[i] ?? 0) > 0, shut = i > t.save.beat + 1, next = i === t.save.beat + 1; return <button key={r.name} className="fc-who" style={hue(i)} data-next={next || undefined} disabled={shut} onClick={() => t.meet(i)}><Bust t={t} i={i} /><span><b>{r.name}</b><small>{shut ? `Beat ${RIVALS[i - 1].name} first` : r.line}</small></span>{beaten ? <i className="fc-tick"><Icon d="tick" /></i> : shut ? <i className="fc-lock"><Icon d="lock" /></i> : null}</button>; })}</div>;
}
function Puzzles({ t }: { t: Table }) {
  const day = t.save.days[today()], block = (n: string) => { const out: ReactNode[] = []; PACK.forEach((p, i) => { if (p[0] === n) out.push(<button key={i} data-done={t.save.solved.includes(i) || undefined} onClick={() => t.book(i)} aria-label={`Puzzle ${i + 1}`}>{i + 1}</button>); }); return <div className="fc-nums">{out}</div>; };
  return <div className="fc-list fc-book"><button className="fc-go fc-big" onClick={() => t.daily()}><Man t={t} side={0} k={4} /><span><b>{"Today\u2019s puzzle"}</b><small>{day === 1 ? "Solved" : day === 2 ? "Shown to you" : "A new one every day"}</small></span>{day === 1 && <i className="fc-tick"><Icon d="tick" /></i>}</button><div><h2>Score in two</h2>{block("2")}</div><div><h2>Score in three</h2>{block("3")}</div></div>;
}
/** His lines on a small board. */
function Lines({ k }: { k: Kind }) { const { dirs, run } = LINES[k], on = new Set<string>(); for (const [x, y] of dirs) for (let i = 1; i <= Math.min(run, 2); i++) on.add(`${x * i},${-y * i}`); return <svg className="fc-lines" viewBox="0 0 50 50" width="92" height="92" aria-hidden>{Array.from({ length: 25 }, (_, i) => { const x = (i % 5) - 2, y = Math.floor(i / 5) - 2; return <g key={i}><rect x={(x + 2) * 10} y={(y + 2) * 10} width="10" height="10" fill={(x + y) & 1 ? "#7fae7c" : "#2c6a4b"} />{on.has(`${x},${y}`) && <circle cx={(x + 2) * 10 + 5} cy={(y + 2) * 10 + 5} r="2.700" fill="#fff" />}{!x && !y && <circle cx="25" cy="25" r="3.800" fill="#ffce4a" stroke="#0f2a1e" strokeWidth="1.200" />}</g>; })}</svg>; }
function Men({ t }: { t: Table }) {
  return <div className="fc-list fc-men"><div className="fc-sheet">{([6, 3, 4, 5, 2, 1] as Kind[]).map((k) => <div key={k} className="fc-man"><Man t={t} side={0} k={k} /><span><b>{NAMES[k]}</b><small>{HOW[k]}</small></span><Lines k={k} /></div>)}</div><div><ul className="fc-rules"><li>One move each. First to two goals.</li><li>Land on a rival and he is off until the next goal. If he had the ball, it is yours.</li><li>With the ball: one step, a pass along his lines, or a shot along them.</li><li>Pass, and you go again. Two passes a turn.</li><li>After a goal everybody comes back.</li><li>No goal in eight turns each: the keepers go off. Then more men, every four.</li></ul><button className="fc-go fc-tall" onClick={() => t.learn()}>Learn them by playing</button></div></div>;
}
