"use client";

/**
 * YOUR THREE CAREERS AS CARDS (card D1; Harry, 29 Dec 2026: "your grounds but change the name and make it so it's your 3d
 * character at that time in the save"). Each is your own player as he is in that save, in front of the ground that career
 * has reached. All three on one screen: under each other on a phone, side by side on a computer.
 */
import { useEffect, useState } from "react";
import ClubBadge from "@/components/star/ClubBadge";
import { clubTheme } from "@/components/star/ui";
import { menuClubName } from "@/lib/star/menu/mainMenu";
import { firstNameOf, type Place } from "@/lib/star/myCareers/cards";
import { Cups, Dots, State, type CareersLookProps } from "./parts";
import { GroundPicture } from "./pictures";

const Badge = ({ p, size }: { p: Place; size: number }) => {
  if (!p.club) return null;
  const t = clubTheme(p.club, p.career ?? undefined);
  return <span className="yc-badge"><ClubBadge club={p.club} kit={{ shirt: t.shirt, trim: t.trim }} size={size} /></span>;
};
const Stars = ({ p }: { p: Place }) => (p.stars === null ? null : <i className="yc-stars" aria-label={`Level ${p.stars}`}>★{p.stars}</i>);

/** The words and buttons of one career. The whole card is the button; the dots and the fix lie over it. */
function Words({ p, q, cups, badge }: { p: Place; q: CareersLookProps; cups: number; badge: number }) {
  const line = q.lines.get(p.slot);
  return (
    <div className="yc-words">
      <span className="yc-name mm-display">{p.name}</span>
      <span className="yc-club"><Badge p={p} size={badge} /><span>{p.club ? menuClubName(p.club) : p.season !== null ? "On trial" : ""}</span><Stars p={p} /></span>
      <span className="yc-when">{[p.retired ? "Retired" : p.season ? `Season ${p.season}` : null, p.age !== null ? `Age ${p.age}` : null].filter(Boolean).join(" · ")}</span>
      {cups > 0 && <Cups p={p} height={cups} most={4} />}
      {line && !q.replace && <State s={line} onFix={() => q.onFix(p)} />}
      {q.replace && <span className="yc-replace">Replace</span>}
    </div>
  );
}

/** A place with no career in it: new, being asked about, no signal, or one that will not open. */
function Other({ p, q }: { p: Place; q: CareersLookProps }) {
  const back = q.backs.get(p.slot);
  if (p.kind === "wont-open") return (
    <div className="yc-empty"><b className="mm-display">{p.name ? `${firstNameOf(p.name)} won't open` : "Won't open"}</b><small>Nothing is lost. Tap to see</small></div>
  );
  if (p.kind === "asking") return <div className="yc-empty"><i className="yc-spin yc-spin-l" aria-hidden /><small>Looking for your career</small></div>;
  if (p.kind === "no-signal") return <div className="yc-empty"><b className="mm-display">No signal</b><small>There may be a career here. Tap to try again</small></div>;
  return (
    <div className="yc-empty">
      <span className="yc-plus" aria-hidden><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg></span>
      <b className="mm-display">New career</b>
      {back && !q.replace && <button type="button" className="yc-bring" data-yc-bring={p.slot} onClick={() => q.onBringBack(p)}>Bring back {back.playerName}</button>}
    </div>
  );
}

function Card({ p, q, children }: { p: Place; q: CareersLookProps; children: React.ReactNode }) {
  const says = p.kind === "career" ? (q.replace ? `Replace ${p.name}` : `Play ${p.name}`) : p.kind === "new" ? "New career" : p.kind === "wont-open" ? `${p.name || "This career"} won't open` : "Try again";
  return (
    <section className="yc-card" data-yc-card={p.slot} data-kind={p.kind} data-playing={p.playing ? "" : undefined}>
      {children}
      <button type="button" className="yc-tap" aria-label={says} data-yc-play={p.slot} onClick={() => q.onTap(p)} disabled={p.kind === "asking"} />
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

export function Careers(q: CareersLookProps) {
  const wide = useWide();
  return (
    <div className="yc-grounds">
      {q.cards.map((p) => (
        <Card key={p.slot} p={p} q={q}>
          {p.kind === "career" ? <><GroundPicture p={p} wide={!wide} /><div className="yc-shade" aria-hidden /><Words p={p} q={q} cups={30} badge={26} /></> : <>{p.kind === "new" && <div className="yc-park" aria-hidden />}<Other p={p} q={q} /></>}
        </Card>
      ))}
    </div>
  );
}
