"use client";
/** Everything round the board while you play. One set of parts; footballchess.css lays them out for a phone, a phone on its side, and a computer. */
import { useEffect, useRef, useState } from "react";
import { RIVALS } from "@/lib/footballchess/ladder";
import { GOAL, NAMES, W, type Side } from "@/lib/footballchess/rules";
import { LESSONS } from "@/lib/footballchess/lessons";
import { PACK } from "@/lib/footballchess/puzzles";
import { Bust, Icon, Man, hue, useTable } from "./Bits";
import { SAY } from "./talk";
import type { Line, Table } from "./table";

export function Game({ t }: { t: Table }) {
  useTable(t); const learn = t.mode === "learn", puzzle = t.mode === "puzzle", me = t.me, him = (1 - me) as Side, [talk, setTalk] = useState(false); useEffect(() => { if (!t.net?.seat) setTalk(false); }, [t, t.version]);
  if (learn) return <div className="fc-game fc-school"><School t={t} /><div className="fc-hole" /><div className="fc-foot"><Words t={t} /></div><Shout t={t} /></div>;
  return <div className={`fc-game${puzzle ? " fc-quiz" : ""}`} data-over={t.over ? "" : undefined}>
    <button className="fc-key fc-menu" onClick={() => t.open("menu")} aria-label="Menu" disabled={!t.ready}><Icon d="menu" /></button>
    {puzzle ? <div className="fc-quizname"><b>{t.puzzle?.day ? "Today\u2019s puzzle" : `Puzzle ${(t.puzzle?.i ?? 0) + 1}`}</b><Steps t={t} /></div> : <><Card t={t} side={me} /><div className="fc-score" aria-label={`${t.score[me]} to ${t.score[him]}`}><b key={`a${t.score[me]}`}>{t.score[me]}</b><i /><b key={`b${t.score[him]}`}>{t.score[him]}</b></div><Card t={t} side={him} guest /></>}
    <div className="fc-hole" />
    <div className="fc-foot">{t.mode === "net" ? <button className="fc-key fc-undo" onClick={() => setTalk(!talk)} aria-label="Say something" aria-expanded={talk}><Icon d="say" /></button> : <button className="fc-key fc-undo" onClick={() => t.undo()} disabled={!t.canUndo} aria-label="Take back"><Icon d="back" /></button>}<Words t={t} />{t.mode === "cpu" && <button className="fc-key fc-help" onClick={() => void t.help()} disabled={!t.canHint} aria-label="Hint"><Icon d="help" /></button>}</div>
    {!puzzle && <Moves t={t} />}{talk && <div className="fc-talk">{SAY.map((s, i) => <button key={s} onClick={() => { t.say(i); setTalk(false); }}>{s}</button>)}</div>}
    {t.over && !t.busy && t.past === null && <Result t={t} />}<Shout t={t} />
  </div>;
}
/** whose it is, who he has lost, and whether it is his turn */
function Card({ t, side, guest }: { t: Table; side: Side; guest?: boolean }) {
  const on = (t.mover < 0 ? t.g.turn : t.mover) === side && !t.over, off = t.taken(side), face = t.mode === "cpu" ? (guest ? t.rival : -1) : t.mode === "net" ? (guest ? t.net?.seat?.look ?? 0 : t.save.look) : -1, low = t.mode === "net" && on && t.clock <= 20, words = guest ? t.said : t.mySaid, elo = t.mode === "net" && t.hisRating !== null ? (guest ? t.hisRating : t.rating) : null;
  return <div className={`fc-card fc-${side ? "red" : "pale"}${guest ? " fc-him" : " fc-me"}`} data-on={on || undefined} style={face >= 0 ? hue(face) : undefined}><span className="fc-mug">{face >= 0 ? <Bust t={t} i={face} className="fc-face" /> : <Man t={t} side={side} k={6} className="fc-face" />}{elo !== null && <em className="fc-num" aria-label={`Rating ${elo}`}>{elo}</em>}</span><div><b>{t.name(side)}</b>{t.mode === "cpu" && guest && <small>{RIVALS[t.rival].line}</small>}<span className="fc-off" aria-label={off.length ? `Off: ${off.map((k) => NAMES[k]).join(", ")}` : undefined}>{off.map((k) => <Man key={k} t={t} side={side} k={k} />)}</span></div>{t.mode === "net" && on && <em className="fc-time" data-low={low || undefined}><i style={{ width: `${(t.clock / 60) * 100}%` }} />{low && <b>{t.clock}</b>}</em>}{words && <q>{words}</q>}</div>;
}
function Words({ t }: { t: Table }) {
  const [a, b] = t.words, warn = t.danger && t.chosen < 0; if (!t.ready && !t.broken) return <div className="fc-words"><b>Setting the men out</b></div>; if (t.broken) return <div className="fc-words"><b>The picture will not open</b><span>Close the page and open it again.</span></div>; if (t.over && t.mode !== "puzzle") return <div className="fc-words fc-hushed"><b>{t.over.title}</b><span>{t.over.line}</span></div>;
  const p = t.mode === "puzzle", day = !!t.puzzle?.day, more = t.puzzle && t.puzzle.i + 1 < PACK.length; return <div className={`fc-words${warn ? " fc-warn" : ""}`} role="status"><b>{a}</b>{b && <span>{b}</span>}
    {p && t.wrong && <p><button className="fc-go" onClick={() => t.again()}>Try again</button>{t.fails > 1 && <button className="fc-alt" onClick={() => void t.answer()}>Show me</button>}</p>}{p && t.done && <p><button className="fc-go" onClick={() => (day || !more ? t.open("puzzles") : t.book(t.puzzle!.i + 1))}>{day || !more ? "More puzzles" : "Next puzzle"}</button></p>}{t.canClaim && <p><button className="fc-go" onClick={() => t.claim()}>Take the win</button></p>}</div>;
}
/** one light for each turn you have in this puzzle */
function Steps({ t }: { t: Table }) { const n = t.puzzle?.n ?? 2; return <span className="fc-studs">{Array.from({ length: n }, (_, i) => <i key={i} data-on={t.done || i < n - t.left || undefined} />)}</span>; }
function School({ t }: { t: Table }) { return <div className="fc-row6"><ol>{LESSONS.map((l, i) => <li key={l.k} data-on={i === t.lesson || undefined} data-done={i < t.lesson || undefined}><Man t={t} side={0} k={l.k} />{i < t.lesson && <Icon d="tick" s={20} />}</li>)}</ol><button className="fc-alt" onClick={() => t.skip()}>Skip</button></div>; }
function Shout({ t }: { t: Table }) { if (!t.shout) return null; const red = t.scorer === 1 && t.mode !== "learn"; return <div className="fc-shout" data-red={red || undefined} data-long={t.shout.length > 5 || undefined} role="status"><b>{t.shout}</b></div>; }

