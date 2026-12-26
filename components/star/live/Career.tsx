"use client";

/** PRO CAREER: the career screens. Making your player, the season, the summer, and the end of it. Sums: lib/star/live/season.ts. */
import { useState } from "react";
import { DIVISIONS, levelOf, NEMESIS, overall } from "@/lib/star/live/career";
import { KINDS } from "@/lib/star/live/clubs";
import { hangUp, newBoy, perkWaiting, pointsLeft, skipPro, type Save } from "@/lib/star/live/progress";
import { average, begin, BENCH, CAL, CUP_NAME, legend, MAY_STOP, money, NATIONS, nationOf, nextUp, nth, OLD, placeOf, points, price, signFor, sorted, target, TEAMS, tierOf, verdict, type Career as C, type Fixture, type Legend, type Team } from "@/lib/star/live/season";
import { STYLES, type StyleId } from "@/lib/star/live/teams";

type Put = (f: (s: Save) => Save) => void;
interface Props { save: Save; put: Put; style: StyleId; onStyle: (s: StyleId) => void; onPlay: (f: Fixture) => void; onPlayer: () => void }

const Badge = ({ q }: { q: Pick<Team, "shirt" | "shorts" | "trim"> }) => <i className="lmc-kit" style={{ background: `linear-gradient(${q.shirt} 0 62%, ${q.shorts} 62%)`, borderColor: q.trim }} />;

export default function Career(p: Props) {
  const c = p.save.pro; if (!c) return <NewPlayer {...p} />; if (c.phase === "done") return <Over l={p.save.legends[0] ?? legend(c)} {...p} />;
  return c.phase === "summer" ? <Summer c={c} {...p} /> : <Season c={c} {...p} />;
}

function NewPlayer({ save, put, style, onStyle }: Props) {
  const [name, setName] = useState(""), [nat, setNat] = useState("eng"), [seed] = useState(() => Math.floor(Math.random() * 1e9)), nm = name.replace(/\s+/g, " ").trim();
  return <>
    <div className="lmc-top"><h2>Start your career</h2><p>You&apos;re 17 and nobody has heard of you. Win matches, climb seven divisions, and one day win the Golden Ball. It ends when you retire.</p></div>
    <section><h3>Your name</h3><input className="lmc-in" value={name} maxLength={16} placeholder="Type a name" aria-label="Your player's name" autoComplete="off" onChange={(e) => setName(e.target.value)} /></section>
    <section><h3>Your country</h3><div className="lmc-nat">{NATIONS.map((q) => <button key={q.id} type="button" aria-pressed={nat === q.id} onClick={() => setNat(q.id)}><Badge q={q} />{q.name}</button>)}</div></section>
    <section><h3>How you play</h3><div className="lms-modes">{(Object.keys(STYLES) as StyleId[]).map((s) => <button key={s} type="button" className="lms-o" aria-pressed={s === style} onClick={() => onStyle(s)}><b>{STYLES[s].label}</b><span>{STYLES[s].line}</span></button>)}</div></section>
    <section><h3>Three clubs will give you a chance</h3><p className="lms-note">{nm ? "Pick one to sign for and begin." : "Type a name first, then pick one."}</p><div className="lms-off">{["c-dock", "c-park", "c-quarry"].map((id) => { const q = TEAMS[id]; return <button key={id} type="button" disabled={!nm} onClick={() => put((s) => newBoy(s, begin({ seed, name: nm, nation: nat, club: id })))}><Badge q={q} /><small>{DIVISIONS[0].name}</small><b>{q.name}</b><span>{KINDS[q.kind].line}</span></button>; })}</div></section>
    {save.legends.length > 0 && <Hall l={save.legends} />}
  </>;
}

/** The line at the top: who you are, and how it's going. */
function Me({ c, save, style, onPlayer }: { c: C } & Props) {
  const lv = levelOf(save.xp), left = pointsLeft(save), wait = perkWaiting(save), nat = nationOf(c.nation);
  return <button type="button" className="lms-me" onClick={onPlayer}><strong>{overall(style, save.spent)}</strong><span><b>{c.name}, {c.age}</b><u><i style={{ width: `${lv.into / lv.of * 100}%` }} /></u><small>{wait ? "Choose a signature move" : left > 0 ? `${left} ${left === 1 ? "point" : "points"} to spend` : `Level ${lv.level}`} · {nat.name} · worth {money(price(c))} · {c.rank === 1 ? "best in the world" : `${nth(c.rank)} in the world`}</small></span></button>;
}

