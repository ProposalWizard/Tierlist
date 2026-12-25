"use client";
/**
 * Onion Bag: name a footballer who fits both labels. The keeper knows the
 * obvious ones, so go rarer. Nine squares, ninety (fast) minutes, once a day.
 *
 * Runs wholly in the browser and imports nothing from next/, so the same file
 * makes the site's page and the stand-alone one (tools/play-page).
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import "./onionBag.css";
import { condition } from "@/lib/onionBag/data";
import { loadEverything, type Everything } from "@/lib/onionBag/load";
import { TIERS } from "@/lib/onionBag/rules";
import { dayNumber, gridFor, keeperFor, type Keeper as KeeperInfo } from "@/lib/onionBag/grids";
import { duel, goalsFrom, keysOf, newGame, rankFor, totals, type Game } from "@/lib/onionBag/game";
import { bestScore, readSave, streak, writeSave, type Save } from "@/lib/onionBag/save";
import { cleanName, openDare, packDare, type Dare } from "@/lib/onionBag/link";
import { Sound } from "@/lib/onionBag/sound";
import { hushed } from "@/lib/onionBag/hush";
import { Keeper } from "./Keepers";
import { bigOf, CondIcon, Label, Onion } from "./Labels";
import Match from "./Match";

export interface MatchSetup { daily: boolean; n: number; keeper: KeeperInfo; game: Game; ms: number; over: boolean; dare: Dare | null }

/** True on the stand-alone page: links back to the site would lead nowhere yet. */
const alone = () => !!(globalThis as { __KIB_ASSETS?: string }).__KIB_ASSETS;
const SITE = "knowitball.co.uk/onion-bag";

export default function OnionBag() {
  const [all, setAll] = useState<Everything | null>(null);
  const [failed, setFailed] = useState(false);
  const [save, setSaveNow] = useState<Save | null>(null);
  const [match, setMatch] = useState<MatchSetup | null>(null);
  const [page, setPage] = useState<"home" | "how" | "bag">("home");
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
  const sound = () => setSave((s) => { snd.current!.on = !s.sound; snd.current!.wake(); return { ...s, sound: !s.sound }; });

  const done = save?.days[today];
  const play = (go: () => void) => { if (save && !Object.keys(save.days).length && !Object.keys(save.book).length && page !== "how") { setWants(() => go); setPage("how"); } else go(); };

  if (match && all && save) {
    return (
      <Shell>
        <Match key={`${match.daily}${match.n}`} m={match} all={all} snd={snd.current} soundOn={save.sound} onSound={sound}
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
              return { ...s, book, days, half: match.daily ? null : s.half, practice: match.daily ? s.practice : Math.max(s.practice, match.n + 1) };
            });
          }}
          onHome={() => { setMatch(null); setDare(null); }}
          panel={(answers) => <Result m={match} save={save} today={today} setSave={setSave} onAnswers={answers} onExtra={() => { const n = save.practice; setMatch(null); setTimeout(() => open(false, n, null)); }} snd={snd.current!} />}
          duel={match.dare ? (close) => <Duel m={match} dare={match.dare!} close={close} snd={snd.current!} /> : undefined}
        />
      </Shell>
    );
  }
  if (page === "how") return <Shell><How ready={!!all} go={() => { const g = wants; setWants(null); if (g) g(); else setPage("home"); }} first={!!wants} /></Shell>;
  if (page === "bag" && save) return <Shell><Bag save={save} back={() => setPage("home")} /></Shell>;

  const k = keeperFor(dare && !dare.daily ? dare.n : dare ? dare.n : today, dare ? dare.daily : true);
  const run = save ? streak(save, today) : 0;
  return (
    <Shell>
      <div className="ob-home">
        <div className="ob-awning big" />
        <a className="ob-out" href={alone() ? undefined : "/games"} aria-label="All games">{!alone() && <Arrow />}</a>
        <button className="ob-ic ob-snd" onClick={sound} aria-label={save?.sound === false ? "Sound is off" : "Sound is on"}><SoundIcon on={save?.sound !== false} /></button>
        <h1 className="ob-logo" aria-label="Onion Bag"><Bagful /></h1>
        <p className="ob-tag">Do you know your onions?</p>
        <div className="ob-stage">
          <Keeper look={k.id} pose={done && !dare ? (done.goals > 4 ? "sad" : "cheer") : "ready"} gaze={[-0.5, 0.2]} className="ob-star" />
          <div className="ob-card">
            {dare ? <><small>{dare.from} dares you</small><b>Beat {dare.pts}</b><span>{k.name} is in goal</span></>
              : done ? <><small>Bag {today} is done</small><b>{done.pts} points</b><span>{rankFor(done.pts).name}</span></>
                : <><small>In goal today</small><b>{k.name}</b><span>{k.line}</span><u>{Array.from({ length: k.knows }, (_, i) => <Mitt key={i} />)}<em>Saves the {k.knows > 1 ? `${k.knows} most obvious names` : "most obvious name"}</em></u></>}
          </div>
        </div>
        <div className="ob-go">
          {(done || run > 1 || (save && bestScore(save) > 0)) && <p className="ob-foot">{done ? <Next /> : null}{run > 1 && <span>{run} days in a row</span>}{save && bestScore(save) > 0 && <span>Best {bestScore(save)}</span>}</p>}
          {failed ? <button className="ob-btn" onClick={load}>Try again</button>
            : <button className="ob-btn" disabled={!all || !save} onClick={() => play(() => (dare ? open(dare.daily, dare.n, dare) : open(true, today, null)))}>
              {!all ? "Packing the bag…" : dare ? "Take the dare" : done ? "See the answers" : save?.half?.n === today ? "Carry on" : `Play bag ${today}`}
            </button>}
          {failed && <p className="ob-err">The players did not load. Check your signal.</p>}
          <div className="ob-row">
            <button onClick={() => all && save && play(() => open(false, save.practice, null))} disabled={!all}><b>Extra bag</b><small>as many as you like</small></button>
            <button onClick={() => setPage("bag")}><b>{Object.keys(save?.book ?? {}).length || "0"}</b><small>players in your bag</small></button>
            <button onClick={() => setPage("how")}><b>How to</b><small>play</small></button>
          </div>
          {alone() && all && !dare && <button className="ob-demo" onClick={() => setDare(demoDare(all, today))}>Try a dare from a mate</button>}
        </div>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: ReactNode }) { return <div className="ob" data-star-game><div className="ob-in">{children}</div></div>; }

