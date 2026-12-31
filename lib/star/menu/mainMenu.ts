/**
 * THE MAIN MENU: what it shows, read from the career (Harry, 28 Nov 2026, 14:05).
 *
 * "Yes that intro is great, then click to get into the main menu with load/play etc. Maybe we need
 * to make a new one that matches. I'd love a dynamic start screen that matches where your career is.
 * Based on club/achievements."
 *
 * Pure: components/star/menu/career/CareerMenu.tsx draws what this returns; tests/star/mainMenu.mts checks it.
 * Nothing here is hand-made per club: the tier comes from the division and what you have won, the
 * colours from your club's kit, the trophies from career.trophies and career.awards.
 *
 *   first       no save yet: the app icon's trophy scene (the same picture the intro ends on)
 *   grassroots  no club yet (the trial) or non-league: a small floodlit ground at dusk
 *   league      the Football League (Championship, League One, League Two): a stadium at golden hour
 *   top         the Premier League: the packed stadium, golden hour, glints
 *   legend      a Golden Ball won, or a retired great: the stadium at night, the Golden Ball lit
 *
 * Every trophy on the menu is one of Knowitball's own designs (the trophy cabinet's shapes), never a real one's.
 */
import type { CareerState } from "../types";
import { divisionOf, hasClub, type CareerDivision } from "../calendar";
import { HONOUR_ORDER } from "../careerOverview";
import { trophyShape, trophyMetal, type TrophyShape } from "../home3d/trophies";
import { CLUB_SHORT_NAMES } from "../clubs";

export type MenuTier = "first" | "grassroots" | "league" | "top" | "legend";

/** The tiers, smallest first (a test walks them). */
export const MENU_TIERS: MenuTier[] = ["first", "grassroots", "league", "top", "legend"];

/** The picture each tier is built on: pictures already in public/, none new, none paid. */
export const TIER_PICTURE: Record<MenuTier, string | null> = {
  first: "/star/loading/intro-icon.webp",
  // the floodlit ground (four pylons, one covered stand), with a dusk sky laid in by CSS
  grassroots: "/home/tall-night.webp",
  league: "/home/scene-sunset.webp",
  top: "/home/title-stadium-sunset.webp",
  legend: "/home/title-stadium-night.webp",
};

const NON_LEAGUE: CareerDivision[] = ["national_league", "national_league_north", "national_league_south"];
const FOOTBALL_LEAGUE: CareerDivision[] = ["championship", "league_one", "league_two"];

export type MenuCareer = Pick<CareerState, "player" | "season" | "trophies" | "ballonDorWins"> &
  Partial<Pick<CareerState, "division" | "awards" | "retired" | "stars" | "starBest" | "league">>;

/** How many Golden Balls (the award once called the Ballon d'Or): the counter, or the awards list on older saves. */
export function goldenBalls(c: MenuCareer): number {
  const listed = (c.awards ?? []).filter((a) => a.kind === "Golden Ball" || a.kind === "Ballon d'Or").length;
  return Math.max(c.ballonDorWins ?? 0, listed);
}

/** Which look: by the division you play in and what you have won. */
export function menuTier(c: MenuCareer | null | undefined): MenuTier {
  if (!c) return "first";
  if (goldenBalls(c) > 0) return "legend";
  const majors = (c.trophies ?? []).filter((t) => ["Champions League", "Premier League", "World Cup", "European Championship"].includes(t.competition)).length;
  if (c.retired && majors >= 3) return "legend";
  if (!hasClub(c)) return "grassroots";
  const d = divisionOf(c);
  if (d === "premier") return "top";
  if (FOOTBALL_LEAGUE.includes(d)) return "league";
  if (NON_LEAGUE.includes(d)) return "grassroots";
  return "league";
}

export interface MenuTrophy {
  /** The game's own name for it ("FA Cup", "Golden Boot"). */
  name: string;
  /** Knowitball's own design for it (home3d/trophies.ts trophyShape: the trophy cabinet's shapes), drawn by
   *  components/star/menu/OurTrophy.tsx. Never a real trophy's picture (Harry, 28 Nov 2026). */
  shape: TrophyShape;
  metal: "gold" | "silver";
  count: number;
  /** An award (Golden Ball, Golden Boot, Player of the Season) rather than a team trophy. */
  award: boolean;
}

/** The awards that earn a place on the plinths (Player of the Month is too many to show). */
const SHELF_AWARDS = ["Golden Ball", "Golden Boot", "Player of the Season"];

/**
 * Everything you have won, one entry per kind, biggest first: team trophies by HONOUR_ORDER
 * (careerOverview.ts, the order every honours screen uses), the Golden Ball first of all.
 */
