"use client";

/**
 * THE THREE LAYOUTS OF THE MAIN MENU (card E2, 30 Dec 2026), on the same picture and with the same choices:
 *   OneButton    your career on a strip, one gold Continue, five small ones under it on one line
 *   TwoCards     your career and Story mode as two big cards side by side, one line of small ones under them
 *   TitleWords   big words down the side, one tiny line at the very bottom
 * What stands on the small line, and what goes behind More, is lib/star/menu/career/line.ts. CareerMenu.tsx does the rest.
 */
import type { CSSProperties, ReactNode, RefObject } from "react";
import type { CareerState } from "@/lib/star/types";
import { divisionOf, leagueNameFor } from "@/lib/star/calendar";
import { menuClubName, type MenuItem, type MenuScene } from "@/lib/star/menu/mainMenu";
import { LINE_LABEL, type LineHas, type LineItem } from "@/lib/star/menu/career/line";
import type { ClubTheme } from "@/components/star/ui";
import ClubBadge from "@/components/star/ClubBadge";
import FitName from "../FitName";
import OurTrophy, { trophyDrawScale } from "../OurTrophy";

export interface MenuBits {
  career: CareerState | null; club: string | null; theme: ClubTheme | null; stars: number; scene: MenuScene;
  /** How far the story is ("Chapter 3"), or "Story mode". */
  story: string;
  line: LineItem[]; has: LineHas; hallCount: number; primary: "continue" | "new"; notes: ReactNode;
  goRef: RefObject<HTMLButtonElement>;
  go: (id: MenuItem) => void; small: (id: LineItem) => void;
}
const i = (n: number) => ({ "--i": n }) as CSSProperties;
const FIRST = "Every legend starts here";
const GO = { continue: "Continue", new: "New career" } as const;

// ── the parts ──────────────────────────────────────────────────────────────

