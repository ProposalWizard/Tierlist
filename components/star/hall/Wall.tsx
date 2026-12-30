"use client";

/**
 * LOOK B, THE SHIRT WALL (card E5): the players' corridor of an old ground. Every legend's shirt hangs framed on the bricks
 * under its own brass lamp, name and number up. The newest is the big one, and he stands beside it. The next frame waits:
 * for the career you are playing now (your shirt, its lamp still off), or empty, for the first one.
 *
 * Everything is a picture (the wall, frame and lamp: tools/hall/wall.py), laid brick to brick: `--b` is one brick's width,
 * a big piece is 8 bricks by 32, a small one 4 by 16, so the courses of bricks run through the whole wall.
 */
import type { HallRoom, Legend } from "@/lib/star/hall/legend";
import { count } from "@/lib/star/hall/legend";
import { Gold, HimClose, Moments, RemoveLine, Shirt, TrophyShelf, clubLine, hallBar, legendBar, nameSize, style, type HallWays, type LegendWays } from "./parts";
import { readableGlow } from "@/lib/star/hall/colours";

export default function Wall({ room, ways, onOpen, note }: { room: HallRoom; ways: HallWays; onOpen: (id: string) => void; note?: string | null }) {
  const [first, ...rest] = room.legends, { next } = room;
  return (
    <div className="hw" data-hall-look="wall">
      <div className="hf-scroll hw-wall">
        <header className="hw-title"><h1>Hall of Fame</h1><p>{room.legends.length ? `${count(room.legends.length, "legend")}` : note ?? "Every career ends up on this wall"}</p></header>
        <div className="hw-frames" data-one={rest.length ? undefined : ""}>
          {first ? <Big l={first} onOpen={() => onOpen(first.id)} /> : <BigEmpty next={next} />}
          <div className="hw-small">
            {rest.map((l) => <Small key={l.id} l={l} onOpen={() => onOpen(l.id)} />)}
            {first ? <Next next={next} /> : <><Unlit /><Unlit /></>}
            {/* the corridor goes on: plain bricks to the end of the row */}
            {first && rest.length % 2 === 0 && <div className="hw-bricks" aria-hidden />}
          </div>
        </div>
      </div>
      {hallBar(ways)}
    </div>
  );
}

const Plate = ({ children }: { children: string }) => <span className="hw-plate" style={style({ "--fit": nameSize(children) })}>{children}</span>;

function Big({ l, onOpen }: { l: Legend; onOpen: () => void }) {
  return (
    <section className="hw-big" style={style({ "--club": readableGlow(l.kit) })}>
      <button type="button" className="hw-hit" onClick={onOpen} aria-label={`${l.name}, his page`} />
      <Shirt kit={l.kit} name={l.last} number={l.number} high={820} className="hw-shirt" />
      <Plate>{`${l.clubShort} ${l.years}`}</Plate>
      <HimClose l={l} className="hw-him" />
      <div className="hw-words"><p><b>{l.goals}</b> {l.goals === 1 ? "goal" : "goals"}<i /><b>{l.trophyCount}</b> {l.trophyCount === 1 ? "trophy" : "trophies"}</p><Gold small onClick={onOpen}>See his career</Gold></div>
    </section>
  );
}
function BigEmpty({ next }: { next: Legend | null }) {
  return (
    <section className="hw-big" data-dark={next ? "" : undefined} data-empty={next ? undefined : ""}>
      {next ? <Shirt kit={next.kit} name={next.last} number={next.number} high={820} className="hw-shirt" /> : <span className="hw-ghost" aria-hidden><b>?</b></span>}
      <Plate>{next ? "Waiting for you" : "Your name here"}</Plate>
      {next ? <HimClose l={next} className="hw-him" />
        // eslint-disable-next-line @next/next/no-img-element
        : <img className="hw-prize" src="/star/hall/ball.webp" alt="" draggable={false} />}
      <div className="hw-words">{next ? <><p><b>{next.goals}</b> {next.goals === 1 ? "goal" : "goals"} so far<i /><b>{next.trophyCount}</b> {next.trophyCount === 1 ? "trophy" : "trophies"}</p><em>Retire and this lamp comes on, for good.</em></>
        : <><h2 style={style({ "--fit": 0.84 })}>Your shirt goes here</h2><em>Finish a career and it hangs on this wall for good.</em></>}</div>
    </section>
  );
}
function Small({ l, onOpen }: { l: Legend; onOpen: () => void }) {
  return (
    <button type="button" className="hw-one" onClick={onOpen} aria-label={`${l.name}, ${l.goals} goals`}>
      <Shirt kit={l.kit} name={l.last} number={l.number} high={420} className="hw-shirt" /><Plate>{l.last}</Plate>
      <span className="hw-under"><b>{l.goals}</b> goals{l.balls > 0 && (
        // eslint-disable-next-line @next/next/no-img-element
        <i><img src="/star/hall/ball.webp" alt="Golden Balls" />{l.balls}</i>)}</span>
    </button>
  );
}
/** A frame with its lamp off: the wall has room for more. */
const Unlit = () => <div className="hw-one" data-dark aria-hidden />;
function Next({ next }: { next: Legend | null }) {
  return (
    <div className="hw-one" data-dark>
      {next ? <Shirt kit={next.kit} name={next.last} number={next.number} high={420} className="hw-shirt" /> : <span className="hw-ghost" aria-hidden><b>?</b></span>}
      <Plate>{next ? next.last : "Your name here"}</Plate><span className="hw-under">{next ? "Still playing" : "The next one"}</span>
    </div>
  );
}

/** His own page: his part of the wall. A frame for every club he played for, his trophies on the shelf under them. */
export function WallLegend({ l, ways }: { l: Legend; ways: LegendWays }) {
  return (
    <div className="hf-page hw-page" data-hall-look="wall" data-legend={l.id} style={style({ "--club": readableGlow(l.kit) })}>
      <div className="hf-scroll">
        <header className="hw-top">
          <div className="hw-top-bricks" aria-hidden />
          <HimClose l={l} className="hw-top-him" />
          <div className="hw-top-words"><small>{l.title}</small><h1 style={style({ "--fit": nameSize(l.last) })}>{l.first !== l.last && <span>{l.first}</span>}{l.last}</h1><p><b>{l.goals}</b> {l.goals === 1 ? "goal" : "goals"}<br />{count(l.apps, "game")}<br />{count(l.assists, "assist")}</p></div>
        </header>
        <div className="hf-body">
          {l.clubs.length > 0 && <div className="hw-clubs" data-few={l.clubs.length < 3 ? "" : undefined}>{l.clubs.map((c) => (
            <figure key={c.club}><div className="hw-one"><Shirt kit={c.kit} name={l.last} number={l.number} high={420} className="hw-shirt" /><Plate>{c.years}</Plate></div><figcaption><b>{c.short}</b><span>{clubLine(c)}</span></figcaption></figure>
          ))}</div>}
          <h2>{l.trophyCount ? count(l.trophyCount, "trophy", "trophies") : "The trophy shelf"}</h2><TrophyShelf l={l} />
          {l.moments.length > 0 && <><h2>His best moments</h2><Moments l={l} onGoal={ways.onGoal} /></>}
          <RemoveLine onRemove={ways.onRemove} />
        </div>
      </div>
      {legendBar(ways, "The wall")}
    </div>
  );
}