/** A made-up mate, only on the stand-alone page: a mixed bag of answers to beat. */
function demoDare(all: Everything, today: number): Dare {
  const g = newGame(all.players, gridFor(all.grids, today, true), keeperFor(today, true));
  g.squares.forEach((s, i) => { const l = s.answers.filter((a) => a.rank > s.knows && !hushed(a.p.name)), a = l[Math.min(l.length - 1, [0, 3, 6, 1, 9, 2, 5, 0, 14][i])]; if (a && i !== 7) g.goals[i] = { p: a.p, tier: a.tier, pts: a.tier.pts * (i === 0 || i === 2 ? 2 : 1), rank: a.rank }; });
  return { daily: true, n: today, keys: keysOf(g), pts: totals(g.goals).pts, from: "Dave" };
}

/** Time to the next bag: midnight in the UK. */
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
  return <span>Next bag in {t}</span>;
}

/** What is under the goal once the whistle has gone. */
function Result({ m, save, today, setSave, onAnswers, onExtra, snd }: { m: MatchSetup; save: Save; today: number; setSave: (f: (s: Save) => Save) => void; onAnswers: () => void; onExtra: () => void; snd: Sound }) {
  const t = totals(m.game.goals), r = rankFor(t.pts), run = streak(save, today);
  const [told, setTold] = useState("");
  const [naming, setNaming] = useState(false);
  const [me, setMe] = useState(save.me);
  const saved = 9 - t.scored;
  const send = async (text: string, url: string) => {
    snd.play("tick", 0.7);
    try {
      if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) { await navigator.share({ text, url: url || undefined }); return; }
      await navigator.clipboard.writeText(url ? `${text}\n${url}` : text);
      setTold("Copied. Paste it to a mate.");
    } catch (e) { if ((e as Error).name !== "AbortError") setTold("Could not copy it here."); }
    setTimeout(() => setTold(""), 2600);
  };
  const base = () => (alone() ? `https://${SITE}` : location.origin + location.pathname);
  const rows = [0, 3, 6].map((i) => [0, 1, 2].map((j) => m.game.goals[i + j]?.tier.emoji ?? "🧤").join("")).join("\n");
  const share = () => send(`🧅 Onion Bag${m.daily ? ` ${m.n}` : ""}: ${t.pts}\n${t.scored}-${saved} v ${m.keeper.name}\n${rows}`, m.daily ? base() : "");
  const dareUrl = (from: string) => `${base()}?vs=${packDare({ daily: m.daily, n: m.n, keys: keysOf(m.game), pts: t.pts, from })}`;
  const dare = (from: string) => { setNaming(false); setSave((s) => ({ ...s, me: from })); void send(`🧅 I got ${t.pts} on Onion Bag${m.daily ? ` ${m.n}` : ""}. Bet you can't.`, dareUrl(from)); };
  return (
    <div className="ob-result">
      <div className="ob-score"><b>{t.pts}</b><div><strong>{r.name}</strong><i><em style={{ width: `${Math.round(r.part * 100)}%` }} /></i><small>{r.next ? `Next: ${r.next}` : "Top of the pile"}</small></div></div>
      <p className="ob-line"><b>{t.scored} – {saved}</b> v {m.keeper.name}{t.lines > 0 && <> · <b>{t.lines}</b> {t.lines > 1 ? "lines" : "line"}</>}{m.daily && run > 1 && <> · <b>{run}</b> days in a row</>}</p>
      <button className="ob-seen" onClick={onAnswers}>Tap a square to see who you could have had</button>
      {naming ? (
        <form className="ob-name" onSubmit={(e) => { e.preventDefault(); dare(cleanName(me).trim() || "Your mate"); }}>
          <input autoFocus value={me} onChange={(e) => setMe(cleanName(e.target.value))} placeholder="Your name" aria-label="Your name on the dare" maxLength={12} />
          <button className="ob-btn sm">Send</button>
        </form>
      ) : (
        <div className="ob-two">
          <button className="ob-btn" onClick={() => (save.me ? dare(save.me) : setNaming(true))}>Dare a mate</button>
          <button className="ob-btn pap" onClick={share}>Share</button>
        </div>
      )}
      <div className="ob-two small"><button className="ob-txt" onClick={onExtra}>Extra bag</button><span>{told || (m.daily ? <Next /> : "")}</span></div>
    </div>
  );
}