function Crest({ m, size }: { m: MenuBits; size: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <span className="cm-crest" style={{ width: size + 2, height: size + 2 }}>{m.club ? <ClubBadge club={m.club} kit={m.theme ? { shirt: m.theme.shirt, trim: m.theme.trim } : undefined} size={size} /> : <img src="/star/loading/ball.webp" alt="" width={size - 6} height={size - 6} draggable={false} />}</span>;
}
/** Your trophies, small: our own designs (OurTrophy.tsx), never a real trophy's picture. */
function Cups({ m, tall }: { m: MenuBits; tall: number }) {
  const shelf = m.scene.shelf, cups = shelf.slice(0, shelf.length > 3 ? 2 : 3), more = shelf.length - cups.length + m.scene.moreKinds;
  if (!cups.length) return null;
  return (
    <span className="cm-cups" role="img" aria-label={`Won: ${shelf.map((t) => t.name).join(", ")}`}>
      {cups.map((t) => <OurTrophy key={t.name} name={t.name} height={Math.round(tall * trophyDrawScale(t.name))} />)}
      {more > 0 && <i>+{more}</i>}
    </span>
  );
}
const seasonOf = (c: CareerState) => (c.retired ? "Retired" : `Season ${c.season}`);

/** Your career on one strip. */
function Who({ m }: { m: MenuBits }) {
  const c = m.career;
  if (!c) return <p className="cm-first cm-in" style={i(0)} data-mm-headline>{FIRST}</p>;
  return (
    <div className="cm-who cm-in" style={i(0)} data-mm-headline>
      <Crest m={m} size={44} />
      <span className="cm-lines">
        <b className="mm-display">{m.club ? menuClubName(m.club) : `${c.player.firstName} ${c.player.lastName}`}</b>
        <small><i aria-label={`Level ${m.stars}`}>★{m.stars}</i>{m.club ? leagueNameFor(divisionOf(c)) : "On trial"} · {seasonOf(c)}</small>
      </span>
      <Cups m={m} tall={34} />
    </div>
  );
}
/** The small ones, on one line, always: they share it equally, whatever the phone. */
function SmallLine({ m, at }: { m: MenuBits; at: number }) {
  return (
    <nav className="cm-line cm-in" style={i(at)} data-mm-line>
      {m.line.map((id) => <button key={id} type="button" className="cm-tile" onClick={() => m.small(id)} data-mm-item={id} aria-haspopup={id === "more" ? "dialog" : undefined}><Icon id={id} /><span>{LINE_LABEL[id]}</span></button>)}
    </nav>
  );
}
function Gold({ children }: { children: ReactNode }) { return <span className="cm-gold"><i className="mm-shine" aria-hidden />{children}</span>; }

// ── 1: one button ──────────────────────────────────────────────────────────

export function OneButton(m: MenuBits) {
  return (
    <>
      <Who m={m} />
      {m.notes}
      <button ref={m.goRef} type="button" className="cm-go cm-in" style={i(1)} onClick={() => m.go(m.primary)} data-mm-item={m.primary}><Gold>{GO[m.primary]}</Gold></button>
      <SmallLine m={m} at={2} />
    </>
  );
}

// ── 2: two cards ───────────────────────────────────────────────────────────

export function TwoCards(m: MenuBits) {
  const c = m.career;
  return (
    <>
      {m.notes}
      <div className="cm-cards" data-story={m.has.story ? "" : undefined}>
        <button ref={m.goRef} type="button" className="cm-card cm-card-go cm-in" style={i(0)} onClick={() => m.go(m.primary)} data-mm-item={m.primary}>
          {c ? (
            <span className="cm-card-top" data-mm-headline>
              <Crest m={m} size={36} />
              <span className="cm-card-who">
                <span className="cm-card-name"><FitName first={c.player.firstName} last={c.player.lastName} /></span>
                <small>{m.club ? menuClubName(m.club) : "On trial"} · {seasonOf(c)}</small>
                <small className="cm-card-level"><i aria-label={`Level ${m.stars}`}>★{m.stars}</i><Cups m={m} tall={24} /></small>
              </span>
            </span>
          ) : <span className="cm-card-top cm-card-first" data-mm-headline><b className="mm-display">Every legend</b><b className="mm-display">starts here</b></span>}
          <Gold>{GO[m.primary]}</Gold>
        </button>
        {m.has.story && (
          <button type="button" className="cm-card cm-card-story cm-in" style={i(1)} onClick={() => m.go("story")} data-mm-item="story">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/star/menu/place/story.webp" alt="" draggable={false} />
            <span className="cm-story-words"><small>Story mode</small><b className="mm-display"><em>Half</em> Each</b><small className="cm-story-at">{m.story === "Story mode" ? "Start" : m.story}<i aria-hidden>▶</i></small></span>
          </button>
        )}
      </div>
      <SmallLine m={m} at={2} />
    </>
  );
}

// ── 3: a title screen's words ──────────────────────────────────────────────

export function TitleWords(m: MenuBits) {
  const word = (id: MenuItem, label: string, k: number, side?: ReactNode) => (
    <button key={id} ref={id === m.primary ? m.goRef : undefined} type="button" className="cm-word cm-in" data-first={id === m.primary ? "" : undefined} style={i(k)} onClick={() => m.go(id)} data-mm-item={id}><b className="mm-display">{label}</b>{side}</button>
  );
  const rest: [MenuItem, string, ReactNode?][] = [
    ...(m.has.story ? [["story", "Story mode", m.story === "Story mode" ? null : <small key="s">{m.story}</small>] as [MenuItem, string, ReactNode]] : []),
    ["load", "Load"], ...(m.career ? [["new", "New career"] as [MenuItem, string]] : []), ...(m.has.settings ? [["settings", "Settings"] as [MenuItem, string]] : []),
  ];
  return (
    <>
      <Who m={m} />
      {m.notes}
      <div className="cm-words">
        {word(m.primary, GO[m.primary], 1)}
        {rest.map(([id, label, side], k) => word(id, label, k + 2, side))}
      </div>
      <nav className="cm-tiny cm-in" style={i(6)} data-mm-line>
        {m.line.map((id) => (id === "play"
          ? <a key={id} href="/star-play-dev" data-mm-item={id}>{LINE_LABEL[id]}</a>
          : <button key={id} type="button" onClick={() => m.small(id)} data-mm-item={id}>{LINE_LABEL[id]}</button>))}
      </nav>
    </>
  );
}

// ── the icons ──────────────────────────────────────────────────────────────

const PATHS: Record<LineItem, ReactNode> = {
  story: <path d="M12 6.2C10 4.8 7 4.6 3.6 5v13.4c3.4-.4 6.4-.2 8.4 1.2 2-1.4 5-1.6 8.4-1.2V5C17 4.6 14 4.8 12 6.2zM12 6.2v13.4" />,
  load: <path d="M3.5 7.5h6l2 2.5h9v8.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z" />,
  new: <path d="M12 5v14M5 12h14" />,
  settings: <><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" /></>,
  hall: <path d="M12 3.4l2.5 5.3 5.8.7-4.3 4 1.2 5.8L12 16.3l-5.2 2.9L8 13.4l-4.3-4 5.8-.7z" />,
  how: <><circle cx="12" cy="12" r="8.8" /><path d="M9.6 9.6a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2.9-1.2 1.8M12 16.6v.1" /></>,
  credits: <path d="M5 6h14M5 12h14M5 18h9" />,
  play: <><circle cx="12" cy="12" r="8.8" /><path d="M10 8.6l5.2 3.4-5.2 3.4z" /></>,
  more: <><circle cx="5.5" cy="12" r="1.3" /><circle cx="12" cy="12" r="1.3" /><circle cx="18.5" cy="12" r="1.3" /></>,
};
export function Icon({ id }: { id: LineItem }) {
  return <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>{PATHS[id]}</svg>;
}
