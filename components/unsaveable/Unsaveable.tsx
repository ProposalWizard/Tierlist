"use client";
/**
 * Unsaveable: name a footballer who fits both labels. The keeper knows the
 * obvious names, so go rarer. Nine squares, ninety (fast) minutes, once a day.
 *
 * Runs wholly in the browser and imports nothing from next/, so the same file
 * makes the site's page and the stand-alone one (tools/play-page).
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { asset } from "@/lib/gameAsset";
import "./unsaveable.css";
import { condition } from "@/lib/unsaveable/data";
import { loadEverything, type Everything } from "@/lib/unsaveable/load";
import { TIERS } from "@/lib/unsaveable/rules";
import { dayNumber, gridFor, keeperFor, type Keeper as KeeperInfo } from "@/lib/unsaveable/grids";
import { CORNERS, duel, goalsFrom, keysOf, newGame, rankFor, totals, type Game } from "@/lib/unsaveable/game";
import { bestScore, readSave, streak, writeSave, type Save } from "@/lib/unsaveable/save";
import { cleanName, openDare, packDare, type Dare } from "@/lib/unsaveable/link";
import { boardGame, DIVISIONS, division, nextBoard, openBoards, STARS, starsFor, starsOf, topDivision, type Board } from "@/lib/unsaveable/boards";
import { Sound } from "@/lib/unsaveable/sound";
import { hushed } from "@/lib/unsaveable/hush";
import { Arrow, AskIcon, bigOf, Cross, Glove, Label, ListIcon, Lock, MoreIcon, ShirtIcon, SoundIcon, Star, Tile } from "./Labels";
import Match from "./Match";

export interface MatchSetup { daily: boolean; n: number; keeper: KeeperInfo; game: Game; ms: number; over: boolean; dare: Dare | null; /** a board of "Play on", and the top division when it started */ board?: Board; top?: number }

/** True on the stand-alone page: links back to the site would lead nowhere yet. */
const alone = () => !!(globalThis as { __KIB_ASSETS?: string }).__KIB_ASSETS;
const SITE = "knowitball.co.uk/unsaveable";