function Season({ c, save, put, onPlay, ...rest }: { c: C } & Props) {
  const f = nextUp(c), t = tierOf(c), q = TEAMS[c.club], at = placeOf(c), g = target(c), rows = sorted(c.table), parts = c.me.goals + c.me.assists, played = c.table.some((l) => l.p > 0), [sure, setSure] = useState(false); if (!f) return null; const nat = c.phase === "nations";
  return <>
    <div className="lms-hero lmc-next" style={{ borderColor: f.foe.kit.shirt }}><div>
      <small>{nat ? "Summer" : `Season ${c.year}`} · {f.title}</small><h2>{f.foe.name}</h2>
      {f.stakes && <p className="lmc-stake">{f.stakes}</p>}<p>{f.vance ? `${NEMESIS} is marking you.` : f.foe.line} {nat ? "" : f.home ? "At home." : "Away."}</p>
      {f.bench && <p><b>You&apos;re on the bench.</b> You come on after 60 minutes at {f.bench[0]} - {f.bench[1]}.</p>}
      {f.knock && <p>Level at the end? Extra time, and the next goal wins.</p>}
    </div><div className="lmc-go"><button type="button" className="lms-go" onClick={() => onPlay(f)}>Play</button>{sure ? <button type="button" className="lms-skip" onClick={() => { setSure(false); put((s) => skipPro(s)); }}>Yes, they play without me</button> : <button type="button" className="lms-skip" onClick={() => setSure(true)}>Sit this one out</button>}</div></div>
    <Me c={c} save={save} put={put} onPlay={onPlay} {...rest} />
    {!nat && <div className="lmc-two">
      <section><h3>{DIVISIONS[t].name}</h3><table className="lmc-tab"><thead><tr><th /><th>Club</th><th>P</th><th>GD</th><th>Pts</th></tr></thead><tbody>{rows.map((l, i) => <tr key={l.id} className={`${l.id === c.club ? "me" : ""}${i < 2 && t < 6 || i === 0 ? " up" : i > 5 && t > 0 ? " dn" : ""}`}><td>{i + 1}</td><td>{TEAMS[l.id].name}</td><td>{l.p}</td><td>{l.f - l.a > 0 ? "+" : ""}{l.f - l.a}</td><td>{points(l)}</td></tr>)}</tbody></table><p className="lms-note">{t < 6 ? "The top two go up" : "Finish top to be champions of the world league"}{t > 0 ? ", the bottom two go down." : "."}</p></section>
      <section><h3>Your season</h3><div className="lmc-card">
        <div className="lmc-me"><Badge q={q} /><b>{q.name}</b><span>{played ? nth(at) : "Season about to start"}</span></div>
        <dl><dt>Played</dt><dd>{c.me.apps}</dd><dt>Goals</dt><dd>{c.me.goals}</dd><dt>Set up</dt><dd>{c.me.assists}</dd><dt>Rating</dt><dd>{c.me.apps ? average(c.me).toFixed(1) : "-"}</dd></dl>
        <p><b>The manager</b><span>{c.trust < BENCH ? "You're dropped. Play well off the bench to win him round." : c.trust < 45 ? "Not convinced by you yet." : c.trust < 75 ? "Happy with you." : "Builds the team around you."}</span></p><u><i style={{ width: `${c.trust}%`, background: c.trust < BENCH ? "#ff7a66" : undefined }} /></u>
        <p><b>What the club wants</b><span className={played && at <= g.place ? "ok" : ""}>{g.team}</span><span className={parts >= g.parts ? "ok" : ""}>{g.me} ({Math.min(parts, g.parts)} so far)</span></p>
        <p><b>The cup</b><span>{c.cup.won ? "You won it!" : c.cup.out ? `Out, beaten by ${c.cup.out}` : `In the ${CUP_NAME[c.cup.round].toLowerCase()}${CAL[c.slot]?.cup ? ", next up" : ""}`}</span></p>
      </div></section></div>}
    {!nat && c.last.length > 0 && <section><h3>{c.lastName}</h3><ul className="lmc-res">{c.last.map(([a, x, y, b]) => <li key={a} className={a === q.name || b === q.name ? "me" : ""}><span>{a}</span><b>{x} - {y}</b><span>{b}</span></li>)}</ul></section>}
    <Story c={c} />
  </>;
}

