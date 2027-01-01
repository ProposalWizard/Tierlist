"use client";
/** Football Chess: a chess table in the park with a goal at each end. The page around the board; the game itself is table.ts. */
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { asset } from "@/lib/gameAsset";
import { RIVALS } from "@/lib/footballchess/ladder";
import { LINES, NAMES, type Kind } from "@/lib/footballchess/rules";
import { PACK } from "@/lib/footballchess/puzzles";
import { HOW, Table, today } from "./table";
import "./footballchess.css";

let font = false;
function useFont() { useEffect(() => { if (font || typeof FontFace === "undefined") return; font = true; new FontFace("FcRokkitt", `url(${asset("/footballchess/fonts/rokkitt.woff2")})`, { weight: "500 800", display: "swap" }).load().then((f) => document.fonts.add(f)).catch(() => undefined); }, []); }

export default function FootballChess() {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), top = useRef<HTMLDivElement>(null), foot = useRef<HTMLDivElement>(null), [t, setT] = useState<Table | null>(null); useFont();
  useEffect(() => {
    const g = new Table(), el = canvas.current!; setT(g); if (new URLSearchParams(location.search).has("test")) (window as unknown as { chess?: Table }).chess = g; void g.start(el);
    const down = (e: PointerEvent) => { e.preventDefault(); const r = el.getBoundingClientRect(); g.tap(e.clientX - r.left, e.clientY - r.top); }, hide = () => g.sound.hush(document.hidden), stop = (e: Event) => e.preventDefault();
    el.addEventListener("pointerdown", down); el.addEventListener("contextmenu", stop); document.addEventListener("visibilitychange", hide); return () => { el.removeEventListener("pointerdown", down); el.removeEventListener("contextmenu", stop); document.removeEventListener("visibilitychange", hide); g.dispose(); };
  }, []);
  useLayoutEffect(() => { if (!t) return; const go = () => { const r = root.current; if (r) t.fit(r.clientWidth, r.clientHeight, (top.current?.offsetHeight ?? 0) + 4, (foot.current?.offsetHeight ?? 0) + 4); }; go(); const ro = new ResizeObserver(go); ro.observe(root.current!); if (foot.current) ro.observe(foot.current); return () => ro.disconnect(); }, [t]);
  return <div ref={root} className="fc" data-star-game><canvas ref={canvas} aria-label="The board" /><div ref={top} className="fc-top">{t && <Top t={t} />}</div><div ref={foot} className="fc-foot">{t && <Foot t={t} />}</div>{t && <Over t={t} />}</div>;
}
const useTable = (t: Table) => useSyncExternalStore(t.hear, () => t.version, () => 0);

