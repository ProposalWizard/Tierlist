"use client";

/** PRO CAREER: the career screens. Making your player, the season, the summer, and the end of it. Sums: lib/star/live/season.ts. */
import { useState } from "react";
import { bossOf, greeted, LOOK, mood, partOf, answered, SPOTS, spent, taleOf, waiting, week, weekOf, type Scene, type Spot } from "@/lib/star/live/story";
import type { Place } from "@/lib/star/live/stage";
import { Backdrop, Film, Talk, type Me as Mine } from "./Talk";
import { DIVISIONS, levelOf, NEMESIS, overall } from "@/lib/star/live/career";
import { KINDS } from "@/lib/star/live/clubs";
import { hangUp, kitOf, perkWaiting, pointsLeft, skipPro, type Save } from "@/lib/star/live/progress";
import { average, BENCH, CAL, CUP_NAME, legend, MAY_STOP, money, nationOf, nextUp, nth, OLD, placeOf, points, price, signFor, sorted, target, TEAMS, tierOf, verdict, type Career as C, type Fixture, type Legend, type Team } from "@/lib/star/live/season";
import type { StyleId } from "@/lib/star/live/teams";

type Put = (f: (s: Save) => Save) => void;
interface Props { save: Save; put: Put; style: StyleId; onPlay: (f: Fixture) => void; onPlayer: () => void; /** Back to the title. */ onLeave: () => void; onNew: () => void }

const Badge = ({ q }: { q: Pick<Team, "shirt" | "shorts" | "trim"> }) => <i className="lmc-kit" style={{ background: `linear-gradient(${q.shirt} 0 62%, ${q.shorts} 62%)`, borderColor: q.trim }} />;

export default function Career(p: Props) {
  const c = p.save.pro; if (!c) return null; const g = target(c), z = waiting(c, { want: g.team.toLowerCase(), wantme: g.me.toLowerCase(), division: DIVISIONS[tierOf(c)].name });
  // somebody has something to say, or there's something to see
  if (z) { const done = (a: number | null) => p.put((s) => (s.pro ? { ...s, pro: answered(s.pro, z.id, a) } : s)), me = meOf(p.save, z.id === "film-nations"), key = `${z.id}-${c.year}-${c.slot}`; return z.film ? <Film key={key} film={z.film} title={z.title ?? ""} sub={z.sub ?? ""} me={me} prize={z.id === "film-nations" ? "globe" : z.id === "film-title" ? "jug" : "cup"} onDone={() => done(null)} /> : <Talk key={key} scene={z} me={me} onDone={done} />; }
  if (c.phase === "season" || c.phase === "nations") return <Season c={c} {...p} />;
  return <><Backdrop me={meOf(p.save)} place={c.phase === "done" ? "park" : "street"} /><div className="lmg-hub wide"><header className="lmg-head"><div><b>{c.name}</b><span>{TEAMS[c.club].name}</span></div><button type="button" onClick={p.onLeave}>Menu</button></header>{c.phase === "done" ? <Over l={p.save.legends[0] ?? legend(c)} {...p} /> : <Summer c={c} {...p} />}</div></>;
}
/** You, for the pictures. */
export function meOf(s: Save, nation?: boolean): Mine {
  const c = s.pro; if (!c) { const k = kitOf(s.kit); return { name: "", club: "park", clubName: "Knowitball", shirt: k.shirt, trim: k.trim, look: s.trial?.look ?? LOOK }; }
  const f = nextUp(c), q = TEAMS[c.club], k = nation || f?.kind === "nations" ? nationOf(c.nation) : q; return { name: c.name, club: c.club, clubName: nation ? nationOf(c.nation).name : q.name, shirt: k.shirt, trim: k.trim, look: taleOf(c).look, foe: f ? { shirt: f.foe.kit.shirt, trim: f.foe.kit.trim, club: f.foe.name } : undefined };
}

/** The line at the top: who you are, and how it's going. */
function Me({ c, save, style, onPlayer }: { c: C } & Props) {
  const lv = levelOf(save.xp), left = pointsLeft(save), wait = perkWaiting(save), nat = nationOf(c.nation);
  return <button type="button" className="lms-me" onClick={onPlayer}><strong>{overall(style, save.spent)}</strong><span><b>{c.name}, {c.age}</b><u><i style={{ width: `${lv.into / lv.of * 100}%` }} /></u><small>{wait ? "Choose a signature move" : left > 0 ? `${left} ${left === 1 ? "point" : "points"} to spend` : `Level ${lv.level}`} · {nat.name} · worth {money(price(c))} · {c.rank === 1 ? "best in the world" : `${nth(c.rank)} in the world`}</small></span></button>;
}