export function menuTrophies(c: MenuCareer | null | undefined): MenuTrophy[] {
  if (!c) return [];
  const counts = new Map<string, { n: number; award: boolean }>();
  const add = (name: string, award: boolean, n = 1) => {
    const e = counts.get(name) ?? { n: 0, award };
    e.n += n;
    counts.set(name, e);
  };
  for (const t of c.trophies ?? []) add(t.competition, false);
  const balls = goldenBalls(c);
  if (balls) add("Golden Ball", true, balls);
  for (const a of c.awards ?? []) if (SHELF_AWARDS.includes(a.kind) && a.kind !== "Golden Ball") add(a.kind, true);
  const rank = (n: string) => {
    if (n === "Golden Ball") return -1;
    const i = HONOUR_ORDER.indexOf(n);
    return i < 0 ? HONOUR_ORDER.length + (SHELF_AWARDS.indexOf(n) + 1) : i;
  };
  return Array.from(counts.entries())
    .sort((a, b) => rank(a[0]) - rank(b[0]) || b[1].n - a[1].n)
    .map(([name, e]) => ({ name, shape: trophyShape(name), metal: trophyMetal(name), count: e.n, award: e.award }));
}

/** At most this many plinths on the phone; the rest are counted in the headline. */
export const MAX_PLINTHS = 5;

/** The club as fans say it ("Man United", "Spurs"): CLUB_SHORT_NAMES, the one table. */
export const menuClubName = (club: string) => CLUB_SHORT_NAMES[club] ?? club.replace(/\s+(FC|AFC)$/i, "");
const short = menuClubName;

/** Team trophies won (awards are not trophies). */
export function trophyCount(c: MenuCareer | null | undefined): number {
  return c?.trophies?.length ?? 0;
}

/**
 * The one line from the career, e.g. "Season 4 · Arsenal · 2 trophies · ★ 63".
 * No save: the game's own line. Nothing invented: only what the save holds.
 */
export function menuHeadline(c: MenuCareer | null | undefined, stars?: number): string {
  if (!c) return "Every legend starts here";
  const parts: string[] = [];
  parts.push(c.retired ? "Retired" : `Season ${c.season}`);
  parts.push(hasClub(c) ? short(c.player.club) : "On trial");
  const n = trophyCount(c);
  if (n) parts.push(`${n} ${n === 1 ? "trophy" : "trophies"}`);
  const balls = goldenBalls(c);
  if (balls) parts.push(balls === 1 ? "Golden Ball" : `${balls}× Golden Ball`);
  if (typeof stars === "number") parts.push(`★ ${stars}`);
  return parts.join(" · ");
}

/** What the background shows, in one object. */
export interface MenuScene {
  tier: MenuTier;
  picture: string | null;
  /** The club whose colours and crest are woven in, or null (no save, or no club yet). */
  club: string | null;
  headline: string;
  /** The plinths (at most MAX_PLINTHS), biggest first. */
  shelf: MenuTrophy[];
  /** Kinds won but not on a plinth. */
  moreKinds: number;
  /** Lit stands, scarves and a banner: never for a trial (no club to sing for). */
  scarves: boolean;
  /** Confetti: only once something has been won. */
  confetti: boolean;
}

export function menuScene(c: MenuCareer | null | undefined, stars?: number): MenuScene {
  const tier = menuTier(c);
  const all = menuTrophies(c);
  const club = c && hasClub(c) ? c.player.club : null;
  return {
    tier,
    picture: TIER_PICTURE[tier],
    club,
    headline: menuHeadline(c, stars),
    shelf: all.slice(0, MAX_PLINTHS),
    moreKinds: Math.max(0, all.length - MAX_PLINTHS),
    scarves: !!club && tier !== "first",
    confetti: all.length > 0 || tier === "first",
  };
}

// ── The choices ────────────────────────────────────────────────────────────

export type MenuItem = "continue" | "story" | "load" | "new" | "settings";

/** What each choice does in app/star-dev/page.tsx: one existing handler each. */
export const MENU_ROUTE: Record<MenuItem, "close-title" | "story-mode" | "load-sheet" | "new-career" | "settings"> = {
  continue: "close-title",
  story: "story-mode",
  load: "load-sheet",
  new: "new-career",
  settings: "settings",
};

/**
 * The big choices, top to bottom, and which one is the gold one. With a save: Continue (one tap into
 * the game), then Load, New career, Settings. No save (or signed out): no Continue, New career gold.
 * Story ("Half Each", its own mode: Harry, 25 Dec 2026) is a line of its own right under the gold one.
 */
export function menuItems(hasSave: boolean): { id: MenuItem; primary: boolean }[] {
  if (hasSave) return [
    { id: "continue", primary: true },
    { id: "story", primary: false },
    { id: "load", primary: false },
    { id: "new", primary: false },
    { id: "settings", primary: false },
  ];
  return [
    { id: "new", primary: true },
    { id: "story", primary: false },
    { id: "load", primary: false },
    { id: "settings", primary: false },
  ];
}

/** Which slot a New career goes in: the open one if there is no career on it, else the first empty, else null (all full).
 *  An open slot whose save will not open is not free (card D7). */
export function newCareerSlot(saves: { slot: number; empty: boolean; wontOpen?: boolean }[], activeSlot: number, hasCareer: boolean): number | null {
  if (!hasCareer && !saves.find((s) => s.slot === activeSlot)?.wontOpen) return activeSlot;
  return saves.find((s) => s.empty)?.slot ?? null;
}