const OUT = { champions: "Champions!", promoted: "Promoted!", safe: "Season over", relegated: "Relegated" };
function Summer({ c, save, put, ...rest }: { c: C } & Props) {
  const r = c.review!, q = TEAMS[c.club], end = c.age >= OLD, [bye, setBye] = useState(false), lift = r.outcome === "champions" || r.outcome === "promoted", me = c.years[c.years.length - 1], ball = r.rank === 1;
  const Offer = ({ id, stay }: { id: string; stay?: boolean }) => { const z = TEAMS[id], to = tierOf(c, id); return <button type="button" onClick={() => put((s) => { if (!s.pro) return s; const n = signFor(s.pro, id); return n === s.pro ? s : { ...s, pro: n, kit: id, been: s.been.includes(id) ? s.been : [...s.been, id] }; })}><Badge q={z} /><small>{stay ? "Stay" : to > r.to ? "A step up" : to < r.to ? "A step down" : "A new start"}</small><b>{z.name}</b><span>{DIVISIONS[to].name}. {KINDS[z.kind].line}{stay ? " They know you, so they play better with you." : ""}</span></button>; };
  return <>
    <div className={`lmc-top ${lift || ball ? "good" : r.outcome === "relegated" ? "bad" : ""}`}><small>End of season {c.year}</small><h2>{ball ? "You won the Golden Ball!" : OUT[r.outcome]}</h2><p>{q.name} finished {nth(r.place)} in {DIVISIONS[r.tier].name}{r.to > r.tier ? ` and go up to ${DIVISIONS[r.to].name}` : r.to < r.tier ? ` and go down to ${DIVISIONS[r.to].name}` : ""}. You played {me.apps}, scored {me.goals} and set up {me.assists}. Average rating {me.avg ? me.avg.toFixed(1) : "none"}.</p>
      {me.won.length > 0 && <ul className="lmc-won">{me.won.map((w) => <li key={w}>{w}</li>)}</ul>}{c.nat && !c.nat.won && <p>{nationOf(c.nation).name} went out of the Nations Cup to {c.nat.out}.</p>}</div>
    <div className="lmc-two">
      <section><h3>The Golden Ball vote</h3><div className="lmc-card"><ol className="lmc-vote">{r.vote.map((v) => <li key={v.name} className={v.me ? "me" : ""}><span>{v.name}</span><b>{v.pts}</b></li>)}</ol><p><span>{ball ? "The best player in the world, and it's you." : r.rank <= 8 ? `You came ${nth(r.rank)}. So close.` : `You're ranked ${nth(r.rank)} in the world.${r.tier < 5 ? " The big votes go to players in the top divisions." : ""}`}</span></p></div></section>
      <section><h3>How the club saw it</h3><div className="lmc-card"><p><b>What they asked</b><span className={r.target.teamOk ? "ok" : "no"}>{r.target.team}</span><span className={r.target.meOk ? "ok" : "no"}>{r.target.me}</span></p><p><b>Top scorers</b>{r.boot.map(([n, g]) => <span key={n}>{n === c.name ? "You" : n}: {g}</span>)}</p></div></section>
    </div>
    <Me c={c} save={save} put={put} {...rest} />
    {end ? <section><h3>That&apos;s it</h3><p className="lms-note">You&apos;re {c.age} and your legs have nothing left. Time to see what it all came to.</p><button type="button" className="lms-go" onClick={() => put(hangUp)}>Retire</button></section>
      : <section><h3>{r.released ? `${q.name} have let you go` : r.offers.some((o) => tierOf(c, o) > r.to) ? "Bigger clubs want you" : "Stay or go?"}</h3>{r.released && <p className="lms-note">You missed both targets and lost the manager. These clubs will give you another chance.</p>}<div className="lms-off">{r.stay && <Offer id={c.club} stay />}{r.offers.map((o) => <Offer key={o} id={o} />)}</div>
        {c.age >= MAY_STOP && (bye ? <button type="button" className="lms-reset" onClick={() => put(hangUp)}>Yes, retire at {c.age}. This ends the career</button> : <button type="button" className="lms-reset" onClick={() => setBye(true)}>Retire now</button>)}</section>}
    <Story c={c} />
  </>;
}

/** Season by season, newest first. */
function Story({ c }: { c: C }) {
  if (!c.years.length) return null;
  return <section><h3>Your story so far</h3><table className="lmc-tab"><thead><tr><th>Age</th><th>Club</th><th>Place</th><th>Goals</th><th>Rating</th></tr></thead><tbody>{[...c.years].reverse().map((y) => <tr key={y.year}><td>{y.age}</td><td>{TEAMS[y.club].name}<small>{DIVISIONS[y.tier].name}{y.won.length ? `. ${y.won.join(", ")}` : ""}</small></td><td>{nth(y.place)}</td><td>{y.goals}</td><td>{y.avg ? y.avg.toFixed(1) : "-"}</td></tr>)}</tbody></table></section>;
}

const haul = (l: Legend) => [[l.hon.ball, "Golden Ball"], [l.hon.nations, "Nations Cup"], [l.hon.league, "league title"], [l.hon.cup, "cup"], [l.hon.boot, "top scorer award"]].filter(([k]) => k as number > 0).map(([k, w]) => `${k} ${w}${k as number > 1 ? "s" : ""}`).join(", ") || "No trophies";
function Over({ l, save, put }: { l: Legend } & Props) {
  const v = verdict(l), c = save.pro!;
  return <>
    <div className="lmc-top good"><small>{l.name} retires after {l.seasons} {l.seasons === 1 ? "season" : "seasons"}</small><h2>{v.title}</h2><p>{v.line} {l.apps} matches, {l.goals} goals, {l.assists} set up. {haul(l)}. Reached {DIVISIONS[l.top].name}.</p></div>
    <button type="button" className="lms-go" onClick={() => put((s) => ({ ...s, pro: null }))}>Start a new career</button><p className="lms-note">A new player starts at level 1, aged 17.</p>
    <Story c={c} /><Hall l={save.legends} />
  </>;
}
const Hall = ({ l }: { l: Legend[] }) => <section><h3>Your hall of fame</h3><ol className="lmc-vote lmc-card">{[...l].sort((a, b) => b.pts - a.pts).map((q, i) => <li key={i}><span>{q.name}<small>{verdict(q).title}. {q.goals} goals. {haul(q)}</small></span><b>{q.pts}</b></li>)}</ol></section>;