/** Where you are when you open the career: it follows the week. */
const placeFor = (c: C, f: Fixture): Place => (f.kind === "nations" ? "pitch" : f.kind === "cup" ? "night" : !f.home ? "tunnel" : c.slot % 3 === 1 ? "street" : "park");
type View = "" | "table" | "season" | "people" | "story";
function Season({ c, save, put, onPlay, onLeave, ...rest }: { c: C } & Props) {
  const [view, setView] = useState<View>(""), [sure, setSure] = useState(false), [day, setDay] = useState<Scene | null>(null), f = nextUp(c), me = meOf(save), tale = taleOf(c); if (!f) return null;
  if (day) return <Talk key={day.id + weekOf(c)} scene={day} me={me} onDone={() => setDay(null)} />;
  const nat = c.phase === "nations", t = tierOf(c), q = TEAMS[c.club], at = placeOf(c), g = target(c), rows = sorted(c.table), parts = c.me.goals + c.me.assists, played = c.table.some((l) => l.p > 0), wait = perkWaiting(save), left = pointsLeft(save), free = !spent(c);
  const go = (id: Spot) => { const w = week(c, id); if (!w) return; setDay(w.scene); put((s) => (s.pro ? { ...s, pro: week(s.pro, id)?.career ?? s.pro } : s)); };
  const bar = (n: string, v: number, line: string) => <p className="lmg-bar"><b>{n}</b><span>{line}</span><u><i style={{ width: `${v}%`, background: v < BENCH ? "#ff7a66" : undefined }} /></u></p>;
  return <><Backdrop me={me} place={placeFor(c, f)} />
    <div className={`lmg-hub${view ? " wide" : ""}`}>
      <header className="lmg-head"><div><b>{c.name}</b><span>{nat ? `${nationOf(c.nation).name}, summer` : `${q.name}, ${played ? nth(at) : "new season"}. Season ${c.year}, ${partOf(c).toLowerCase()}`}</span></div><button type="button" onClick={() => (view ? setView("") : onLeave())}>{view ? "Back" : "Menu"}</button></header>
      {!view ? <>
        <section className="lmg-card big" style={{ borderTopColor: f.foe.kit.shirt }}><small>{f.title}{nat ? "" : f.home ? ", at home" : ", away"}</small><h2>{f.foe.name}</h2>{f.stakes && <p className="lmc-stake">{f.stakes}</p>}<p>{f.vance ? `${NEMESIS} is marking you.` : f.foe.line}{f.knock ? " Level at the end means extra time." : ""}</p>{f.bench && <p><b>You&apos;re on the bench.</b> You come on after 60 minutes at {f.bench[0]} - {f.bench[1]}.</p>}
          {tale.edge && <p className="lmg-edge">{tale.edge === "sharp" ? "Extra training: sharper passing and shooting today." : "Rested: quicker and stronger today."}</p>}
          <button type="button" className="lms-go" onClick={() => onPlay(f)}>Play the match</button></section>
        <section><h3>{free ? "Before the match" : "This week is done"}</h3>{free ? <div className="lmg-week">{SPOTS.map((z) => <button key={z.id} type="button" onClick={() => go(z.id)}><b>{z.name}</b><span>{z.line}</span></button>)}</div> : <p className="lms-note">Match day is next.</p>}</section>
        <nav className="lmg-nav">{([["table", nat ? "Your season" : "Table"], ["season", "What the club wants"], ["people", "People"], ["story", "Your story"]] as const).filter(([k]) => !(nat && k === "table")).map(([k, l]) => <button key={k} type="button" onClick={() => setView(k)}>{l}</button>)}<button type="button" onClick={rest.onPlayer}>Your player{(left > 0 || wait) && <i>{wait ? "New move" : left}</i>}</button></nav>
        {sure ? <button type="button" className="lms-skip" onClick={() => { setSure(false); put((s) => skipPro(s)); }}>Yes, they play without me</button> : <button type="button" className="lms-skip" onClick={() => setSure(true)}>Sit this match out</button>}
      </> : view === "table" ? <>
        <section><h3>{DIVISIONS[t].name}</h3><table className="lmc-tab"><thead><tr><th /><th>Club</th><th>P</th><th>GD</th><th>Pts</th></tr></thead><tbody>{rows.map((l, i) => <tr key={l.id} className={`${l.id === c.club ? "me" : ""}${i < 2 && t < 6 || i === 0 ? " up" : i > 5 && t > 0 ? " dn" : ""}`}><td>{i + 1}</td><td>{TEAMS[l.id].name}</td><td>{l.p}</td><td>{l.f - l.a > 0 ? "+" : ""}{l.f - l.a}</td><td>{points(l)}</td></tr>)}</tbody></table><p className="lms-note">{t < 6 ? "The top two go up" : "Finish top to be champions of the world league"}{t > 0 ? ", the bottom two go down." : "."}</p></section>
        {c.last.length > 0 && <section><h3>{c.lastName}</h3><ul className="lmc-res">{c.last.map(([a, x, y, b]) => <li key={a} className={a === q.name || b === q.name ? "me" : ""}><span>{a}</span><b>{x} - {y}</b><span>{b}</span></li>)}</ul></section>}
      </> : view === "season" ? <section><h3>Your season</h3><div className="lmc-card"><div className="lmc-me"><Badge q={q} /><b>{q.name}</b><span>{played ? nth(at) : "Season about to start"}</span></div>
          <dl><dt>Played</dt><dd>{c.me.apps}</dd><dt>Goals</dt><dd>{c.me.goals}</dd><dt>Set up</dt><dd>{c.me.assists}</dd><dt>Rating</dt><dd>{c.me.apps ? average(c.me).toFixed(1) : "-"}</dd></dl>
          <p><b>What the club wants</b><span className={played && at <= g.place ? "ok" : ""}>{g.team}</span><span className={parts >= g.parts ? "ok" : ""}>{g.me} ({Math.min(parts, g.parts)} so far)</span></p>
          <p><b>The cup</b><span>{c.cup.won ? "You won it!" : c.cup.out ? `Out, beaten by ${c.cup.out}` : `In the ${CUP_NAME[c.cup.round].toLowerCase()}${CAL[c.slot]?.cup ? ", next up" : ""}`}</span></p></div></section>
      : view === "people" ? <section><h3>What they think of you</h3><div className="lmc-card">{bar(`${bossOf(c.club)}, your manager`, c.trust, c.trust < BENCH ? "You're dropped. Play well off the bench to win him round." : c.trust < 45 ? "Not convinced by you yet." : c.trust < 75 ? "Happy with you." : "Builds the team around you.")}{bar("The team", tale.team, mood(tale.team, "team"))}{bar("The fans", tale.fans, mood(tale.fans, "fans"))}</div><p className="lms-note">When the team likes you, they play better with you. When the fans do, home matches are a little easier.</p></section>
      : <Story c={c} />}
    </div></>;
}

