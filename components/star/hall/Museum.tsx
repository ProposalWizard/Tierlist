"use client";

/**
 * LOOK A, THE MUSEUM (card E5). You walk a dark marble hall: one lit arch for each legend, him on the plinth, his trophies in
 * the case in front, his name cut into it. Swipe (or the arrows) to walk to the next. The last arch is dark: the career you
 * are playing now stands in it and its light comes on when he retires; with no career at all, the Golden Ball stands there.
 *
 * The still picture is there at once (public/star/hall/museum-*.webp, him and the trophies laid on it by museum.ts). The live
 * 3D of the same hall comes in on top when it is ready (lib/star/hall/museum3d.ts), and never on Low, with reduced motion or
 * without 3D: then the stills are the whole thing, and slide from arch to arch.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { CASE, PLINTH_TOP, TROPHY_METRES, caseSpots, spot, viewFor, type View } from "@/lib/star/hall/museum";
import { count, inHisShirt, TROPHY_TALL, type HallRoom, type Legend } from "@/lib/star/hall/legend";
import type { MuseumLive } from "@/lib/star/hall/museum3d";
import { YOU_WHOLE } from "@/lib/star/youPicture/make";
import { youLook } from "@/lib/star/youPicture/look";
import { readableGlow } from "@/lib/star/hall/colours";
import { Gold, Him, Trophy, clubLine, hallBar, legendBar, Moments, nameSize, RemoveLine, style, TrophyShelf, useBox, useStill, type HallWays, type LegendWays } from "./parts";

type Bay = { id: string; l: Legend | null };
export const baysOf = (room: HallRoom): Bay[] => [...room.legends.map((l) => ({ id: l.id, l })), { id: "next", l: room.next }];
const underOf = (l: Legend | null) => (l ? `${l.clubShort} · ${l.title}` : "Your first legend");
const pc = (n: number) => `${(n * 100).toFixed(3)}%`;

export default function Museum({ room, start, ways, onOpen, note }: { room: HallRoom; start?: string; ways: HallWays; onOpen: (id: string) => void; note?: string | null }) {
  const bays = useMemo(() => baysOf(room), [room]);
  const first = Math.max(0, bays.findIndex((b) => b.id === start));
  const [at, setAt] = useState(first), [box, size] = useBox<HTMLDivElement>(), track = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef<MuseumLive | null>(null), [on, setOn] = useState(false), still = useStill();
  const v = size ? viewFor(size.w, size.h) : null, key = bays.map((b) => b.id).join("|");

  // the walk is the page's own sideways scroll: a finger, a trackpad, the arrows and the keys all work the same way
  useEffect(() => { const t = track.current; if (t && size) t.scrollLeft = at * t.clientWidth; }, [size?.w]); // eslint-disable-line react-hooks/exhaustive-deps
  const moved = () => {
    const t = track.current; if (!t) return;
    const x = t.scrollLeft / Math.max(1, t.clientWidth), i = Math.max(0, Math.min(bays.length - 1, Math.round(x)));
    live.current?.walk(x); if (i !== at) setAt(i);
  };
  const go = (i: number) => { const t = track.current; if (t) t.scrollTo({ left: i * t.clientWidth, behavior: still ? "auto" : "smooth" }); };

  useEffect(() => {
    if (still || !canvas.current || !size) return;
    let dead = false, mine: MuseumLive | null = null;
    // (the page is on screen and still first; the hall comes in behind it)
    const wait = setTimeout(async () => {
      const [{ quality3dTier }, { softwareDrawing, webglAvailable }] = await Promise.all([import("@/lib/star/three3d/quality"), import("@/lib/star/three3d/webglProbe")]);
      if (dead || quality3dTier() === "low" || !webglAvailable() || softwareDrawing()) return;
      const { openMuseum } = await import("@/lib/star/hall/museum3d");
      if (dead || !canvas.current) return;
      const m = await openMuseum(canvas.current, bays.map((b) => ({ id: b.id, look: b.l ? youLook(inHisShirt(b.l), "leg") : null, trophies: b.l ? b.l.trophies.slice(0, 7) : [], glow: b.l && !b.l.onTheWay ? readableGlow(b.l.kit) : "#ffc46b", lit: !!b.l && !b.l.onTheWay, name: b.l?.last ?? "Your name", under: underOf(b.l) })), () => { live.current = null; setOn(false); });
      if (dead || !m) { m?.close(); return; }
      mine = live.current = m;
      const t = track.current; m.walk(t ? t.scrollLeft / Math.max(1, t.clientWidth) : at, true);
      m.ready.then(() => { if (!dead) setOn(true); });
    }, 350);
    return () => { dead = true; clearTimeout(wait); mine?.close(); live.current = null; setOn(false); };
  }, [still, key, !!size]); // eslint-disable-line react-hooks/exhaustive-deps

  const now = bays[at];
  return (
    <div className="hm" data-hall-look="museum" data-live={on ? "" : undefined}>
      <div className="hm-stage" ref={box}>
        <canvas ref={canvas} className="hm-live" aria-hidden />
        <header className="hm-head"><h1>Hall of Fame</h1><p>{bays.length > 1 ? `${at + 1} of ${bays.length}` : note ?? "Your careers"}</p></header>
        <div className="hm-track" ref={track} onScroll={moved} onClick={() => live.current?.turn()} tabIndex={-1}>
          {bays.map((b, i) => (
            <section key={b.id} className="hm-bay" aria-label={b.l?.name ?? "Your first legend"} data-on={i === at ? "" : undefined}>
              {v && Math.abs(i - at) <= (v.pic === "wide" ? 2 : 1) && <Still bay={b} v={v} />}
            </section>
          ))}
        </div>
        {bays.length > 1 && <><button type="button" className="hm-arrow" data-side="l" aria-label="The one before" disabled={at === 0} onClick={() => go(at - 1)}>‹</button>
          <button type="button" className="hm-arrow" data-side="r" aria-label="The next one" disabled={at === bays.length - 1} onClick={() => go(at + 1)}>›</button></>}
        <div className="hm-foot" key={now.id}>
          {now.l ? (now.l.onTheWay
            ? <><p><b>{now.l.goals}</b> {now.l.goals === 1 ? "goal" : "goals"} so far<i /><b>{now.l.trophyCount}</b> {now.l.trophyCount === 1 ? "trophy" : "trophies"}</p><em>Retire and his light comes on, for good.</em></>
            : <><p><b>{now.l.goals}</b> {now.l.goals === 1 ? "goal" : "goals"}<i /><b>{now.l.trophyCount}</b> {now.l.trophyCount === 1 ? "trophy" : "trophies"}</p><Gold onClick={() => onOpen(now.id)}>See his career</Gold></>)
            : <><p className="hm-big">This place is yours</p><em>Finish a career and he stands here for good.</em></>}
        </div>
      </div>
      {hallBar(ways)}
    </div>
  );
}

/** One arch as a picture: the hall, his club's light, him, his trophies, his name on the case. */
function Still({ bay: { l }, v }: { bay: Bay; v: View }) {
  const s = spot(v, 0, 0, PLINTH_TOP), dark = !l || l.onTheWay, tr = l?.trophies.slice(0, 7) ?? [], places = caseSpots(tr.length), front = spot(v, 0, CASE.front, 0.17);
  return (
    <div className="hm-still" data-dark={dark ? "" : undefined} style={style({ aspectRatio: v.picAspect })}>
      <div className="hm-room" style={{ backgroundImage: `url(/star/hall/museum-${v.pic}.webp)` }} />
      <div className="hm-glow" style={{ backgroundImage: `url(/star/hall/museum-${v.pic}-glow.webp)`, backgroundColor: dark ? "#5b4a34" : readableGlow(l!.kit) }} />
      <i className="hm-shade" style={{ left: "50%", top: pc(s.y), height: pc(0.36 * s.m) }} />
      {l ? <div className="hm-him" style={{ top: pc(s.y + YOU_WHOLE.under * s.m), height: pc(YOU_WHOLE.tall * s.m) }}><Him l={l} /></div>
        // eslint-disable-next-line @next/next/no-img-element
        : <img className="hm-prize" src="/star/hall/ball.webp" alt="" draggable={false} style={{ top: pc(s.y + 0.02 * s.m), height: pc(1.18 * s.m) }} />}
      {tr.map((t, i) => { const p = spot(v, places[i].x, places[i].y, CASE.top); return <div key={t.name} className="hm-cup" style={{ left: `calc(50% + ${pc(p.x / v.picAspect)})`, top: pc(p.y), height: pc(TROPHY_METRES * TROPHY_TALL[t.shape] * p.m), zIndex: i ? 1 : 2 }}><Trophy t={t} /></div>; })}
      <div className="hm-name" style={{ top: pc(front.y), "--u": `${(front.m * 100).toFixed(3)}` } as React.CSSProperties}>
        <strong style={style({ "--fit": nameSize(l?.last ?? "Your name") })}>{l ? l.last : "Your name"}</strong>
        <small>{underOf(l)}</small>
      </div>
    </div>
  );
}

