"use client";

/**
 * LOOK C, THE GOLD CARDS (card E5): a collector's desk under one lamp. Each legend is a thick gold card: him at the ground he
 * reached on the front, his numbers on the back. Swipe through them, drag the top one to feel it turn, tap it to flip it.
 * The last card is the career you are playing now, still in plain dark; with none, a blank gold one with the ball pressed in.
 *
 * The card is real depth in the page (a stack of gold edges in CSS 3D), so it needs no 3D engine and works on every phone.
 * The desk and the card's frame are pictures (tools/hall/cards.py).
 */
import { useMemo, useRef, useState } from "react";
import type { HallRoom, Legend } from "@/lib/star/hall/legend";
import { count } from "@/lib/star/hall/legend";
import { Gold, HimAtHome, Moments, RemoveLine, TrophyShelf, Trophy, clubLine, hallBar, legendBar, nameSize, style, useStill, type HallWays, type LegendWays } from "./parts";
import { readableGlow } from "@/lib/star/hall/colours";
import { baysOf } from "./Museum";

export default function Cards({ room, start, ways, onOpen, note }: { room: HallRoom; start?: string; ways: HallWays; onOpen: (id: string) => void; note?: string | null }) {
  const cards = useMemo(() => baysOf(room), [room]);
  const [at, setAt] = useState(() => Math.max(0, cards.findIndex((c) => c.id === start))), [flipped, setFlipped] = useState(false), [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const from = useRef<{ x: number; y: number; t: number; id: number } | null>(null), still = useStill(), now = cards[at];
  const go = (i: number) => { const j = Math.max(0, Math.min(cards.length - 1, i)); if (j !== at) { setAt(j); setFlipped(false); } };
  const down = (e: React.PointerEvent) => { if ((e.target as HTMLElement).closest(".hc-arrow")) return; from.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId }; };
  const move = (e: React.PointerEvent) => {
    const f = from.current; if (!f || f.id !== e.pointerId) return;
    const x = e.clientX - f.x, y = e.clientY - f.y; if (Math.hypot(x, y) > 6) { setDrag({ x, y }); try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* gone already */ } }
  };
  const up = (e: React.PointerEvent) => {
    const f = from.current; from.current = null; setDrag(null); if (!f || e.type === "pointercancel") return;
    const x = e.clientX - f.x, y = e.clientY - f.y, quick = Math.abs(x) / Math.max(1, e.timeStamp - f.t) > 0.45;
    if (Math.hypot(x, y) < 7) { if ((e.target as HTMLElement).closest('.hc-card[data-at="0"]')) setFlipped((v) => !v); return; }
    if (Math.abs(x) > Math.abs(y) && (Math.abs(x) > 70 || quick)) go(at + (x < 0 ? 1 : -1));
  };
  return (
    <div className="hc" data-hall-look="cards">
      <div className="hc-desk" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <header className="hm-head"><h1>Hall of Fame</h1><p>{cards.length > 1 ? `${at + 1} of ${cards.length}` : note ?? "Your careers"}</p></header>
        <div className="hc-stage" data-still={still ? "" : undefined} data-drag={drag ? "" : undefined}>
          {cards.map((c, i) => {
            const d = i - at; if (Math.abs(d) > 3) return null;
            const turn = d === 0 ? (flipped ? 180 : 0) + (drag ? Math.max(-60, Math.min(60, drag.x * 0.32)) : 0) : 0, tilt = d === 0 && drag ? Math.max(-16, Math.min(16, -drag.y * 0.08)) : 0;
            return (
              <div key={c.id} className="hc-card" data-at={d} data-flip={d === 0 && flipped ? "" : undefined} style={style({ "--d": d, "--far": Math.abs(d), "--turn": `${turn}deg`, "--tilt": `${tilt}deg`, "--shine": drag && d === 0 ? drag.x / 3 : 0, zIndex: 10 - Math.abs(d) })}
                role={d === 0 ? "button" : undefined} tabIndex={d === 0 ? 0 : -1} aria-label={d === 0 ? `${c.l?.name ?? "Your first legend"}. ${flipped ? "Turn it back" : "Turn it over"}` : undefined}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setFlipped((v) => !v); } if (e.key === "ArrowRight") go(at + 1); if (e.key === "ArrowLeft") go(at - 1); }}>
                <Card l={c.l} near={Math.abs(d) < 3} />
              </div>
            );
          })}
        </div>
        {cards.length > 1 && <><button type="button" className="hm-arrow hc-arrow" data-side="l" aria-label="The one before" disabled={at === 0} onClick={() => go(at - 1)}>‹</button>
          <button type="button" className="hm-arrow hc-arrow" data-side="r" aria-label="The next one" disabled={at === cards.length - 1} onClick={() => go(at + 1)}>›</button></>}
        <div className="hc-foot">
          {now.l && !now.l.onTheWay ? <Gold onClick={() => onOpen(now.id)}>See his career</Gold>
            : <><p className="hm-big">{now.l ? "On the way" : "This card is yours"}</p><em>{now.l ? "Retire and this card turns gold, for good." : "Finish a career and it carries your name for good."}</em></>}
        </div>
      </div>
      {hallBar(ways)}
    </div>
  );
}

