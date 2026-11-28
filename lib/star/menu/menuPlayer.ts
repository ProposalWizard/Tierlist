/**
 * YOUR PLAYER ON THE MAIN MENU (Harry, 28 Nov 2026: "I meant still keep your player next to whatever the start
 * screen has changed too … I think a mix of the two").
 *
 * Pure: what he holds, how he stands, the light he stands in, and the key his picture is kept under. The
 * picture itself is made once by lib/star/menu/menuPlayerRender.ts (the cut-scene director, cut out) and
 * drawn by components/star/menu/MenuPlayer.tsx; tests/star/mainMenu.mts checks this file.
 *
 *   legend      the Golden Ball held up over his head ("lift")
 *   a trophy    his best team trophy (HONOUR_ORDER, the honours screens' order) held by its handles at his chest
 *               ("hold": lifted over his head, a cup covered his face from the menu's camera)
 *   nothing yet standing proud (the hands-on-hips hold)
 *   no save     no player: the app icon's cup (or, as a test, a gold silhouette: MENU_NO_SAVE)
 */
import type { CareerState } from "../types";
import { hasClub } from "../calendar";
import { HONOUR_ORDER } from "../careerOverview";
import { goldenBalls, type MenuTier } from "./mainMenu";

export type MenuPose = "lift" | "hold" | "proud";

/** What he holds: the cut-scene prop it is drawn as (lib/star/cutscene/props3d.ts). */
export interface MenuHeld {
  /** The game's own name ("FA Cup", "Golden Ball"). */
  name: string;
  prop: "trophy-cup" | "trophy-league" | "award-statue";
  /** The cup's metal (the league trophy keeps its own). */
  color?: "gold";
}

/** League titles are the league trophy (a crown on top); every other team trophy is the two-handled cup. */
const LEAGUE_TITLES = new Set(["Premier League", "Championship", "League One", "League Two", "National League", "National League North", "National League South"]);
/** The gold ones (the app icon's cup is gold too). */
const GOLD = new Set(["World Cup", "European Championship"]);

type Holder = Pick<CareerState, "trophies" | "ballonDorWins"> & Partial<Pick<CareerState, "awards">>;

/** What he holds up: the Golden Ball first, else his best team trophy, else nothing. */
export function menuHeld(c: Holder | null | undefined): MenuHeld | null {
  if (!c) return null;
  if (goldenBalls(c as never) > 0) return { name: "Golden Ball", prop: "award-statue" };
  const rank = (n: string) => { const i = HONOUR_ORDER.indexOf(n); return i < 0 ? HONOUR_ORDER.length : i; };
  const best = [...(c.trophies ?? [])].map((t) => t.competition).sort((a, b) => rank(a) - rank(b))[0];
  if (!best) return null;
  return { name: best, prop: LEAGUE_TITLES.has(best) ? "trophy-league" : "trophy-cup", ...(GOLD.has(best) ? { color: "gold" as const } : {}) };
}

export function menuPose(c: Holder | null | undefined): MenuPose | null {
  if (!c) return null;
  const h = menuHeld(c);
  return !h ? "proud" : h.prop === "award-statue" ? "lift" : "hold";
}

/**
 * The light he stands in, per tier, to sit in that tier's picture: the cut-scene mood (presets/moods.ts) and a
 * few CSS touches on the finished picture (a warm or gold rim, the stadium's flashes on him).
 *   grassroots  dusk under floodlights: a cool night sky, warm low key
 *   league      golden hour
 *   top         golden hour, the camera flashes from the stands catch him
 *   legend      night, gold light
 */
export interface MenuLight {
  mood: "golden-hour" | "floodlit-night" | "dawn";
  /** The key light's colour (DirectorEdit.keyColor). */
  key: string;
  /** Multiplies the key (DirectorEdit.keyLight) and the exposure. */
  keyLight: number;
  exposure: number;
  /** CSS: the rim glow round him (drop-shadow colour), and a filter on the picture. */
  rim: string;
  filter: string;
  /** The stands' flashes light him now and then. */
  flashes: boolean;
}
export const MENU_LIGHT: Record<Exclude<MenuTier, "first">, MenuLight> = {
  grassroots: { mood: "floodlit-night", key: "#ffc58a", keyLight: 1, exposure: 0.9, rim: "rgba(255,150,90,.4)", filter: "saturate(.95) brightness(.96)", flashes: false },
  league: { mood: "golden-hour", key: "#ffd9a0", keyLight: 1, exposure: 1, rim: "rgba(255,190,110,.4)", filter: "saturate(1.04)", flashes: false },
  top: { mood: "golden-hour", key: "#ffe2b0", keyLight: 1.05, exposure: 1.02, rim: "rgba(255,205,130,.45)", filter: "saturate(1.06) contrast(1.03)", flashes: true },
  legend: { mood: "floodlit-night", key: "#ffd27a", keyLight: 1.2, exposure: 1.08, rim: "rgba(255,200,90,.6)", filter: "saturate(1.05) contrast(1.04)", flashes: true },
};

/**
 * Everything his picture depends on, in one string: a new key = a new picture (made once, then kept on the
 * phone). His look (head, build, skin, hair, the barber's cut), his kit (club, number, name), his boots and
 * what he wears on the body, what he holds and how, and the light.
 */
/** Bumped whenever the picture is made differently (camera, pose, light): every kept picture is made again. */
export const MENU_PLAYER_VERSION = "mp6";

export function menuPlayerKey(parts: {
  tier: MenuTier; club: string; number: number; name: string;
  head: string; body: string; skin: string; hair: string; hairLook: string;
  boots: string; extras: string; held: MenuHeld | null; pose: MenuPose | null;
}): string {
  const p = parts;
  return [MENU_PLAYER_VERSION, p.tier, p.club, p.number, p.name, p.head, p.body, p.skin, p.hair, p.hairLook, p.boots, p.extras, p.held ? `${p.held.prop}:${p.held.color ?? ""}` : "-", p.pose ?? "-"].join("|");
}

/** Does this career get a player on the menu? (a save with a club, or on trial: yes; no save: no). */
export function menuHasPlayer(c: Pick<CareerState, "player"> | null | undefined, tier: MenuTier): boolean {
  return !!c && tier !== "first";
}

/** What the menu shows with no save (Harry chose between them; the cup is the default, the opening's last frame). */
export type MenuNoSave = "cup" | "silhouette";
export const MENU_NO_SAVE: MenuNoSave = "cup";

/** On trial (no club yet): the plain kit the trial wears (so a trialist is never in a club's colours). */
export const TRIAL_KIT = { shirt: "#e9e9e6", trim: "#1d2433" } as const;
export const kitClub = (c: Pick<CareerState, "player" | "division"> & Partial<CareerState>): string | null => (hasClub(c as CareerState) ? c.player.club : null);