/** The last match: everybody stands up. */
const bye1 = (s: Save): Save => { const n = hangUp(s); return n.pro && n !== s ? { ...n, pro: { ...n.pro, tale: { ...taleOf(n.pro), next: ["film-bye"] } } } : n; };
const OUT = { champions: "Champions!", promoted: "Promoted!", safe: "Season over", relegated: "Relegated" };
function Summer({ c, save, put, ...rest }: { c: C } & Props) {
  const r = c.review!, q = TEAMS[c.club], end = c.age >= OLD, [bye, setBye] = useState(false), lift = r.outcome === "champions" || r.outcome === "promoted", me = c.years[c.years.length - 1], ball = r.rank === 1;
  const Offer = ({ id, stay }: { id: string; stay?: boolean }) => { const z = TEAMS[id], to = tierOf(c, id); return <button type="button" onClick={() => put((s) => { if (!s.pro) return s; const n = signFor(s.pro, id); return n === s.pro ? s : { ...s, pro: greeted(s.pro, n), kit: id, been: s.been.includes(id) ? s.been : [...s.been, id] }; })}><Badge q={z} /><small>{stay ? "Stay" : to > r.to ? "A step up" : to < r.to ? "A step down" : "A new start"}</small><b>{z.name}</b><span>{DIVISIONS[to].name}. {KINDS[z.kind].line}{stay ? " They know you, so they play better with you." : ""}</span></button>; };
  return <>
    <div className={`lmc-top ${lift || ball ? "good" : r.outcome === "relegated" ? "bad" : ""}`}><small>End of season {c.year}</small><h2>{ball ? "You won the Golden Ball!" : OUT[r.outcome]}</h2><p>{q.name} finished {nth(r.place)} in {DIVISIONS[r.tier].name}{r.to > r.tier ? ` and go up to ${DIVISIONS[r.to].name}` : r.to < r.tier ? ` and go down to ${DIVISIONS[r.to].name}` : ""}. You played {me.apps}, scored {me.goals} and set up {me.assists}. Average rating {me.avg ? me.avg.toFixed(1) : "none"}.</p>
      {me.won.length > 0 && <ul className="lmc-won">{me.won.map((w) => <li key={w}>{w}</li>)}</ul>}{c.nat && !c.nat.won && <p>{nationOf(c.nation).name} went out of the Nations Cup to {c.nat.out}.</p>}</div>
    {end ? <section><h3>That&apos;s it</h3><p className="lms-note">You&apos;re {c.age} and your legs have nothing left. Time to see what it all came to.</p><button type="button" className="lms-go" onClick={() => put(bye1)}>Retire</button></section>
      : <section><h3>{r.released ? `${q.name} have let you go` : r.offers.some((o) => tierOf(c, o) > r.to) ? "Bigger clubs want you" : "Stay or go?"}</h3>{r.released && <p className="lms-note">You missed both targets and lost the manager. These clubs will give you another chance.</p>}<div className="lms-off">{r.stay && <Offer id={c.club} stay />}{r.offers.map((o) => <Offer key={o} id={o} />)}</div>
        {c.age >= MAY_STOP && (bye ? <button type="button" className="lms-reset" onClick={() => put(bye1)}>Yes, retire at {c.age}. This ends the career</button> : <button type="button" className="lms-reset" onClick={() => setBye(true)}>Retire now</button>)}</section>}
    <div className="lmc-two">
      <section><h3>The Golden Ball vote</h3><div className="lmc-card"><ol className="lmc-vote">{r.vote.map((v) => <li key={v.name} className={v.me ? "me" : ""}><span>{v.name}</span><b>{v.pts}</b></li>)}</ol><p><span>{ball ? "The best player in the world, and it's you." : r.rank <= 8 ? `You came ${nth(r.rank)}. So close.` : `You're ranked ${nth(r.rank)} in the world.${r.tier < 5 ? " The big votes go to players in the top divisions." : ""}`}</span></p></div></section>
      <section><h3>How the club saw it</h3><div className="lmc-card"><p><b>What they asked</b><span className={r.target.teamOk ? "ok" : "no"}>{r.target.team}</span><span className={r.target.meOk ? "ok" : "no"}>{r.target.me}</span></p><p><b>Top scorers</b>{r.boot.map(([n, g]) => <span key={n}>{n === c.name ? "You" : n}: {g}</span>)}</p></div></section>
    </div>
    <Me c={c} save={save} put={put} {...rest} />
    <Story c={c} />
  </>;
}

