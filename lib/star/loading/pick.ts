/**
 * THE LOADING SCREENS: which one shows (Harry, 27 Nov 2026).
 *
 * "Loading screens must MATCH THE SECTION YOU'RE GOING INTO, with several
 * options per section so it doesn't get old." Each section has its own list;
 * the one shown is picked at random from the list, never the same one twice
 * in a row (remembered per device, per section). Pure: the screen reads and
 * writes the memory (components/star/loading/LoadingCurtain.tsx).
 *
 *   match       the matchday programme (three covers), or the walk-out
 *               cut scene's look (no input)
 *   garden / house / shop / casino
 *               a real still of the place and its name (several lights). It was
 *               keepie-uppies until Harry, 30 Dec 2026: "this loading screen with
 *               the kick ups has to go aswell"
 *   street      a still of the shopping street (28 Nov 2026)
 *   gym         a still of the 3D gym (opened from the
 *               Training page while it is tested, 28 Nov 2026)
 *   compound    a still of the training compound (the
 *               car park, the gate, the crest board, the building; day,
 *               sunset, night): lib/star/world3d/compoundPlace.ts, 28 Nov
 *   training    the coach's drill board (three boards)
 *   ballon-dor / awards
 *               the gala: the golden ball, the invitation
 *   first-load  the whole game's opening (built on the server, no JS needed:
 *               components/star/loading/BootScreen.tsx)
 *
 * Random quiz questions were dropped ("not sure that's gonna work").
 */

export type LoadSection =
  | "first-load" | "match"
  | "garden" | "house" | "shop" | "casino" | "gym" | "street"
  | "training" | "ballon-dor" | "awards"
  // the drive to training (driving phase 1, 28 Nov 2026: /star-drive3d-dev)
  | "drive"
  | "compound";

/** What a variant is drawn as. */
export type LoadKind = "place" | "programme" | "tunnel" | "board" | "gala" | "boot";

export interface LoadVariant {
  id: string;
  kind: LoadKind;
  /** place: the backdrop still (public/star/loading/<still>.webp) and its weather. */
  still?: string;
  weather?: "clear" | "rain" | "night" | "lamp" | "neon";
  /** programme: the cover. board: the board. gala: the set. boot: the opening. */
  look?: string;
}

const P = (id: string, still: string, weather: LoadVariant["weather"] = "clear"): LoadVariant => ({ id, kind: "place", still, weather });

export const LOAD_VARIANTS: Record<LoadSection, LoadVariant[]> = {
  // the two you win (28 Dec 2026, card B2): painted like the icon's, each its own moment
  // + the app icon as a motion graphic (28 Nov 2026, 13:25, Harry: "another option that's like a motion graphic of
  // the app logo, rather than a whole 3D rebuild"). Only FIRST_LOAD_LOOK's ones are ever played in the game.
  "first-load": [
    { id: "boot-trophy-lift", kind: "boot", look: "trophy", still: "intro-lift-card" },
    { id: "boot-trophy-roar", kind: "boot", look: "trophy", still: "intro-roar-card" },
    { id: "boot-icon-motion", kind: "boot", look: "icon" },
  ],
  match: [
    { id: "programme-classic", kind: "programme", look: "classic" },
    { id: "programme-photo", kind: "programme", look: "photo" },
    { id: "programme-retro", kind: "programme", look: "retro" },
    { id: "tunnel", kind: "tunnel" },
  ],
  garden: [
    P("place-garden-day", "garden-day"),
    P("place-garden-sunset", "garden-sunset"),
    P("place-garden-night", "garden-night", "night"),
    P("place-garden-rain", "garden-day", "rain"),
  ],
  house: [
    P("place-house", "house"),
    P("place-house-lamp", "house", "lamp"),
  ],
  shop: [
    P("place-shop", "shop"),
    P("place-shop-neon", "shop", "neon"),
  ],
  casino: [
    P("place-casino", "casino"),
    P("place-casino-neon", "casino", "neon"),
  ],
  gym: [
    P("place-gym", "gym"),
    P("place-gym-lamp", "gym", "lamp"),
  ],
  // the shopping street (phase 1, 28 Nov 2026): a still of the high street at golden hour
  street: [
    P("place-street", "street"),
    P("place-street-lamp", "street", "lamp"),
  ],
  compound: [
    P("place-compound-day", "compound-day"),
    P("place-compound-sunset", "compound-sunset"),
    P("place-compound-night", "compound-night", "night"),
    P("place-compound-rain", "compound-day", "rain"),
  ],
  training: [
    { id: "board-white", kind: "board", look: "white" },
    { id: "board-chalk", kind: "board", look: "chalk" },
    { id: "board-pitch", kind: "board", look: "pitch" },
  ],
  "ballon-dor": [
    { id: "gala-ball", kind: "gala", look: "ball" },
    { id: "gala-invite", kind: "gala", look: "invite" },
  ],
  // the drive starts at your garden gate: the garden's stills, until the drive has its own
  drive: [
    P("place-drive-day", "garden-day"),
    P("place-drive-sunset", "garden-sunset"),
  ],
  // the red carpet (Gala.tsx look "carpet") is out of the rotation: too flat next to the others (27 Nov stills)
  awards: [
    { id: "gala-invite", kind: "gala", look: "invite" },
    { id: "gala-ball", kind: "gala", look: "ball" },
  ],
};

