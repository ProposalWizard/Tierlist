/** Between matches: the pay, the transfer window, packs torn open, team talks, and the road to the cup. */
import { useEffect, useState } from "react";
import { MOVES, moveValue, type MoveId } from "@/lib/cuprun/cards";
import { DECK, DECKS, goalsFor, MATCH_NAME, prizeFor, ROUND_NAME, ROUNDS, RULE } from "@/lib/cuprun/cup";
import { MANAGER, MANAGERS } from "@/lib/cuprun/managers";
import { along, open } from "@/lib/cuprun/meta";
import { sizeOf } from "@/lib/cuprun/name";
import * as R from "@/lib/cuprun/run";
import { Btn, CardArt, Count, Drill, Icon, Item, Meter, num, Person, Rival, Shirt, Words } from "./bits";
import type { Game, View } from "./game";
import { Bench, foeOf, Top, type P } from "./match";

const Price = ({ n, r }: { n: number; r: R.Run }) => <b className="cr-price" data-short={r.cash < n || undefined}>{n ? `£${n}m` : "Free"}</b>;
const GoodArt = ({ x, r }: { x: { is: string; id: string }; r: R.Run }) => (x.is === "manager" ? <Person id={x.id} /> : x.is === "training" ? <span className="cr-thing" data-is="training"><Drill id={x.id as MoveId} deck={r.deckId} /></span> : <span className="cr-thing" data-is="talk"><Item id={x.id} /></span>);
export const Worth = ({ p, m }: { p: number; m: number }) => <span className="cr-worth"><i data-t="power">{p}</i>×<i data-t="mult">{m}</i></span>;
function wordsOf(r: R.Run, x: { is: string; id: string }): { kind: string; name: string; line: React.ReactNode } {
  if (x.is === "manager") return { kind: ["", "Common", "Rare", "Very rare"][MANAGER[x.id].rarity], name: MANAGER[x.id].name, line: <Words t={MANAGER[x.id].line} n={r.m.favourite} /> }; if (x.is === "talk") return { kind: "Team talk, used once", name: R.TALK[x.id as R.TalkId].name, line: <Words t={R.TALK[x.id as R.TalkId].line} /> };
  const m = MOVES.find((k) => k.id === x.id)!, l = R.levelOf(r, m.id), a = moveValue(m.id, l), b = moveValue(m.id, l + 1); return { kind: `Training, level ${l + 1}`, name: m.name, line: <span className="cr-upto"><Worth p={a.power} m={a.mult} /><Icon i="up" /><Worth p={b.power} m={b.mult} /></span> };
}
export const Opened = ({ ids }: { ids: string[] }) => <div className="cr-opened">{ids.slice(-2).map((id) => <span key={id}>{id.startsWith("deck:") ? <Shirt c={DECK[id.slice(5)].kit} s={56} /> : <Person id={id} />}<b><small>{id.startsWith("deck:") ? "New deck" : "New face to sign"}</small>{id.startsWith("deck:") ? DECK[id.slice(5)].name : MANAGER[id].name}</b></span>)}</div>;

export function Pay({ g, v, r }: P & { r: R.Run }) {
  const p = r.pay!, rows: [string, number, React.ReactNode][] = [["Winners' money", p.prize, <Item key="a" id="cup" />], ...(p.attacks ? [["Attacks to spare", p.attacks, <Item key="b" id="ball" />] as [string, number, React.ReactNode]] : []), ...(p.interest ? [["Money in the bank", p.interest, <Item key="c" id="coins" />] as [string, number, React.ReactNode]] : []), ...p.people.map((x) => [MANAGER[x.id].name, x.cash, <Person key={x.key} id={x.id} />] as [string, number, React.ReactNode])];
  const key = () => g.collect(); useKey("enter", key);
  return <main className="cr-page cr-won"><Top g={g} r={r} /><div className="cr-wonbox"><h1>{r.match === 2 ? "Giants beaten!" : ["Through!", "Easy does it", "They did it!", "What a win"][(r.round + r.match) % 4]}</h1><div className="cr-final"><b>{goalsFor(r.match)}</b><i>-</i><b>0</b><span>{R.sideOf(r)}</span></div>
    <section className="cr-board"><ul>{rows.map(([t, c, pic], i) => <li key={i} style={{ animationDelay: `${120 + i * 90}ms` }}><i>{pic}</i><span>{t}</span><b>+£{c}m</b></li>)}</ul><p><span>To spend</span><b>£<Count n={r.cash + p.total} />m</b></p></section>{v.fresh.length > 0 && <Opened ids={v.fresh} />}</div><footer className="cr-low"><Btn tone="gold" tall go={key}>Transfer window</Btn></footer></main>;
}
export function useKey(k: string, f: () => void, on = true) { useEffect(() => { if (!on) return; const h = (e: KeyboardEvent) => { if (e.key.toLowerCase() === k && !(e.target as HTMLElement).closest?.("button,input")) { e.preventDefault(); f(); } }; addEventListener("keydown", h); return () => removeEventListener("keydown", h); }); }