/** You and a mate on the same bag, square by square: the rarer name takes it. */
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
    <div className="ob-full ob-duel" onClick={() => setUp(10)}>
      <header><button className="ob-ic" onClick={(e) => { e.stopPropagation(); close(); }} aria-label="Close"><Cross /></button><h2>{end ? (d.won > 0 ? "You win!" : d.won < 0 ? `${dare.from} wins` : "All square") : `You v ${dare.from}`}</h2></header>
      <div className="ob-vs"><span className={end && d.won > 0 ? "win" : ""}><Onion size={54} face /><b>{n(1)}</b><small>You</small></span><span className={end && d.won < 0 ? "win" : ""}><b>{n(2)}</b><Keeper look="mate" pose={end ? (d.won < 0 ? "cheer" : "sad") : "ready"} style={{ width: 54 }} /><small>{dare.from}</small></span></div>
      <div className="ob-board">
        {d.marks.map((w, i) => { const a = m.game.goals[i], b = theirs[i], s = m.game.squares[i]; return (
          <div key={i} className={`ob-duo ${i < up ? `up w${w}` : ""}`}>
            <small>{bigOf(condition(s.side))} + {bigOf(condition(s.top))}</small>
            {i < up && <><b className={w === 1 ? "on" : ""}>{a?.p.name ?? "–"}</b><b className={w === 2 ? "on" : ""}>{b?.p.name ?? "–"}</b></>}
          </div>); })}
      </div>
      <p className="ob-sub">The rarer name takes the square</p>
      {end && <button className="ob-btn" onClick={(e) => { e.stopPropagation(); close(); }}>See your bag</button>}
    </div>
  );
}

function How({ go, first, ready }: { go: () => void; first: boolean; ready: boolean }) {
  return (
    <div className="ob-full ob-how">
      <h2>How to play</h2>
      <ol>
        <li><div className="ob-hp"><Label id="ars" tilt={-3} /><i>+</i><Label id="BRA" tilt={2} /></div><p>Name a player who fits <b>both labels</b></p></li>
        <li><div className="ob-hp"><Keeper look="spud" pose="cheer" style={{ width: 74 }} /><div className="ob-say s">Everyone says him!</div></div><p>The keeper saves the <b>obvious names</b>. Go rarer to score</p></li>
        <li><div className="ob-hp t">{TIERS.map((t) => <span key={t.id} style={{ background: t.colour }}><b>{t.pts}</b>{t.name}</span>)}</div><p>The <b>rarer</b> the player, the better the goal</p></li>
        <li><div className="ob-hp"><svg viewBox="0 0 90 60" width="96" aria-hidden><rect x="1.500" y="1.500" width="87" height="57" fill="#4a1710" stroke="#fff" strokeWidth="3" />{[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={4 + c * 28} y={4 + r * 18} width="26" height="16" rx="2" fill={r === c ? "#ffc629" : "#7a2a1b"} />))}<path d="M8 8l74 44" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></svg><i>+50</i></div><p><b>Three in a row</b> is worth 50 more. The top corners count double</p></li>
      </ol>
      <button className="ob-btn" onClick={go} disabled={first && !ready}>{first ? "Kick off" : "Got it"}</button>
      {!first && <small className="ob-cred">Facts from Wikidata and Wikipedia (CC BY-SA 4.0)</small>}
    </div>
  );
}

