"use client";

/**
 * THREE WAYS TO DRAW YOUR THREE CAREERS (card D1). Same flow, same words, same buttons; only the picture and the layout
 * change. Harry picks one on /star-careers-dev; the other two then go.
 *   Grounds   you from behind at the ground your career has reached, all three on one screen
 *   Pegs      your shirt on its peg in the dressing room, your trophies on the shelf above it
 *   Colours   a poster in your club's colours, the career you are playing the biggest
 */
import { useEffect, useRef, useState } from "react";
import ClubBadge from "@/components/star/ClubBadge";
import { clubTheme } from "@/components/star/ui";
import { menuClubName } from "@/lib/star/menu/mainMenu";
import { firstNameOf, type Place } from "@/lib/star/myCareers/cards";
import { EMPTY_SHELF, ROOM, roomOf } from "@/lib/star/myCareers/paintPeg";
import { Cups, Dots, State, type CareersLookProps } from "./parts";
import { ColoursPicture, EmptyPeg, GroundPicture, PegPicture, stageOfPlace } from "./pictures";

const Badge = ({ p, size }: { p: Place; size: number }) => {
  if (!p.club) return null;
  const t = clubTheme(p.club, p.career ?? undefined);
  return <span className="mc-badge"><ClubBadge club={p.club} kit={{ shirt: t.shirt, trim: t.trim }} size={size} /></span>;
};
const Stars = ({ p }: { p: Place }) => (p.stars === null ? null : <i className="mc-stars" aria-label={`Level ${p.stars}`}>★{p.stars}</i>);

/** The words and buttons of one career. The whole card is the button; the dots and the fix lie over it. */
function Words({ p, q, cups, badge, play }: { p: Place; q: CareersLookProps; cups: number; badge: number; play?: boolean }) {
  const line = q.lines.get(p.slot);
  return (
    <div className="mc-words">
      <span className="mc-name mm-display">{p.name}</span>
      <span className="mc-club"><Badge p={p} size={badge} /><span>{p.club ? menuClubName(p.club) : p.season !== null ? "On trial" : ""}</span><Stars p={p} /></span>
      <span className="mc-when">{[p.retired ? "Retired" : p.season ? `Season ${p.season}` : null, p.age !== null ? `Age ${p.age}` : null].filter(Boolean).join(" · ")}</span>
      {cups > 0 && <Cups p={p} height={cups} most={4} />}
      {line && !q.replace && <State s={line} onFix={() => q.onFix(p)} />}
      {q.replace && <span className="mc-replace">Replace</span>}
      {play && !q.replace && <span className="mc-gold mc-play" aria-hidden><span>Play</span></span>}
    </div>
  );
}

/** A place with no career in it: new, being asked about, no signal, or one that will not open. */
function Other({ p, q }: { p: Place; q: CareersLookProps }) {
  const back = q.backs.get(p.slot);
  if (p.kind === "wont-open") return (
    <div className="mc-empty"><b className="mm-display">{p.name ? `${firstNameOf(p.name)} won't open` : "Won't open"}</b><small>Nothing is lost. Tap to see</small></div>
  );
  if (p.kind === "asking") return <div className="mc-empty"><i className="mc-spin mc-spin-l" aria-hidden /><small>Looking for your career</small></div>;
  if (p.kind === "no-signal") return <div className="mc-empty"><b className="mm-display">No signal</b><small>There may be a career here. Tap to try again</small></div>;
  return (
    <div className="mc-empty">
      <span className="mc-plus" aria-hidden><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg></span>
      <b className="mm-display">New career</b>
      {back && !q.replace && <button type="button" className="mc-bring" data-mc-bring={p.slot} onClick={() => q.onBringBack(p)}>Bring back {back.playerName}</button>}
    </div>
  );
}