/** A cast sign: cream enamel, a green line round it, a screw in each corner. */
function Sign({ children, className = "" }: { children: ReactNode; className?: string }) { return <div className={`fc-sign ${className}`}>{["a", "b", "c", "d"].map((k) => <i key={k} data-k={k} />)}{children}</div>; }
const Icon = ({ d, s = 26 }: { d: string; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" aria-hidden><path d={d} /></svg>;
const BACK = "M9 7H15.500a4.500 4.500 0 0 1 0 9.500H7M10 3 6 7l4 4", MENU = "M4 6.500h16M4 12h16M4 17.500h16", CLOSE = "M5.500 5.500l13 13M18.500 5.500l-13 13", TICK = "M5 12.500l4.500 4.500L19 7.500";

function Top({ t }: { t: Table }) {
  useTable(t); const q = t.mode === "puzzle", s = t.g.score, red = t.mode === "cpu" ? RIVALS[t.rival].name : "Red", mine = t.mode === "two" ? "Pale" : "You";
  return <><button className="fc-key" onClick={() => t.open("menu")} aria-label="Menu" disabled={!t.ready}><Icon d={MENU} /></button><Sign className="fc-score">{t.mode === "learn" ? <b className="fc-name">Football Chess</b> : q ? <b className="fc-name">{t.puzzle?.day ? "Today\u2019s puzzle" : `Puzzle ${(t.puzzle?.i ?? 0) + 1}`}</b> : <><span data-on={(t.g.turn === 0 && !t.over) || undefined}><em className="fc-pale" />{mine}</span><strong>{s[0]}<u />{s[1]}</strong><span data-on={(t.g.turn === 1 && !t.over) || undefined}>{red}<em className="fc-red" /></span></>}</Sign><button className="fc-key" onClick={() => t.undo()} disabled={!t.canUndo} aria-label="Take back"><Icon d={BACK} /></button></>;
}
function Foot({ t }: { t: Table }) {
  useTable(t); const [a, b] = t.words, warn = t.danger && t.chosen < 0 && t.mode !== "puzzle"; if (!t.ready && !t.broken) return <Sign className="fc-plate"><b>Setting the men out</b></Sign>; if (t.broken) return <Sign className="fc-plate"><b>The picture will not open</b><span>Close the page and open it again.</span></Sign>;
  const p = t.mode === "puzzle", first = t.save.beat + 1; return <Sign className={`fc-plate${warn ? " fc-warn" : ""}`}><div><b>{a}</b>{b && <span>{b}</span>}</div>
    {t.over && <p>{t.mode === "cpu" && t.over.win && RIVALS[t.rival + 1] ? <><button className="fc-go" onClick={() => t.meet(t.rival + 1)}>Play {RIVALS[t.rival + 1].name}</button><button className="fc-alt" onClick={() => t.again()}>Again</button></> : <><button className="fc-go" onClick={() => t.again()}>Play again</button><button className="fc-alt" onClick={() => t.open("rivals")}>{first ? "Rivals" : "Others"}</button></>}</p>}
    {p && t.wrong && <p><button className="fc-go" onClick={() => t.again()}>Try again</button>{t.fails > 1 && <button className="fc-alt" onClick={() => void t.show()}>Show me</button>}</p>}
    {p && t.done && <p><button className="fc-go" onClick={() => (t.puzzle?.day ? t.open("puzzles") : t.puzzle!.i + 1 < PACK.length ? t.book(t.puzzle!.i + 1) : t.open("puzzles"))}>{t.puzzle?.day ? "More puzzles" : "Next puzzle"}</button></p>}</Sign>;
}
function Over({ t }: { t: Table }) {
  useTable(t); return <>{t.shout && <div className={`fc-shout${t.scorer ? " fc-high" : ""}`} role="status"><b>{t.shout}</b></div>}{t.hand && t.page === "table" && <svg className="fc-hand" style={{ left: t.hand.x, top: t.hand.y }} width="54" height="64" viewBox="0 0 54 64" aria-hidden><path d="M20 5c4 0 6 3 6 6v17l3-1c3-1 6 0 7 2 3-1 6 0 7 3 4-1 7 2 7 6v9c0 9-6 15-15 15h-5c-6 0-10-3-13-8L6 40c-2-4 3-8 7-5l2 3V11c0-3 2-6 5-6Z" fill="#fbf3dc" stroke="#17402c" strokeWidth="3" strokeLinejoin="round" /><path d="M27 29v8M36 31v7M43 34v5" stroke="#17402c" strokeWidth="2.500" strokeLinecap="round" /></svg>}{t.page !== "table" && <Page t={t} />}</>;
}

function Page({ t }: { t: Table }) {
  const title = { menu: "Football Chess", rivals: "Who will you play?", puzzles: "Puzzles", men: "The six men", table: "" }[t.page], live = t.mode === "learn" || (t.mode !== "puzzle" && !t.over);
  return <section className="fc-page" role="dialog" aria-label={title}><header><h1>{title}</h1><button className="fc-key" onClick={() => (t.page === "menu" ? t.back() : t.open("menu"))} aria-label={t.page === "menu" ? "Close" : "Back"}><Icon d={CLOSE} /></button></header>
    {t.page === "menu" && <Menu t={t} live={live} />}{t.page === "rivals" && <Rivals t={t} />}{t.page === "puzzles" && <Puzzles t={t} />}{t.page === "men" && <Men t={t} />}</section>;
}
function Row({ face, title, line, onClick, tag, off }: { face?: string; title: string; line: string; onClick: () => void; tag?: ReactNode; off?: boolean }) { return <button className="fc-row" onClick={onClick} disabled={off}>{face !== undefined && <img src={face} alt="" draggable={false} />}<span><b>{title}</b><small>{line}</small></span>{tag}</button>; }
function Menu({ t, live }: { t: Table; live: boolean }) {
  const next = Math.min(t.save.beat + 1, RIVALS.length - 1), day = t.save.days[today()]; return <div className="fc-list">
    {t.mode === "puzzle" && t.save.game ? <Row face={t.faces[6]} title="Carry on" line={t.save.game.mode === "two" ? "Your two-player game" : `Your game with ${RIVALS[t.save.game.rival].name}`} onClick={() => t.resume()} /> : live ? <Row face={t.faces[6]} title="Carry on" line={t.mode === "cpu" ? `Your game with ${RIVALS[t.rival].name}` : "Back to the board"} onClick={() => t.back()} /> : null}
    <Row face={t.faces[RIVALS[next].face - 1]} title="Play the regulars" line={`${t.save.beat + 1} of ${RIVALS.length} beaten`} onClick={() => t.open("rivals")} /><Row face={t.faces[9]} title={"Today\u2019s puzzle"} line={day === 1 ? "Solved" : day === 2 ? "Shown to you" : "Score whatever red does"} onClick={() => t.daily()} tag={day === 1 ? <i className="fc-tick"><Icon d={TICK} /></i> : undefined} />
    <Row face={t.faces[10]} title="Puzzle book" line={`${t.save.solved.length} of ${PACK.length} solved`} onClick={() => t.open("puzzles")} /><Row face={t.faces[2]} title="Two players" line="On this phone, turn by turn" onClick={() => t.two()} /><Row face={t.faces[11]} title="The six men" line="How each one moves, and the rules" onClick={() => t.open("men")} />
    <button className="fc-alt" onClick={() => t.mute()}>Sound {t.save.sound ? "on" : "off"}</button></div>;
}
function Rivals({ t }: { t: Table }) { return <div className="fc-list">{RIVALS.map((r, i) => { const beaten = i <= t.save.beat || (t.save.wins[i] ?? 0) > 0, shut = i > t.save.beat + 1; return <Row key={r.name} face={t.faces[r.face - 1]} title={r.name} line={shut ? `Beat ${RIVALS[i - 1].name} first` : r.line} off={shut} onClick={() => t.meet(i)} tag={beaten ? <i className="fc-tick"><Icon d={TICK} /></i> : undefined} />; })}</div>; }
function Puzzles({ t }: { t: Table }) {
  const day = t.save.days[today()], block = (n: string) => { const out: ReactNode[] = []; PACK.forEach((p, i) => { if (p[0] === n) out.push(<button key={i} data-done={t.save.solved.includes(i) || undefined} onClick={() => t.book(i)} aria-label={`Puzzle ${i + 1}`}>{i + 1}</button>); }); return <div className="fc-nums">{out}</div>; };
  return <div className="fc-list"><Row face={t.faces[9]} title={"Today\u2019s puzzle"} line={day === 1 ? "Solved" : day === 2 ? "Shown to you" : "A new one every day"} onClick={() => t.daily()} tag={day === 1 ? <i className="fc-tick"><Icon d={TICK} /></i> : undefined} /><h2>Score in two</h2>{block("2")}<h2>Score in three</h2>{block("3")}</div>;
}
/** His lines on a small board. */
function Lines({ k }: { k: Kind }) { const { dirs, run } = LINES[k], on = new Set<string>(); for (const [x, y] of dirs) for (let i = 1; i <= Math.min(run, 2); i++) on.add(`${x * i},${-y * i}`); return <svg className="fc-lines" viewBox="0 0 50 50" width="84" height="84" aria-hidden>{Array.from({ length: 25 }, (_, i) => { const x = (i % 5) - 2, y = Math.floor(i / 5) - 2; return <g key={i}><rect x={(x + 2) * 10} y={(y + 2) * 10} width="10" height="10" fill={(x + y) & 1 ? "#8db684" : "#326a4c"} />{on.has(`${x},${y}`) && <circle cx={(x + 2) * 10 + 5} cy={(y + 2) * 10 + 5} r="2.700" fill="#fff" />}{!x && !y && <circle cx="25" cy="25" r="3.600" fill="#ffd75e" stroke="#17402c" strokeWidth="1.200" />}</g>; })}</svg>; }
function Men({ t }: { t: Table }) {
  return <div className="fc-list"><ul className="fc-rules"><li>Move one man a turn. First to two goals.</li><li>After a goal everybody comes back. The side that let it in has the ball, the scorers move first.</li><li>Land on a rival and he is off until the next goal. If he had the ball, it is yours.</li><li>The man on the ball can take one step, pass along his lines, or shoot along them.</li><li>Pass, and you go again. Two passes a turn at most.</li><li>No goal in eight turns each: the keepers go off. Then more men, every four.</li></ul>
    {([6, 3, 4, 5, 2, 1] as Kind[]).map((k) => <div key={k} className="fc-man"><img src={t.faces[5 + k]} alt="" draggable={false} /><span><b>{NAMES[k]}</b><small>{HOW[k]}</small></span><Lines k={k} /></div>)}<button className="fc-go" onClick={() => t.learn()}>Show me the first goal again</button></div>;
}