/** His own page: him in his arch, then everything he won on black marble shelves. */
export function MuseumLegend({ l, ways }: { l: Legend; ways: LegendWays }) {
  return (
    <div className="hf-page hm-page" data-hall-look="museum" data-legend={l.id} style={style({ "--club": readableGlow(l.kit) })}>
      <div className="hf-scroll">
        <header className="hm-top">
          <div className="hm-arch" aria-hidden />
          <Him l={l} className="hm-top-him" />
          <div className="hm-top-words"><small>{l.title}</small><h1 style={style({ "--fit": nameSize(l.last) })}>{l.first !== l.last && <span>{l.first}</span>}{l.last}</h1><p>{l.years} · {l.clubShort}</p></div>
        </header>
        <div className="hf-body">
          <div className="hf-nums"><div data-big><b>{l.goals}</b><span>{l.goals === 1 ? "goal" : "goals"}</span></div><div><b>{l.apps}</b><span>{l.apps === 1 ? "game" : "games"}</span></div><div><b>{l.assists}</b><span>{l.assists === 1 ? "assist" : "assists"}</span></div><div><b>{l.trophyCount}</b><span>{l.trophyCount === 1 ? "trophy" : "trophies"}</span></div></div>
          <h2>His trophies</h2><TrophyShelf l={l} />
          {l.moments.length > 0 && <><h2>His best moments</h2><Moments l={l} onGoal={ways.onGoal} /></>}
          {l.clubs.length > 0 && <><h2>His clubs</h2><ul className="hm-clubs">{l.clubs.map((c) => <li key={c.club} style={style({ "--a": c.kit.a, "--b": c.kit.b })}><i /><div><b>{c.short}</b><span>{clubLine(c)}</span></div><em>{c.years}</em></li>)}</ul></>}
          <RemoveLine onRemove={ways.onRemove} />
          <p className="hf-count">{count(l.seasons, "season")}</p>
        </div>
      </div>
      {legendBar(ways)}
    </div>
  );
}