const where = (s: number) => (s >= GOAL ? "" : `${"ABCDEFG"[s % W]}${Math.floor(s / W) + 1}`);
/** every turn so far; press one to look at it */
function Moves({ t }: { t: Table }) {
  const list = t.lines, box = useRef<HTMLDivElement>(null), turnsList: { side: Side; l: Line[] }[] = []; for (const l of list) { const q = turnsList[turnsList.length - 1]; if (l.pass && q) q.l.push(l); else turnsList.push({ side: l.side, l: [l] }); } useEffect(() => { const b = box.current; if (!b) return; if (t.past === null) b.scrollTop = b.scrollHeight; else b.querySelector("[data-now]")?.scrollIntoView({ block: "nearest" }); }, [t, list.length, t.past]); const now = t.past ?? list.length;
  return <div className="fc-moves" data-none={!list.length || undefined}><div ref={box}>{turnsList.map((q, i) => { const end = q.l[q.l.length - 1]; return <button key={i} data-red={q.side || undefined} data-goal={end.what === "goal" || undefined} data-now={(now >= q.l[0].n && now <= end.n) || undefined} onClick={() => t.lookAt(end.n)}><i>{i + 1}</i>{q.l.map((l) => <span key={l.n}>{(!l.pass || l.what !== "goal") && <Man t={t} side={q.side} k={l.kind} />}{l.what === "pass" ? "\u2192" : l.what === "take" ? <><u>x</u><Man t={t} side={(1 - q.side) as Side} k={l.hit} />{where(l.to)}</> : l.what === "goal" ? <b>GOAL {l.score[0]}-{l.score[1]}</b> : where(l.to)}</span>)}</button>; })}</div>
    <nav><button onClick={() => t.lookAt(0)} disabled={!t.canLook || now === 0} aria-label="First move"><Icon d="first" s={22} /></button><button onClick={() => t.lookBy(-1)} disabled={!t.canLook || now === 0} aria-label="One back"><Icon d="prev" s={22} /></button><button onClick={() => t.lookBy(1)} disabled={t.past === null} aria-label="One on"><Icon d="next" s={22} /></button><button onClick={() => t.lookAt(null)} disabled={t.past === null} aria-label="Now"><Icon d="last" s={22} /></button></nav></div>;
}
function Result({ t }: { t: Table }) {
  const o = t.over!, next = t.mode === "cpu" && o.win ? RIVALS[t.rival + 1] : null, net = t.mode === "net", him = t.net?.him, name = t.net?.seat?.name ?? "", red = net ? (o.win ? t.me === 1 : t.me === 0) : t.mode === "two" ? o.title.startsWith("Red") : !o.win;
  return <section className="fc-result" data-red={red || undefined} aria-label={o.title}><h1>{o.title}</h1><strong>{/^\d/.test(o.line) ? o.line : <small>{o.line}</small>}</strong><dl>{o.facts.map(([a, b]) => <div key={a}><dd>{b}</dd><dt>{a}</dt></div>)}</dl>
    {next && <p className="fc-nexts"><Bust t={t} i={t.rival + 1} /><span><b>{next.name}</b> {t.rival + 1 === 5 ? "want" : "wants"} a game.</span></p>}{t.mode === "cpu" && o.win && !next && <p className="fc-nexts"><span><b>The cup is yours.</b> Nobody left to beat.</span></p>}{net && <p className="fc-nexts"><span>{!him ? `${name} has gone.` : t.net!.ready ? `Waiting for ${name}.` : t.net!.hisReady ? <><b>{name}</b> wants another game.</> : `${t.save.met[0]} won, ${t.save.met[1]} lost online.`}</span></p>}
    {net && <Swing t={t} name={name} />}
    <div className="fc-acts">{next ? <button className="fc-go" onClick={() => t.meet(t.rival + 1)}>Play {next.name}</button> : net ? <button className="fc-go" disabled={!him || t.net!.ready} onClick={() => t.again()}>Play again</button> : <button className="fc-go" onClick={() => t.again()}>{t.mode === "cpu" && !o.win ? "Get him back" : "Play again"}</button>}{/^\d/.test(o.line) && <button className="fc-alt" onClick={() => void t.replay()}>See the goal</button>}{next ? <button className="fc-alt" onClick={() => t.again()}>Again</button> : null}<button className="fc-alt" onClick={() => t.home()}>Leave</button></div></section>;
}
/** what the match did to your rating. Says a number only when the site has written it down */
function Swing({ t, name }: { t: Table; name: string }) {
  const s = t.swing; if (!s || s === "friendly") return <p className="fc-swing"><span>Friendly game. Not rated.</span></p>; if (s === "waiting") return <p className="fc-swing"><span>Your rating waits for {name}. Ten minutes at most.</span></p>; if (s === "void") return <p className="fc-swing"><span>This game does not count.</span></p>;
  const up = s.after - s.before; return <div className="fc-swing" data-up={up > 0 || undefined} aria-label={`Rating ${s.before} before, ${s.after} now`}><small>Rating</small><i>{s.before}</i><Icon d="next" s={24} /><b>{s.after}</b><em>{up > 0 ? `+${up}` : `\u2212${-up}`}</em></div>;
}