/** The card: front, back, and its thick gold edge. */
function Card({ l, near = true }: { l: Legend | null; near?: boolean }) {
  return (
    <div className="hc-body" data-dark={l?.onTheWay ? "" : undefined} style={style({ "--club": l ? readableGlow(l.kit) : "#ffc46b" })}>
      {Array.from({ length: 7 }, (_, i) => <i key={i} className="hc-edge" style={style({ "--z": `${(i - 3) * 1.5}px` })} />)}
      <div className="hc-front">
        {l ? <><div className="hc-window">{near && <HimAtHome l={l} />}<i className="hc-tint" /></div>
          <div className="hc-frame" /><div className="hc-corner"><b>{l.goals}</b><span>{l.goals === 1 ? "goal" : "goals"}</span>{l.balls > 0 && (
            // eslint-disable-next-line @next/next/no-img-element
            <i><img src="/star/hall/ball.webp" alt="Golden Balls" draggable={false} />{l.balls}</i>)}</div>
          <div className="hc-name"><strong style={style({ "--fit": nameSize(l.last) })}>{l.last}</strong><small>{l.onTheWay ? `${l.clubShort} · ${l.title}` : `${l.title} · ${l.years}`}</small></div></>
          : <div className="hc-blank"><strong>Your name</strong></div>}
        <i className="hc-shine" />
      </div>
      <div className="hc-back"><div className="hc-backing" />{near && <CardBack l={l} />}</div>
    </div>
  );
}
const Num = ({ n, one, many }: { n: number; one: string; many?: string }) => <div><b>{n}</b><span>{n === 1 ? one : many ?? `${one}s`}</span></div>;
function CardBack({ l }: { l: Legend | null }) {
  if (!l) return <div className="hc-stats"><h3>Your name</h3><p>Your goals, your trophies and your clubs go on this side.</p></div>;
  return (
    <div className="hc-stats"><h3 style={style({ "--fit": nameSize(l.last) })}>{l.last}</h3>
      <div className="hc-nums"><Num n={l.goals} one="goal" /><Num n={l.apps} one="game" /><Num n={l.assists} one="assist" /><Num n={l.trophyCount} one="trophy" many="trophies" /></div>
      {l.trophies.length > 0 && <div className="hc-cups">{l.trophies.slice(0, 5).map((t) => <span key={t.name}><Trophy t={t} /><b>{t.count}</b></span>)}</div>}
      <ul>{l.clubs.slice(0, l.trophies.length ? 3 : 5).map((c) => <li key={c.club}><i style={style({ "--a": c.kit.a, "--b": c.kit.b })} /><b>{c.short}</b><span>{count(c.goals, "goal")}</span></li>)}</ul>
    </div>
  );
}

/** His own page: his card on the desk, everything else laid out beside it. */
export function CardLegend({ l, ways }: { l: Legend; ways: LegendWays }) {
  const [flip, setFlip] = useState(false);
  return (
    <div className="hf-page hc-page" data-hall-look="cards" data-legend={l.id} style={style({ "--club": readableGlow(l.kit) })}>
      <div className="hf-scroll">
        <div className="hc-lay">
          <div role="button" tabIndex={0} className="hc-card hc-big" data-at="0" data-flip={flip ? "" : undefined} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setFlip((v) => !v); } }} onClick={() => setFlip((v) => !v)} aria-label={`${l.name}. Turn the card over`} style={style({ "--d": 0, "--far": 0, "--turn": flip ? "180deg" : "0deg", "--tilt": "0deg", "--shine": 0 })}><Card l={l} /></div>
          <div className="hf-body">
            <div className="hf-nums"><div data-big><b>{l.goals}</b><span>{l.goals === 1 ? "goal" : "goals"}</span></div><Num n={l.apps} one="game" /><Num n={l.assists} one="assist" /><Num n={l.trophyCount} one="trophy" many="trophies" /></div>
            <h2>His trophies</h2><TrophyShelf l={l} />
            {l.moments.length > 0 && <><h2>His best moments</h2><Moments l={l} onGoal={ways.onGoal} /></>}
            {l.clubs.length > 0 && <><h2>His clubs</h2><ul className="hm-clubs">{l.clubs.map((c) => <li key={c.club} style={style({ "--a": c.kit.a, "--b": c.kit.b })}><i /><div><b>{c.short}</b><span>{clubLine(c)}</span></div><em>{c.years}</em></li>)}</ul></>}
            <RemoveLine onRemove={ways.onRemove} />
          </div>
        </div>
      </div>
      {legendBar(ways, "All cards")}
    </div>
  );
}