export function Shop({ g, v, r, mode, extra, foot }: P & { r: R.Run; extra?: React.ReactNode; foot?: React.ReactNode }) {
  const s = r.shop!, i = v.good, pack = i >= 10 ? s.packs[i - 10] : null, good = i < 10 ? s.goods[i] : null, w = good ? wordsOf(r, good) : pack ? { kind: "Pack", name: R.PACKS[pack.id].name, line: R.PACKS[pack.id].line } : null, price = good?.price ?? pack?.price ?? 0, no = good ? R.whyNot(r, good) : pack && r.cash < pack.price ? "cash" : null, look = R.looks(r), stage = R.shopStage(r), nextNew = r.match === 2;
  return <main className="cr-page cr-shop" data-stage={stage}><Top g={g} r={r} left="Transfer window" />{extra}<Bench g={g} v={v} r={r} big={mode === "wide"} />
    <section className="cr-stall">{s.goods.map((x, k) => (x ? <button type="button" key={k + x.id} className="cr-good" data-on={i === k || undefined} style={{ animationDelay: `${k * 70}ms` }} onClick={() => g.look(k)} onDoubleClick={() => g.buy(k)}><GoodArt x={x} r={r} /><Price n={x.price} r={r} /></button> : <span key={k} className="cr-good" data-sold><b>Sold</b></span>))}</section>
    <section className="cr-about">{w ? <><div><small>{w.kind}</small><b>{w.name}</b><p>{w.line}</p></div><Btn tone="gold" h="buy" off={!!no} go={() => g.buy(i)}>{no === "seats" ? "Full" : `£${price}m`}<small>{no === "cash" ? "Too dear" : pack ? "Open it" : good?.is === "manager" ? "Sign him" : "Buy"}</small></Btn></> : <div><b>All gone</b><p>Look again, or play on.</p></div>}</section>
    {(stage > 0 || s.packs.length > 0) && <section className="cr-packs">{s.packs.map((x, k) => (x ? <button type="button" key={k} className="cr-packbtn" data-on={i === 10 + k || undefined} onClick={() => g.look(10 + k)}><PackArt id={x.id} /><Price n={x.price} r={r} /></button> : <span key={k} className="cr-packbtn" data-sold />))}<button type="button" className="cr-again" onClick={() => g.reroll()} data-off={r.cash < look || undefined}><Icon i="again" /><b>Look again</b><Price n={look} r={r} /></button></section>}
    <footer className="cr-low">{foot ?? <button type="button" className="cr-next" data-h="next" onClick={() => g.onward()}>{nextNew ? <><Item id="cup" /><span><small>Next</small><b>{ROUND_NAME[r.round]}</b></span></> : <><Rival id={foeOf(r, r.match + 1)} /><span><small>{r.match === 1 ? "Next: the big tie" : "Next match"}</small><b>{R.sideOf(r, r.match + 1)}</b></span><em><small>to beat</small>{num(R.targetOf(r, r.match + 1))}</em></>}<Icon i="next" /></button>}</footer></main>;
}
export const PackArt = ({ id }: { id: R.PackId }) => <span className="cr-foil" data-p={id}><i /><Item id={{ players: "ball", training: "board", talks: "whistle", dugout: "armband" }[id]} /><b>{{ players: "Players", training: "Training", talks: "Team talk", dugout: "Dugout" }[id]}</b><u /></span>;
/** First the pack is torn, then the cards turn over one by one. */
export function Pack({ g, v, r, mode }: P & { r: R.Run }) {
  const o = r.open!, [on, set] = useState<number | null>(null), [torn, tear] = useState(false), id = o.from === "pack" ? o.pack : "players"; const rip = () => { if (torn) return; tear(true); g.sound.wake(); g.sound.whoosh(); g.sound.play("star", 0.5, 0.8); g.stage?.flash(0.8); g.stage?.shake(0.25); };
  useEffect(() => { const t = setTimeout(rip, 900); return () => clearTimeout(t); }); if (o.from !== "pack") return null;
  const x = on === null ? null : o.options[on], w = !x ? null : x.is === "card" ? { kind: x.card.extra ? "Special player" : "Player", name: `Number ${x.card.num}`, line: x.card.extra ? <><b>{R.TALK[x.card.extra].name}</b> <Words t={R.TALK[x.card.extra].line.split(": ")[1] ?? ""} /></> : <>Joins your deck for the whole cup</> } : wordsOf(r, x);
  if (!torn) return <main className="cr-page cr-open" onPointerDown={rip}><Top g={g} r={r} left={R.PACKS[o.pack].name} /><div className="cr-tear"><PackArt id={id} /></div></main>;
  return <main className="cr-page cr-open"><Top g={g} r={r} left={R.PACKS[o.pack].name} />{o.pack === "dugout" && <Bench g={g} v={v} r={r} big={mode === "wide"} />}<section className="cr-fan" data-n={o.options.length}>{o.options.map((y, i) => <button type="button" key={i} data-on={on === i || undefined} data-is={y.is} data-star={(y.is === "card" && y.card.extra) || (y.is === "manager" && MANAGER[y.id].rarity > 1) || undefined} style={{ animationDelay: `${i * 130}ms`, ["--i" as string]: i - (o.options.length - 1) / 2 }} onClick={() => { g.tap("tap", 0.4, 1 + i * 0.08); set(i); }}>{y.is === "card" ? <CardArt c={y.card} deck={r.deckId} /> : <GoodArt x={y} r={r} />}</button>)}</section>
    <section className="cr-about">{w ? <div><small>{w.kind}</small><b>{w.name}</b><p>{w.line}</p></div> : <div><b>{R.PACKS[o.pack].line}</b><p>Tap one to read it.</p></div>}</section><footer className="cr-low cr-two"><Btn go={() => g.take()}>Leave them</Btn><Btn tone="gold" off={on === null} go={() => on !== null && g.take(on)}>{x?.is === "manager" ? "Sign him" : x?.is === "training" ? "Train it" : "Take it"}</Btn></footer></main>;
}
export function Talk({ g, r }: { g: Game; r: R.Run }) {
  const [sel, set] = useState<number[]>([]), o = r.open!; if (o.from !== "talk") return null; const t = R.TALK[o.id], ok = sel.length >= (t.min ?? 1);
  return <main className="cr-page cr-open cr-talk"><Top g={g} r={r} left="Team talk" /><section className="cr-about"><span className="cr-thing" data-is="talk"><Item id={o.id} /></span><div><b>{t.name}</b><p><Words t={t.line} /></p></div></section>
    <section className="cr-pickgrid">{o.cards.map((id) => { const c = R.cardOf(r, id), at = sel.indexOf(id); return <button type="button" key={id} data-on={at >= 0 || undefined} onClick={() => { g.tap("tap", 0.4, at >= 0 ? 0.85 : 1.1); set(at >= 0 ? sel.filter((i) => i !== id) : sel.length < t.pick ? [...sel, id] : t.pick === 1 ? [id] : sel); }}><CardArt c={c} deck={r.deckId} />{at >= 0 && <em className="cr-order">{at + 1}</em>}</button>; })}</section>
    <footer className="cr-low cr-two"><Btn go={() => g.skip()}>Not now</Btn><Btn tone="gold" off={!ok} go={() => ok && g.talk(sel)}>Do it</Btn></footer></main>;
}