/** Season by season, newest first. */
function Story({ c }: { c: C }) {
  if (!c.years.length) return null;
  return <section><h3>Your story so far</h3><table className="lmc-tab"><thead><tr><th>Age</th><th>Club</th><th>Place</th><th>Goals</th><th>Rating</th></tr></thead><tbody>{[...c.years].reverse().map((y) => <tr key={y.year}><td>{y.age}</td><td>{TEAMS[y.club].name}<small>{DIVISIONS[y.tier].name}{y.won.length ? `. ${y.won.join(", ")}` : ""}</small></td><td>{nth(y.place)}</td><td>{y.goals}</td><td>{y.avg ? y.avg.toFixed(1) : "-"}</td></tr>)}</tbody></table></section>;
}

const haul = (l: Legend) => [[l.hon.ball, "Golden Ball"], [l.hon.nations, "Nations Cup"], [l.hon.league, "league title"], [l.hon.cup, "cup"], [l.hon.boot, "top scorer award"]].filter(([k]) => k as number > 0).map(([k, w]) => `${k} ${w}${k as number > 1 ? "s" : ""}`).join(", ") || "No trophies";
function Over({ l, save, onNew }: { l: Legend } & Props) {
  const v = verdict(l), c = save.pro!;
  return <>
    <div className="lmc-top good"><small>{l.name} retires after {l.seasons} {l.seasons === 1 ? "season" : "seasons"}</small><h2>{v.title}</h2><p>{v.line} {l.apps} matches, {l.goals} goals, {l.assists} set up. {haul(l)}. Reached {DIVISIONS[l.top].name}.</p></div>
    <button type="button" className="lms-go" onClick={onNew}>Start a new career</button><p className="lms-note">A new player starts at level 1, aged 17.</p>
    <Story c={c} /><Hall l={save.legends} />
  </>;
}
const Hall = ({ l }: { l: Legend[] }) => <section><h3>Your hall of fame</h3><ol className="lmc-vote lmc-card">{[...l].sort((a, b) => b.pts - a.pts).map((q, i) => <li key={i}><span>{q.name}<small>{verdict(q).title}. {q.goals} goals. {haul(q)}</small></span><b>{q.pts}</b></li>)}</ol></section>;