/**
 * WHICH OPENING THE GAME PLAYS on the first load (Harry picks; the one line to change):
 *   "trophy"  the two you win: the lift and the roar (components/star/loading/TrophyMotion.tsx)
 *   "icon"    the app icon as a 2D motion graphic (boot-icon-motion)
 * This is the one everyone starts with. The trophy lifts are rewards a player unlocks and picks in Settings (card
 * B2, 28 Dec 2026: ./openings.ts).
 * Both can be seen on /star-loading-dev → First load. Harry picked the icon (28 Nov 2026, 14:05: "Yes that
 * intro is great"): it is the default opening, and the main menu follows it (components/star/menu/career/CareerMenu.tsx).
 */
export const FIRST_LOAD_LOOK: "trophy" | "icon" = "icon";

/** The openings the game picks from (FIRST_LOAD_LOOK's), never empty. */
export function firstLoadPool(look: string = FIRST_LOAD_LOOK): LoadVariant[] {
  const all = LOAD_VARIANTS["first-load"];
  const pool = all.filter((v) => v.look === look);
  return pool.length ? pool : all.slice(0, 1);
}

/** The pictures an opening draws (public/star/loading/<file>.webp). */
export function firstLoadImages(v: LoadVariant): string[] {
  if (v.look === "icon") return ["/star/loading/intro-icon.webp", "/star/loading/intro-icon-cup.webp"];
  if (v.look === "trophy") {
    const n = v.id.replace("boot-trophy-", "");
    return (n === "lift" ? ["lift", "lift-cup", "lift-man", "lift-kit", "fans"] : [n, `${n}-arm`, `${n}-man`, `${n}-kit`, "fans"]).map((f) => `/star/loading/intro-${f}.webp`);
  }
  return [];
}

/**
 * One of the section's screens: random (`rnd` in 0..1), never `last` when
 * there is another to show. `only` narrows the list (a reduced choice, e.g.
 * no tunnel stills on a device that can't show them); an empty result falls
 * back to the whole list.
 */
export function pickVariant(section: LoadSection, last: string | null | undefined, rnd: number, only?: (v: LoadVariant) => boolean): LoadVariant {
  const all = LOAD_VARIANTS[section];
  const allowed = only ? all.filter(only) : all;
  const pool0 = allowed.length ? allowed : all;
  const pool = pool0.length > 1 ? pool0.filter((v) => v.id !== last) : pool0;
  const r = Math.min(0.999999, Math.max(0, Number.isFinite(rnd) ? rnd : 0));
  return pool[Math.floor(r * pool.length)];
}

/** The per-device memory of the last screen per section (localStorage, JSON). */
export const LOAD_MEMORY_KEY = "kib-loading-last";

export function readLast(raw: string | null, section: LoadSection): string | null {
  try {
    const m = raw ? JSON.parse(raw) : null;
    const v = m && typeof m === "object" ? (m as Record<string, unknown>)[section] : null;
    return typeof v === "string" ? v : null;
  } catch { return null; }
}

export function writeLast(raw: string | null, section: LoadSection, id: string): string {
  let m: Record<string, string> = {};
  try { const p = raw ? JSON.parse(raw) : null; if (p && typeof p === "object" && !Array.isArray(p)) m = p as Record<string, string>; } catch { /* start again */ }
  m[section] = id;
  return JSON.stringify(m);
}

/**
 * Real progress, shown quietly (a small ring), from the files three.js was
 * asked for since the screen opened: `done` of `asked`, against what this
 * place asked for last time (`expected`, remembered per device) so the ring
 * does not jump back as new files are found. Never 1 until the place says it
 * is ready; never goes backwards (`prev`). null = nothing to show yet.
 */
export function progressOf(done: number, asked: number, expected: number, prev: number | null): number | null {
  const total = Math.max(asked, expected);
  if (total <= 0) return prev;
  const p = Math.min(0.95, done / total);
  return Math.max(prev ?? 0, p);
}