/* ---------- the road, and the end of it ---------- */
/** Eight steps up to the cup. */
export const Ladder = ({ at, won }: { at: number; won?: boolean }) => <div className="cr-ladder" aria-label={`Round ${at} of ${ROUNDS}`}>{Array.from({ length: ROUNDS }, (_, i) => <i key={i} data-s={won || i + 1 < at ? "done" : i + 1 === at ? "now" : undefined}>{i === ROUNDS - 1 ? <Item id="cup" /> : won || i + 1 < at ? <Icon i="tick" /> : i + 1}</i>)}</div>;
export function Road({ g, r }: P & { r: R.Run }) {
  const rule = RULE[r.rules[r.round - 1]]; useKey("enter", () => g.kickOff());
  return <main className="cr-page cr-road"><Top g={g} r={r} left="Cup road" /><h1>{ROUND_NAME[r.round - 1]}</h1><Ladder at={r.round} /><ol>{[0, 1, 2].map((m) => <li key={m} style={{ ["--big" as string]: sizeOf(r.round, m) }} data-now={m === r.match || undefined} data-done={m < r.match || undefined} data-big={m === 2 || undefined}><Rival id={foeOf(r, m)} /><div><small>{MATCH_NAME[m]}</small><b>{R.sideOf(r, m)}</b>{m === 2 && <p><Words t={rule.line} /></p>}</div><em><small>to beat</small><b>{num(R.targetOf(r, m))}</b><span>£{prizeFor(m)}m</span></em></li>)}</ol><footer className="cr-low"><Btn tone="gold" tall go={() => g.kickOff()}>Kick off</Btn></footer></main>;
}
export function End({ g, v, r }: P & { r: R.Run }) {
  const won = r.phase === "champion", n = goalsFor(r.match), had = R.goalsNow(r), record = v.before && r.best.score > v.before.best && v.before.best > 0, next = nextLock(v), more = () => g.start({ deck: r.daily ? undefined : r.deckId }); useKey("enter", more);
  return <main className="cr-page cr-end" data-won={won || undefined}><Top g={g} r={r} left={r.daily ? "Today's cup" : "Full time"} /><h1>{won ? "Cup winners!" : r.m.score >= r.m.target * 0.85 ? "So close!" : ["Knocked out", "Beaten", "All over"][r.round % 3]}</h1>{won ? <div className="cr-team"><Item id="cup" />{r.managers.map((o) => <Person key={o.key} id={o.id} />)}</div> : <p className="cr-by"><Rival id={foeOf(r)} /><span><small>{ROUND_NAME[r.round - 1]}. Beaten by</small><b>{R.sideOf(r)}</b></span><em>{had} of {n}<small>goals</small></em></p>}
    <Ladder at={r.round} won={won} /><section className="cr-board cr-bestbox"><small>{record ? "Your best attack ever" : "Best attack"}</small><b><Count n={r.best.score} ms={900} /></b><span>{r.best.name || "None"}</span><div>{r.best.ids.map((c, i) => <CardArt key={i} c={c} deck={r.deckId} />)}</div></section>
    {v.fresh.length > 0 ? <Opened ids={v.fresh} /> : next ? <div className="cr-opened"><span data-dark>{next.deck ? <Shirt c={["#05050f", "#05050f"]} s={56} /> : <Person id={next.id} dark />}<b><small>{next.lock.say}</small><Meter k={along(v.meta, next.lock)} /></b></span></div> : null}
    <footer className="cr-low cr-two"><Btn go={() => g.front()}>Front page</Btn><Btn tone="gold" tall go={more}>Play again</Btn></footer></main>;
}
function nextLock(v: View) { const all = [...MANAGERS.filter((m) => m.lock).map((m) => ({ id: m.id, lock: m.lock!, deck: false })), ...DECKS.filter((d) => d.lock).map((d) => ({ id: d.id, lock: d.lock!, deck: true }))].filter((x) => !open(v.meta, x.lock)); return all.sort((a, b) => along(v.meta, b.lock) - along(v.meta, a.lock))[0]; }