/** Everyone you have ever scored with, as the stickers you slapped on the net. */
function Bag({ save, back }: { save: Save; back: () => void }) {
  const all = Object.values(save.book).sort((a, b) => b[1] - a[1] || b[2] - a[2] || (a[0] < b[0] ? -1 : 1));
  return (
    <div className="ob-full ob-book">
      <header><button className="ob-ic" onClick={back} aria-label="Back"><Arrow /></button><h2>Your bag</h2></header>
      <div className="ob-tally">{TIERS.slice().reverse().map((t) => <span key={t.id} style={{ background: t.colour }}><b>{all.filter((x) => x[1] === TIERS.indexOf(t)).length}</b>{t.name}</span>)}</div>
      {all.length ? <div className="ob-stks">{all.slice(0, 600).map((x, i) => <span key={x[0] + i} className="ob-stk" style={{ background: TIERS[x[1]].colour, transform: `rotate(${((i * 37) % 5) - 2}deg)` }}><b>{x[0]}</b>{x[2] > 1 && <small>x{x[2]}</small>}</span>)}</div>
        : <p className="ob-empty">Every player you score with goes in here.</p>}
    </div>
  );
}

const Mitt = () => <svg viewBox="-20 -36 40 52" width="17" height="22" aria-hidden><path d="M-12-1c-7-9-10-20-8-27 1-5 8-6 10-1l3 9-2-17c-1-7 9-8 10-1l2 15 3-16c2-7 11-5 10 2l-3 18c4-5 11-3 9 3-3 9-8 15-14 19-6 3-15 2-20-4z" fill="#d2321e" stroke="#2a170b" strokeWidth="4" /></svg>;
export const Arrow = () => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M15 4L7 12l8 8" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
export const Cross = () => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg>;
export const SoundIcon = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor" />{on ? <path d="M16 8.500a5 5 0 0 1 0 7M18.500 5.500a9 9 0 0 1 0 13" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" /> : <path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" />}</svg>;

/** The logo: a net of onions with its paper header card. */
function Bagful() {
  const at = [[92, 196, 62], [150, 204, 66], [210, 196, 62], [62, 158, 58], [118, 156, 64], [180, 154, 66], [238, 160, 56], [84, 118, 58], [146, 112, 62], [208, 118, 56]];
  return (
    <svg viewBox="0 0 300 268" className="ob-bagful" aria-hidden>
      <defs>
        <clipPath id="ob-bagclip"><path d="M52 74C30 120 18 170 34 214c10 30 60 44 116 44s106-14 116-44c16-44 4-94-18-140z" /></clipPath>
        <pattern id="ob-mesh" width="17" height="21" patternUnits="userSpaceOnUse"><path d="M0 0q8.500 3 8.500 10.500T17 21M17 0Q8.500 3 8.500 10.500T0 21" fill="none" stroke="#ff4d1f" strokeWidth="2.600" /><circle cx="8.500" cy="10.500" r="2.300" fill="#ff4d1f" /><circle cx="0" cy="0" r="2" fill="#ff4d1f" /></pattern>
      </defs>
      <g clipPath="url(#ob-bagclip)"><path d="M0 60h300v210H0z" fill="#5a1d12" />{at.map(([x, y, s], i) => <svg key={i} x={x - s / 2} y={y - s / 2} width={s} height={s} viewBox="0 0 64 64"><g transform={`rotate(${(i * 47) % 50 - 25} 32 34)`}><Onion size={64} /></g></svg>)}<path d="M0 60h300v210H0z" fill="url(#ob-mesh)" /></g>
      <path d="M52 74C30 120 18 170 34 214c10 30 60 44 116 44s106-14 116-44c16-44 4-94-18-140z" fill="none" stroke="#2a170b" strokeWidth="5" />
      <g transform="rotate(-2 150 50)"><path d="M12 6h276a5 5 0 0 1 5 5v76a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5V11a5 5 0 0 1 5-5z" fill="#fff3d3" stroke="#2a170b" strokeWidth="5" /><path d="M7 11a5 5 0 0 1 5-5h276a5 5 0 0 1 5 5v11H7z" fill="#1f7a3d" stroke="#2a170b" strokeWidth="5" /><path d="M128 13h44" stroke="#e9edf0" strokeWidth="4.500" strokeLinecap="round" /><text x="150" y="75" textAnchor="middle" fontSize="42" textLength="262" lengthAdjust="spacingAndGlyphs" fill="#d2321e" stroke="#2a170b" strokeWidth="1.500" style={{ fontFamily: "ObBowlby, Impact, sans-serif" }}>ONION BAG</text></g>
    </svg>
  );
}
export { CondIcon };