function Card({ p, q, children, className = "", style }: { p: Place; q: CareersLookProps; children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const says = p.kind === "career" ? (q.replace ? `Replace ${p.name}` : `Play ${p.name}`) : p.kind === "new" ? "New career" : p.kind === "wont-open" ? `${p.name || "This career"} won't open` : "Try again";
  return (
    <section className={`mc-card ${className}`} data-mc-card={p.slot} data-kind={p.kind} data-playing={p.playing ? "" : undefined} style={style}>
      {children}
      <button type="button" className="mc-tap" aria-label={says} data-mc-play={p.slot} onClick={() => q.onTap(p)} disabled={p.kind === "asking"} />
      {p.kind === "career" && !q.replace && <Dots p={p} onDots={q.onDots} />}
    </section>
  );
}

/** A computer (or a tablet on its side): the three stand side by side. */
export function useWide(): boolean {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 900px) and (min-aspect-ratio: 1/1)"), set = () => setWide(m.matches);
    set(); m.addEventListener("change", set); return () => m.removeEventListener("change", set);
  }, []);
  return wide;
}

export function Grounds(q: CareersLookProps) {
  const wide = useWide();
  return (
    <div className="mc-grounds">
      {q.cards.map((p) => (
        <Card key={p.slot} p={p} q={q}>
          {p.kind === "career" ? <><GroundPicture p={p} wide={!wide} /><div className="mc-shade" aria-hidden /><Words p={p} q={q} cups={30} badge={26} /></> : <>{p.kind === "new" && <div className="mc-park" aria-hidden />}<Other p={p} q={q} /></>}
        </Card>
      ))}
    </div>
  );
}

export function Pegs(q: CareersLookProps) {
  const row = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const first = q.cards.findIndex((p) => p.playing);
  useEffect(() => {
    const r = row.current, el = r?.children[Math.max(0, first)] as HTMLElement | undefined;
    if (r && el) r.scrollLeft = el.offsetLeft - (r.clientWidth - el.clientWidth) / 2;
  }, [first]);
  const seen = () => {
    const r = row.current; if (!r) return;
    const mid = r.scrollLeft + r.clientWidth / 2;
    let best = 0, d = Infinity;
    Array.from(r.children).forEach((c, i) => { const e = c as HTMLElement, x = Math.abs(e.offsetLeft + e.clientWidth / 2 - mid); if (x < d) { d = x; best = i; } });
    setAt(best);
  };
  return (
    <>
      <div className="mc-pegs" ref={row} onScroll={seen}>
        {q.cards.map((p) => (
          <Card key={p.slot} p={p} q={q} style={{ "--shelf": p.kind === "career" ? ROOM[roomOf(stageOfPlace(p))].shelf : EMPTY_SHELF } as React.CSSProperties}>
            <div className="mc-room">
              {p.kind === "career" ? <PegPicture p={p} /> : <EmptyPeg />}
              {p.kind === "career" && <div className="mc-shelf"><Cups p={p} height={62} most={5} /></div>}
            </div>
            <div className="mc-shade" aria-hidden />
            {p.kind === "career" ? <Words p={p} q={q} cups={0} badge={28} play /> : <Other p={p} q={q} />}
          </Card>
        ))}
      </div>
      <div className="mc-spots" aria-hidden>{q.cards.map((p, i) => <i key={p.slot} data-on={i === at ? "" : undefined} />)}</div>
    </>
  );
}

export function Colours(q: CareersLookProps) {
  // the one you are playing is the big one; with none, the first career, then the first place
  const lead = q.cards.find((p) => p.playing) ?? q.cards.find((p) => p.kind === "career") ?? q.cards[0];
  const order = lead ? [lead, ...q.cards.filter((p) => p !== lead)] : [];
  return (
    <div className="mc-posters">
      {order.map((p, i) => (
        <Card key={p.slot} p={p} q={q} className={i === 0 ? "mc-lead" : ""}>
          {p.kind === "career" ? <><ColoursPicture p={p} /><div className="mc-shade" aria-hidden /><Words p={p} q={q} cups={i === 0 ? 40 : 0} badge={i === 0 ? 30 : 22} play={i === 0} /></> : <>{p.kind === "new" && <div className="mc-park" aria-hidden />}<Other p={p} q={q} /></>}
        </Card>
      ))}
    </div>
  );
}