export default function Unsaveable() {
  const [all, setAll] = useState<Everything | null>(null);
  const [failed, setFailed] = useState(false);
  const [save, setSaveNow] = useState<Save | null>(null);
  const [match, setMatch] = useState<MatchSetup | null>(null);
  const [page, setPage] = useState<"home" | "how" | "players" | "boards">("home");
  const [dare, setDare] = useState<Dare | null>(null);
  const [today, setToday] = useState(1);
  const [wants, setWants] = useState<(() => void) | null>(null);
  const snd = useRef<Sound>();
  if (!snd.current) snd.current = new Sound();

  const setSave = useCallback((f: (s: Save) => Save) => setSaveNow((s) => { const n = f(s ?? readSave()); writeSave(n); return n; }), []);
  const load = useCallback(() => { setFailed(false); loadEverything().then(setAll).catch(() => setFailed(true)); }, []);
  useEffect(() => {
    const s = readSave();
    setSaveNow(s);
    snd.current!.on = s.sound;
    setToday(dayNumber());
    setDare(openDare(new URLSearchParams(location.search).get("vs")));
    load();
    const back = () => { if (!document.hidden) setToday(dayNumber()); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [load]);

  const open = (daily: boolean, n: number, vs: Dare | null) => {
    if (!all || !save) return;
    snd.current!.wake();
    const keeper = keeperFor(n, daily), done = daily ? save.days[n] : undefined;
    const half = daily && save.half?.n === n ? save.half : null;
    const game = newGame(all.players, gridFor(all.grids, n, daily), keeper, done?.keys ?? half?.keys ?? null);
    setMatch({ daily, n, keeper, game, ms: half?.ms ?? 180_000, over: !!done, dare: vs });
    setPage("home");
  };
  const openBoard = (b: Board) => {
    if (!all || !save) return;
    snd.current!.wake();
    setMatch({ daily: false, n: b.at, keeper: DIVISIONS[b.div].keeper, game: boardGame(all.players, b), ms: 180_000, over: false, dare: null, board: b, top: topDivision(all.boards, save) });
    setPage("boards");
  };
  /** Off the pitch first, so the same board can start again. */
  const then = (f: () => void) => { setMatch(null); setTimeout(f); };
  const sound = () => setSave((s) => { snd.current!.on = !s.sound; snd.current!.wake(); return { ...s, sound: !s.sound }; });

  const done = save?.days[today];
  const play = (go: () => void) => { if (save && !save.half && !Object.keys(save.days).length && !Object.keys(save.book).length && page !== "how") { setWants(() => go); setPage("how"); } else go(); };

  if (match && all && save) {
    return (
      <Shell>
        <Match key={match.board?.id ?? `${match.daily}${match.n}`} m={match} all={all} snd={snd.current} soundOn={save.sound} onSound={sound}
          onHalf={(ms) => { if (match.daily) setSave((s) => ({ ...s, half: { n: match.n, ms, keys: keysOf(match.game) } })); }}
          onEnd={() => {
            const t = totals(match.game.goals);
            setSave((s) => {
              const book = { ...s.book };
              for (const g of match.game.goals) if (g) {
                const k = keysOf({ squares: [], goals: [g] })[0]!, had = book[k], i = TIERS.indexOf(g.tier);
                book[k] = [g.p.name, Math.max(i, had?.[1] ?? 0), (had?.[2] ?? 0) + 1];
              }
              const days = match.daily && !s.days[match.n] ? { ...s.days, [match.n]: { pts: t.pts, goals: t.scored, lines: t.lines, keys: keysOf(match.game) } } : s.days;
              if (match.board) { const id = match.board.id, had = s.ladder[id] ?? [0, 0]; return { ...s, book, ladder: { ...s.ladder, [id]: [Math.max(had[0], starsFor(t.scored)), Math.max(had[1], t.pts)] } }; }
              return { ...s, book, days, half: match.daily ? null : s.half, practice: match.daily ? s.practice : Math.max(s.practice, match.n + 1) };
            });
          }}
          onHome={() => { setMatch(null); setDare(null); }}
          panel={(answers) => match.board ? <BoardResult m={match} b={match.board} all={all} save={save} onAnswers={answers} play={(b) => then(() => openBoard(b))} list={() => setMatch(null)} />
            : <Result m={match} save={save} today={today} setSave={setSave} onAnswers={answers} onPlayOn={all.boards.length ? () => { setMatch(null); setDare(null); setPage("boards"); } : undefined} snd={snd.current!} />}
          duel={match.dare ? (close) => <Duel m={match} dare={match.dare!} close={close} snd={snd.current!} /> : undefined}
        />
      </Shell>
    );
  }
  if (page === "how") return <Shell><How ready={!!all} go={() => { const g = wants; setWants(null); if (g) g(); else setPage("home"); }} first={!!wants} /></Shell>;
  if (page === "players" && save) return <Shell><Players save={save} back={() => setPage("home")} /></Shell>;

  if (page === "boards" && save && all) return <Shell><Boards all={all} save={save} play={(b) => play(() => openBoard(b))} random={() => play(() => open(false, save.practice, null))} back={() => setPage("home")} /></Shell>;

  const k = keeperFor(dare?.n ?? today, dare?.daily ?? true), run = save ? streak(save, today) : 0, best = save ? bestScore(save) : 0, ready = !!all && !!save;
  const on = () => setPage("boards"), daily = () => play(() => open(true, today, null));
  const [say, go] = !ready ? ["Loading", undefined] : dare ? ["Take the dare", () => play(() => open(dare.daily, dare.n, dare))] : done ? ["Play on", on] : [save.half?.n === today ? "Carry on" : "Kick off", daily];
  return (
    <Shell>
      <div className="us-home">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="us-hero" src={asset("/unsaveable/img/home.webp")} alt="" />
        <div className="us-rain" />
        <header className="us-bar">
          {alone() ? (all && !dare ? <button className="us-demo" onClick={() => setDare(demoDare(all, today))}>Try a dare</button> : <span />) : <a className="us-ic" href="/games" aria-label="All games"><Arrow /></a>}
          <button className="us-ic" onClick={sound} aria-label={save?.sound === false ? "Sound is off" : "Sound is on"}><SoundIcon on={save?.sound !== false} /></button>
        </header>
        <div className="us-head">
          <h1 className="us-title" aria-label="Unsaveable"><i>UN</i>SAVEABLE</h1>
          <p className="us-tag">Name a footballer the keeper won&apos;t think of</p>
        </div>
        <div className="us-low">
          {dare ? <Third small="Beat" big={dare.pts} name={`${dare.from} dares you`} line="Same grid, same keeper" />
            : done ? <Third small="Match" big={today} name={`${done.pts} points`} line={rankFor(done.pts).name} />
              : <Third small="Match" big={today} name={`In goal: ${k.name}`} line={`Saves the ${k.knows > 1 ? `${k.knows} most obvious names` : "most obvious name"}`} gloves={k.knows} />}
          {failed ? <><p className="us-err">The players did not load. Check your signal.</p><button className="us-btn" onClick={load}><span>Try again</span></button></>
            : <button className="us-btn" disabled={!go} onClick={go}><span>{say}</span></button>}
          <nav className="us-nav">
            {done && !dare ? <button onClick={daily}><ListIcon />Today&apos;s answers</button> : <button onClick={on} disabled={!ready || !all?.boards.length}><MoreIcon />Play on</button>}
            <button onClick={() => setPage("players")} disabled={!save}><ShirtIcon />Your players</button>
            <button onClick={() => setPage("how")}><AskIcon />How to play</button>
          </nav>
          {(done || run > 1 || best > 0) && <p className="us-foot">{done && <Next />}{run > 1 && <span>{run} days in a row</span>}{best > 0 && <span>Best {best}</span>}</p>}
        </div>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: ReactNode }) { return <div className="us" data-star-game><div className="us-in">{children}</div></div>; }

/** The TV caption over the button: which match, and who you are up against. */
function Third({ small, big, name, line, gloves }: { small: string; big: number; name: string; line: string; gloves?: number }) {
  return <div className="us-third"><div className="n"><small>{small}</small><b>{big}</b></div><div className="w"><b>{name}</b><small>{line}</small></div>{gloves && <div className="h"><span>{[1, 2, 3, 4].map((n) => <Glove key={n} size={17} on={n <= gloves} />)}</span></div>}</div>;
}

/** A made-up mate, only on the stand-alone page, so the dare can be tried. */
function demoDare(all: Everything, today: number): Dare {
  const g = newGame(all.players, gridFor(all.grids, today, true), keeperFor(today, true));
  g.squares.forEach((s, i) => { const l = s.answers.filter((a) => a.rank > s.knows && !hushed(a.p.name)), a = l[Math.min(l.length - 1, [0, 3, 6, 1, 9, 2, 5, 0, 14][i])]; if (a && i !== 7) g.goals[i] = { p: a.p, tier: a.tier, pts: a.tier.pts * (i === 0 || i === 2 ? 2 : 1), rank: a.rank }; });
  return { daily: true, n: today, keys: keysOf(g), pts: totals(g.goals).pts, from: "Dave" };
}

/** Time to the next match: midnight in the UK. */
function Next() {
  const [t, setT] = useState("");
  useEffect(() => {
    const tick = () => {
      const [h, m, s] = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(new Date()).split(":").map(Number);
      const left = 86400 - (h * 3600 + m * 60 + s);
      setT(`${Math.floor(left / 3600)}h ${String(Math.floor((left % 3600) / 60)).padStart(2, "0")}m`);
    };
    tick();
    const id = setInterval(tick, 20_000);
    return () => clearInterval(id);
  }, []);
  return <span>Next match in {t}</span>;
}

/** What is under the goal once the whistle has gone. */
function Result({ m, save, today, setSave, onAnswers, onPlayOn, snd }: { m: MatchSetup; save: Save; today: number; setSave: (f: (s: Save) => Save) => void; onAnswers: () => void; onPlayOn?: () => void; snd: Sound }) {
  const t = totals(m.game.goals), r = rankFor(t.pts), run = streak(save, today), missed = 9 - t.scored;
  const [told, setTold] = useState("");
  const [naming, setNaming] = useState(false);
  const [me, setMe] = useState(save.me);
  const send = async (text: string, url: string) => {
    snd.play("tick", 0.7);
    try {
      if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) { await navigator.share({ text, url: url || undefined }); return; }
      await navigator.clipboard.writeText(url ? `${text}\n${url}` : text);
      setTold("Copied. Paste it to a mate");
    } catch (e) { if ((e as Error).name !== "AbortError") setTold("Could not copy it here"); }
    setTimeout(() => setTold(""), 2600);
  };
  const base = () => (alone() ? `https://${SITE}` : location.origin + location.pathname), title = `🥅 Unsaveable${m.daily ? ` ${m.n}` : ""}`;
  const rows = [0, 3, 6].map((i) => [0, 1, 2].map((j) => m.game.goals[i + j]?.tier.emoji ?? "🧤").join("")).join("\n");
  const share = () => send(`${title}: ${t.pts}\n${t.scored}-${missed} v ${m.keeper.name}\n${rows}`, m.daily ? base() : "");
  const dare = (from: string) => {
    setNaming(false); setSave((s) => ({ ...s, me: from }));
    void send(`${title}: I got ${t.pts}. Bet you can't.`, `${base()}?vs=${packDare({ daily: m.daily, n: m.n, keys: keysOf(m.game), pts: t.pts, from })}`);
  };
  return (
    <div className="us-result">
      <div className="us-score"><b>{t.pts}</b><div><strong>{r.name}</strong><i><em style={{ width: `${Math.round(r.part * 100)}%` }} /></i><small>{r.next ? `Next: ${r.next}` : "As good as it gets"}</small></div></div>
      <p className="us-line"><b>{t.scored} – {missed}</b> v {m.keeper.name}{t.lines > 0 && <> · <b>{t.lines}</b> {t.lines > 1 ? "lines" : "line"}</>}{m.daily && run > 1 && <> · <b>{run}</b> days in a row</>}</p>
      {naming ? (
        <form className="us-name" onSubmit={(e) => { e.preventDefault(); dare(cleanName(me).trim() || "Your mate"); }}>
          <input autoFocus value={me} onChange={(e) => setMe(cleanName(e.target.value))} placeholder="Your name" aria-label="Your name on the dare" maxLength={12} />
          <button className="us-btn"><span>Send</span></button>
        </form>
      ) : (
        <>{onPlayOn && <button className="us-btn" onClick={onPlayOn}><span>Play on</span></button>}<div className="us-two">
          <button className={`us-btn${onPlayOn ? " dark" : ""}`} onClick={() => (save.me ? dare(save.me) : setNaming(true))}><span>Dare a mate</span></button>
          <button className="us-btn dark" onClick={share}><span>Share</span></button>
        </div></>
      )}
      <div className="us-two small"><button className="us-txt" onClick={onAnswers}>The answers</button>{told ? <span>{told}</span> : m.daily ? <Next /> : <span />}</div>
    </div>
  );
}

/** The end of a board: its stars, and straight on to the next one. */
function BoardResult({ m, b, all, save, onAnswers, play, list }: { m: MatchSetup; b: Board; all: Everything; save: Save; onAnswers: () => void; play: (b: Board) => void; list: () => void }) {
  const t = totals(m.game.goals), won = starsFor(t.scored), next = nextBoard(all.boards, save, b), up = topDivision(all.boards, save);
  const said = up > (m.top ?? up) ? `${DIVISIONS[up].name} is open` : ["Not this time", "You win", "Big win", "All nine"][won];
  return (
    <div className="us-result">
      <div className="us-score"><b>{t.pts}</b><div><strong>{said}</strong><small>{DIVISIONS[b.div].name}, board {b.at}</small></div></div>
      <div className="us-stars">{STARS.map((n, i) => <span key={n} className={i < won ? "on" : ""}><Star on={i < won} size={34} /><small>{n === 9 ? "All 9" : `${n} goals`}</small></span>)}</div>
      {won && next ? <button className="us-btn" onClick={() => play(next)}><span>Next board</span></button> : <button className="us-btn" onClick={() => play(b)}><span>{won ? "Play it again" : "Try again"}</span></button>}
      <div className="us-two small three"><button className="us-txt" onClick={onAnswers}>The answers</button><button className="us-txt" onClick={list}>All boards</button>{won && next ? <button className="us-txt" onClick={() => play(b)}>Again</button> : next ? <button className="us-txt" onClick={() => play(next)}>Next board</button> : null}</div>
    </div>
  );
}

/** "Play on": nine divisions, one to a page. */
function Boards({ all, save, play, random, back }: { all: Everything; save: Save; play: (b: Board) => void; random: () => void; back: () => void }) {
  const top = topDivision(all.boards, save), next = nextBoard(all.boards, save), [at, setAt] = useState(next?.div ?? top);
  const d = division(all.boards, save, at), open = openBoards(all.boards, save, at), shut = at > top, before = at ? division(all.boards, save, at - 1) : null, k = DIVISIONS[at].keeper;
  const here = next?.div === at ? next : d.boards.find((b) => open.has(b.id) && !starsOf(save, b)) ?? null, after = DIVISIONS[at + 1];
  const bar = shut ? { t: `Win stars in ${DIVISIONS[at - 1].name} to open this`, w: at - 1 > top ? 0 : before!.part } : after && at === top ? { t: `Win stars to open ${after.name}`, w: d.part } : { t: `${d.stars} of ${d.most} stars`, w: d.stars / d.most };
  return (
    <div className="us-page us-boards">
      <header><button className="us-ic" onClick={back} aria-label="Back"><Arrow /></button><h2>Play on</h2><span />
        <nav>{DIVISIONS.map((x, i) => <button key={x.name} className={`${i === at ? "on " : ""}${i > top ? "shut" : ""}`} onClick={() => setAt(i)} aria-label={x.name} />)}</nav>
      </header>
      <div className="us-div">
        <button className="us-ic" onClick={() => setAt(at - 1)} disabled={!at} aria-label="Division before"><Arrow /></button>
        <div><h3>{DIVISIONS[at].name}</h3><p>{k.name}<span>{[1, 2, 3, 4].map((n) => <Glove key={n} size={16} on={n <= k.knows} />)}</span></p></div>
        <button className="us-ic flip" onClick={() => setAt(at + 1)} disabled={!after} aria-label="Next division"><Arrow /></button>
      </div>
      <div className="us-goal"><small>{bar.t}</small><i><em style={{ width: `${Math.round(bar.w * 100)}%` }} /></i></div>
      <div className="us-map">{d.boards.map((b) => { const s = starsOf(save, b), can = open.has(b.id); return (
        <button key={b.id} disabled={!can} className={`${can ? "" : "shut"}${b === here ? " now" : ""}${b.fixed ? " old" : ""}${s ? " won" : ""}`} onClick={() => play(b)} aria-label={`Board ${b.at}${b.fixed ? ", a classic" : ""}${can ? `, ${s} stars` : ", locked"}`}>
          {can ? <><b>{b.at}</b><span>{[1, 2, 3].map((n) => <Star key={n} on={n <= s} size={15} />)}</span></> : <Lock />}{b.fixed && <small>Classic</small>}
        </button>); })}</div>
      <footer><button className="us-btn" disabled={!here} onClick={here ? () => play(here) : undefined}><span>{here ? `Play board ${here.at}` : shut ? "Not open yet" : "All won"}</span></button><button className="us-txt" onClick={random}>Random board</button></footer>
    </div>
  );
}

/** You and a mate on the same grid, square by square: the rarer name takes it. */
function Duel({ m, dare, close, snd }: { m: MatchSetup; dare: Dare; close: () => void; snd: Sound }) {
  const theirs = useMemo(() => goalsFrom(m.game, dare.keys), [m, dare]), d = useMemo(() => duel(m.game.goals, theirs), [m, theirs]);
  const [up, setUp] = useState(0);
  useEffect(() => {
    if (up >= 10) return;
    const id = setTimeout(() => { setUp((n) => n + 1); if (up < 9) snd.play(d.marks[up] === 1 ? "net" : "save", 0.4, 1 + up * 0.03); else snd.play(d.won > 0 ? "roar" : "groan", 0.6); }, up ? 420 : 500);
    return () => clearTimeout(id);
  }, [up, d, snd]);
  const n = (w: number) => d.marks.slice(0, up).filter((x) => x === w).length, end = up >= 10;
  return (
    <div className="us-page us-duel" onClick={() => setUp(10)}>
      <header><button className="us-ic" onClick={(e) => { e.stopPropagation(); close(); }} aria-label="Close"><Cross /></button><h2>{!end ? "The rarer name takes the square" : d.won > 0 ? "You win" : d.won < 0 ? `${dare.from} wins` : "All square"}</h2></header>
      <div className="us-vs"><div className="us-bug"><span className="who"><b>You</b></span><span className={`num${end && d.won > 0 ? " win" : ""}`}><b>{n(1)}</b></span><span className={`num${end && d.won < 0 ? " win" : ""}`}><b>{n(2)}</b></span><span className="who"><b>{dare.from}</b></span></div></div>
      <div className="us-board">
        {d.marks.map((w, i) => { const s = m.game.squares[i]; return (
          <div key={i} className={`us-duo${i < up ? " up" : ""}`}>
            <b className={w === 1 ? "on" : ""}>{i < up ? m.game.goals[i]?.p.name ?? "–" : ""}</b><small>{bigOf(condition(s.side))} + {bigOf(condition(s.top))}</small><b className={w === 2 ? "on" : ""}>{i < up ? theirs[i]?.p.name ?? "–" : ""}</b>
          </div>); })}
      </div>
      <div style={{ padding: "14px 6px 6px", visibility: end ? "visible" : "hidden" }}><button className="us-btn" onClick={(e) => { e.stopPropagation(); close(); }}><span>Back to your match</span></button></div>
    </div>
  );
}

function How({ go, first, ready }: { go: () => void; first: boolean; ready: boolean }) {
  return (
    <div className="us-page us-how">
      <header><span /><h2>How to play</h2></header>
      <ol>
        <li><div className="d a"><Label id="ars" /><i>+</i><Label id="BRA" /></div><p>Name a player who fits <b>both labels</b></p></li>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <li><div className="d k"><span><img src={asset("/unsaveable/img/k-rm.webp")} alt="" /><img src={asset("/unsaveable/img/ball.webp")} alt="" /></span></div><p>The keeper saves the <b>obvious names</b></p></li>
        <li><div className="d t">{TIERS.map((t, i) => <span key={t.id} className={`t${i}`}>{t.name}<b>{t.pts}</b></span>)}</div><p>The <b>rarer</b> the player, the better the goal</p></li>
        <li><div className="d g"><svg viewBox="0 0 120 88" aria-hidden><path d="M4 86V4h112v82" fill="none" stroke="#fff" strokeWidth="5" />{Array.from({ length: 9 }, (_, i) => <rect key={i} x={9 + (i % 3) * 34.5} y={9 + Math.floor(i / 3) * 26} width="33" height="24.500" fill={i % 4 ? "#ffffff24" : "#ffd84d"} />)}<path d="M20 17l80 60" stroke="#fff" strokeWidth="4" strokeLinecap="round" />{CORNERS.map((i) => <text key={i} x={25.500 + (i % 3) * 34.5} y="27" textAnchor="middle" fontSize="15" fontWeight="900" fill={i ? "#e6ff4d" : "#241600"} style={{ fontFamily: "UsArchivo, sans-serif" }}>×2</text>)}</svg></div><p><b>Three in a row</b> is 50 more. Top corners count <b>double</b></p></li>
      </ol>
      <button className="us-btn" onClick={go} disabled={first && !ready}><span>{!first ? "Got it" : ready ? "Kick off" : "Loading"}</span></button>
      {!first && <small className="us-cred">Facts from Wikidata and Wikipedia (CC BY-SA 4.0)</small>}
    </div>
  );
}

/** Everyone you have ever scored with, in the colour of the best goal he got you. */
function Players({ save, back }: { save: Save; back: () => void }) {
  const all = Object.values(save.book).sort((a, b) => b[1] - a[1] || b[2] - a[2] || (a[0] < b[0] ? -1 : 1));
  return (
    <div className="us-page">
      <header><button className="us-ic" onClick={back} aria-label="Back"><Arrow /></button><h2>Your players</h2></header>
      <div className="us-tally">{TIERS.map((t, i) => <span key={t.id} className={`t${i}`}><b>{all.filter((x) => x[1] === i).length}</b>{t.name}s</span>).reverse()}</div>
      {all.length ? <div className="us-cards">{all.slice(0, 600).map((x, i) => <div key={x[0] + i}><Tile name={x[0]} tier={x[1]} foot={x[2] > 1 ? `×${x[2]}` : undefined} /></div>)}</div>
        : <p className="us-empty">Everyone you score with is kept here</p>}
    </div>
  );
}
