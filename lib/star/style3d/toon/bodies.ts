/**
 * STYLE A PEOPLE — which body, skin and hair each person gets, and how a club
 * kit maps onto the textured kit. Pure (no three.js): tested in
 * tests/star/toonPeople.mts.
 *
 *   Your player: the head, build, skin and hair you chose (Settings → Your look;
 *     CareerState.player.head3d, body3d, skinTone, hairColour), set by the page
 *     with setToonYou().
 *   Everyone else: a pick seeded by their id, the same every time (a team-mate
 *     always has the same head, build, skin and hair).
 */
import { setPeopleWeek } from "../../people/grooming";
import { SKIN_TONES, HAIR_COLOURS, type HairStyle } from "../../playerIdentity";
import { allowedHead, wholeLook } from "../../people/allowedLooks";
import type { BootLook } from "../../wearables";

/**
 * BUILD: Slim / Strong / Tall (Settings → Your look → Body). One build works on
 * every head: it scales the whole person a little (TOON_BUILD_SCALE), so the
 * clips, the kit and the hands are the same on all three.
 */
export type ToonBody = "c1" | "c2" | "c3";
export const TOON_BODIES: readonly ToonBody[] = ["c1", "c2", "c3"];
export const TOON_BODY_LABEL: Record<ToonBody, string> = { c1: "Slim", c2: "Strong", c3: "Tall" };
/** [across, up, front-to-back] on the person's own frame. */
export const TOON_BUILD_SCALE: Record<ToonBody, [number, number, number]> = {
  c1: [0.95, 1, 0.95],
  c2: [1.07, 1, 1.06],
  c3: [1, 1.05, 1],
};

/**
 * HEADS (Harry, 9 Oct 2026: he picked "Stylised" on the heads sheet; "several
 * face and hair variants so a squad doesn't look cloned"). Each head is its own
 * generated body (face, haircut and beard modelled in), shared skeleton and
 * clips. Skin and hair colour are recoloured on top, so a head is a face and a
 * haircut, not a skin tone. Players wear the kit; the suit heads are for
 * managers, staff and presenters.
 */
export type ToonHead = "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "m1" | "h7" | "h8" | "h9" | "h10" | "h11" | "h12" | "h13" | "h14" | "h15" | "h16" | "h17" | "h18" | "h19" | "h21" | "h22" | "h23" | "h24" | "h25";
/** The heads anyone may have (people/allowedLooks.ts, RUL-3D-026): Buzz & beard (h3) and Grey & stubble (m1) are out. */
export const TOON_PLAYER_HEADS: readonly ToonHead[] = ["h1", "h2", "h4", "h5", "h6", "h10", "h11", "h12", "h13", "h14", "h15", "h16", "h17", "h18", "h19", "h22", "h23", "h24", "h25"];
/** Only from 39: managers, staff, fans (never on your own player). */
export const TOON_OLDER_HEADS: readonly ToonHead[] = ["h21"];
/**
 * Managers, staff and hosts where a scene does not say who: ordinary heads, dressed in a painted suit (people3d.ts).
 * (The two heads modelled IN a suit are retired, 28 Dec 2026: painted in another style. Their files are in tools/heads3d/retired.)
 */
export const TOON_SUIT_HEADS: readonly ToonHead[] = ["h22", "h6", "h21", "h17"];
/** The first head files, in the order of makePerson3d's list (h3's place is also the women's: women3d.ts). */
export const TOON_HEADS: readonly ToonHead[] = ["h1", "h2", "h3", "h4", "h5", "h6", "m1"];
/**
 * NEW HEAD SHAPES (Harry, 20 Nov 2026: "try and model new head shapes and hair"): the Buzz & beard
 * head (h3) re-shaped by tools/hair3d/reshape_heads.mjs, the face,
 * its paint, the rig and the masks kept, so the eyes, brows, mouth and kit work as on any head.
 * Only the people presets (lib/star/people/presets.ts) use them: they are NOT in the seeded pools
 * above, so nobody in the game changes, and no scene loads them unless it asks for them by name.
 */
export const TOON_SHAPE_HEADS: readonly ToonHead[] = ["h7", "h8", "h9"];
/** Heads sculpted from another one's model (tools/heads3d, 28 Dec 2026): new hair, and a face of their own. */
export const TOON_NEW_HEADS: readonly ToonHead[] = ["h10", "h11", "h12", "h13", "h14", "h15", "h16", "h17", "h18", "h19", "h21", "h22", "h23", "h24", "h25"];
/** Every head file there is (the game's first ones first: makePerson3d's list of loaded heads is in this order). */
export const TOON_ALL_HEADS: readonly ToonHead[] = [...TOON_HEADS, ...TOON_SHAPE_HEADS, ...TOON_NEW_HEADS];
/** A head modelled in a suit (managers, staff, presenters). */
export const toonHeadIsSuit = (h: ToonHead) => h.startsWith("m");
export const TOON_HEAD_LABEL: Record<ToonHead, string> = {
  h1: "Curls", h2: "Quiff", h3: "Buzz & beard", h4: "Bun", h5: "Fringe", h6: "Crop & beard", m1: "Grey & stubble",
  h7: "Broad jaw", h8: "Long face", h9: "Round face",
  h10: "Short fade", h11: "Short afro", h12: "Short locs", h13: "Braids", h14: "Curly top", h15: "Swept back",
  h16: "High top", h17: "Slick back", h18: "Man bun", h19: "Locs tied up", h21: "Receding", h22: "Shaved & beard", h23: "Curls & beard", h24: "Short twists", h25: "Mullet",
};
export const TOON_FILES: Record<ToonHead, string> = {
  h1: "/star/people3d/toon-p1.glb",
  h2: "/star/people3d/toon-p2.glb",
  h3: "/star/people3d/toon-p3.glb",
  h4: "/star/people3d/toon-p4.glb",
  h5: "/star/people3d/toon-p5.glb",
  h6: "/star/people3d/toon-p6.glb",
  m1: "/star/people3d/toon-mgr.glb",
  h7: "/star/people3d/toon-p7.glb",
  h8: "/star/people3d/toon-p8.glb",
  h9: "/star/people3d/toon-p9.glb",
  h10: "/star/people3d/toon-p10.glb",
  h11: "/star/people3d/toon-p11.glb",
  h12: "/star/people3d/toon-p12.glb",
  h13: "/star/people3d/toon-p13.glb",
  h14: "/star/people3d/toon-p14.glb",
  h15: "/star/people3d/toon-p15.glb",
  h16: "/star/people3d/toon-p16.glb",
  h17: "/star/people3d/toon-p17.glb",
  h18: "/star/people3d/toon-p18.glb",
  h19: "/star/people3d/toon-p19.glb",
  h21: "/star/people3d/toon-p21.glb",
  h22: "/star/people3d/toon-p22.glb",
  h23: "/star/people3d/toon-p23.glb",
  h24: "/star/people3d/toon-p24.glb",
  h25: "/star/people3d/toon-p25.glb",
};
/**
 * BODIES BEING JUDGED (B5b, 20 Oct 2026; Harry rejected bone-scaled proportions:
 * "none of those body proportions look remotely good, you need to find a way to
 * do this better"). Each set is another WAY of making the body, put on the heads
 * it has a file for; the other heads keep today's. Only `?bodies=<id>` on a page
 * picks one (test pages; the real game never sees it). Sources: tools/bodies/.
 *   b: a new Style A body generated at real proportions (Higgsfield picture → 3D)
 *   f2, f3: B leaner (B2) / lean with a bigger head (B3), today's Curls head and face put on
 * (A, C, B1–B4 were judged and dropped; tools/bodies/README.md remakes any of them.)
 */
export const TOON_BODY_SETS: Record<string, Partial<Record<ToonHead, string>>> = {
  b: { h1: "/star/people3d/toon-q1.glb" },
  // B made leaner and upright with today's Curls face kept and a flatter chest (Harry 17:46 and 18:41:
  // "a bit like a dinosaur", "losing the face working … the chest comes out a bit much")
  f2: { h1: "/star/people3d/toon-f2.glb" }, f3: { h1: "/star/people3d/toon-f3.glb" },
  // B5d (Harry 20:15: "gotta try and keep our cartoon like faces"): today's own bodies re-shaped as a
  // stylised cartoon, the head and face today's (only scaled, as one piece). tools/bodies/README.md "B5d".
  //   d1 today's body grown up (~5.9 heads), d2 slim stylised athlete (~6.4), d3 hero V, between (~6.1)
  d1: { h1: "/star/people3d/toon-d1.glb", h3: "/star/people3d/toon-d1-h3.glb" },
  d2: { h1: "/star/people3d/toon-d2.glb", h3: "/star/people3d/toon-d2-h3.glb" },
  d3: { h1: "/star/people3d/toon-d3.glb", h3: "/star/people3d/toon-d3-h3.glb" },
};
export const TOON_BODY_SET: { id: string | null } = {
  id: (() => {
    if (typeof window === "undefined") return null;
    const q = new URLSearchParams(window.location.search).get("bodies");
    return q && TOON_BODY_SETS[q] ? q : null;
  })(),
};
/** The file this head is drawn from (today's, or the set being judged). */
export function toonFileFor(head: ToonHead): string {
  return (TOON_BODY_SET.id && TOON_BODY_SETS[TOON_BODY_SET.id][head]) || TOON_FILES[head];
}
/** True when this head is drawn from a set being judged (its own kit lines are right: no hem fix). */
export const toonFileIsJudged = (head: ToonHead) => toonFileFor(head) !== TOON_FILES[head];

/**
 * The shirt's hem (rest y, metres) where the head file's own kit line is wrong.
 * build_toon_bodies.py reads the hem off the generated texture; on the Quiff
 * and the Fringe it landed ~8 cm low, so the top of the shorts was painted in
 * shirt colour. Measured by eye on stripes of rest height (9 Oct 2026).
 */
export const TOON_HEM_FIX: Partial<Record<ToonHead, number>> = { h2: 0.925, h5: 0.915, h13: 0.925, h14: 0.925, h17: 0.925, h21: 0.925, h25: 0.925 };

/** A small face picture of each head (Settings → Your look). */
export const toonHeadPicture = (h: ToonHead) => `/star/people3d/toon-${h}.webp`;

/** Every person is scaled to this (metres) before his build. */
export const TOON_HEIGHT = 1.83;

/** A stable 32-bit hash of an id (FNV-1a). */
export function hashId(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

export function resolveToonBody(v: unknown): ToonBody {
  return (TOON_BODIES as readonly unknown[]).includes(v) ? (v as ToonBody) : "c1";
}
/** A saved head as it is worn now: one that is off the list is the nearest one on it, always the same one. */
export function resolveToonHead(v: unknown, skin?: string): ToonHead {
  if (!(TOON_ALL_HEADS as readonly unknown[]).includes(v) || toonHeadIsSuit(v as ToonHead)) return "h1";
  return allowedHead(v as ToonHead, "you", toneOf(skin));
}
/** Which of the eight tones a skin id or colour is (unknown: 3, the middle). */
const toneOf = (skin?: string): number => { const i = SKIN_TONES.findIndex((t) => t.id === skin || t.hex === skin); return i < 0 ? 3 : i; };

/** The head the player maker starts on (a new player always picks one: card F2). */
export const DEFAULT_TOON_HEAD: ToonHead = "h1";
/** The old hair word nearest a head: only the old drawn figures and the old 3D look still read one. */
export function hairStyleOfHead(h: ToonHead): HairStyle {
  return h === "h3" || h === "h6" ? "buzz" : h === "h4" ? "long" : "short";
}

/** His head (people/allowedLooks.ts wholeLook: the same man in every picker). `suit`: he is not a player; a kit head in smart clothes gets a suit (people3d.ts). */
export function toonHeadFor(id: string, suit = false): ToonHead {
  return wholeLook({ id, staff: suit }).head;
}
/** YOUR head when an old save has none: as it was picked before `wholeLook`, so nobody's own face changes. */
function yourSeededHead(id: string): ToonHead {
  const tone = hashId(`${id}#skin`) % SKIN_TONES.length;
  // (deep skin: the coily head. The others are straight hair: RUL-3D-010)
  if (tone >= 6) return "h1";
  return allowedHead((["h1", "h2", "h3", "h4", "h5", "h6"] as const)[hashId(`${id}#head`) % 6], id, tone);
}

/** Seeded body for anyone who isn't you. */
export function toonBodyFor(id: string): ToonBody {
  return wholeLook({ id }).body;
}

/** Seeded skin (one of the game's own eight tones, as painted). */
export function toonSkinFor(id: string): string {
  return wholeLook({ id }).skin;
}

/** Seeded hair: mostly dark, sometimes brown, fair or blond (as a squad is). */
export function toonHairFor(id: string): string {
  return wholeLook({ id }).hair;
}

/**
 * YOUR HAIR from the barber (lib/star/barber.ts hairLook3d): the close-cut head a modelled style is worn on, the
 * modelled hairstyle, and the haircut painted on the scalp and the beard (people3d.ts hairCut). Absent: your head
 * exactly as you chose it, as before.
 */
export interface YourHairLook {
  head: ToonHead;
  mesh?: import("./hairStyles").ToonHair;
  cut: { scalp: number; beard: number; stubble: number; pattern: number };
  /** Weeks since the cut and since a clean shave, how coily (hairGrow.ts, people/grooming.ts); the career's week (everybody else's hair). */
  hairWeeks?: number; beardWeeks?: number; coily?: number; week?: number;
  /** Your age this season (people/age.ts). */
  age?: number;
}
export interface ToonPick { body: ToonBody; head: ToonHead; skin: string; hair: string; /** your surname, on the back of your Style A shirt */ name?: string; /** your squad number: the match wears the one your club gave you */ number?: number; /** your shop boots (wearables.ts bootLookOf(career.currentBoot)); absent = the plain pair */ boots?: BootLook; /** your barber's cut (the head above is then the one it is worn on) */ hairLook?: YourHairLook }
export function toonPickFor(id: string, suit = false): ToonPick {
  return { body: toonBodyFor(id), head: toonHeadFor(id, suit), skin: toonSkinFor(id), hair: suit ? toonGreyHairFor(id) : toonHairFor(id) };
}

/** Managers and staff: his own hair, grey when he is old enough. */
export function toonGreyHairFor(id: string): string {
  return wholeLook({ id, staff: true }).hair;
}

/** The spare-body bin a person belongs in (scenes that reuse bodies, engineView). */
export function toonKey(head: ToonHead, body: ToonBody): string { return `${head}|${body}`; }

/**
 * YOUR head and build when the save has none (every career from before Style A):
 * seeded from who you are, so it is the same on every device and every load,
 * and nudged by the old 3D hair style you picked (buzz → the buzz head, long →
 * the bun). Your skin tone and hair colour carry over as they are.
 */
export function yourToonHead(p: { head3d?: unknown; firstName?: string; lastName?: string; startYear?: number; hairStyle?: string; skinTone?: string }): ToonHead {
  if ((TOON_ALL_HEADS as readonly unknown[]).includes(p.head3d) && !toonHeadIsSuit(p.head3d as ToonHead)) return resolveToonHead(p.head3d, p.skinTone);
  if (p.hairStyle === "buzz") return resolveToonHead("h3", p.skinTone);
  if (p.hairStyle === "long") return "h4";
  return yourSeededHead(`you:${p.firstName ?? ""} ${p.lastName ?? ""}#${p.startYear ?? 0}`);
}
export function yourToonBody(p: { body3d?: unknown; firstName?: string; lastName?: string; startYear?: number }): ToonBody {
  if ((TOON_BODIES as readonly unknown[]).includes(p.body3d)) return p.body3d as ToonBody;
  return TOON_BODIES[hashId(`you:${p.firstName ?? ""} ${p.lastName ?? ""}#${p.startYear ?? 0}#body`) % TOON_BODIES.length];
}

// ── You ─────────────────────────────────────────────────────────────────

let you: ToonPick = { body: "c1", head: "h1", skin: SKIN_TONES[3].hex, hair: HAIR_COLOURS[1].hex };
/** The page sets this from the career (and Settings → Your look on a change). */
const youListeners = new Set<() => void>();
/** The head you chose (Settings → Your look), under any barber's cut. */
let yourOwnHead: ToonHead = you.head;
/** The kit heads a barber's cut may be worn on (your own, or a close-cut one: barber.ts closeCutHeadFor). */
const HAIR_LOOK_HEADS: readonly ToonHead[] = TOON_PLAYER_HEADS;
export function setToonYou(p: Partial<ToonPick>) {
  const own = resolveToonHead(p.head ?? yourOwnHead, p.skin ?? you.skin);
  const hl = "hairLook" in p ? p.hairLook : you.hairLook;
  const hairLook = hl && HAIR_LOOK_HEADS.includes(hl.head) ? hl : undefined;
  if (hl?.week !== undefined) setPeopleWeek(hl.week);
  const next = { ...you, ...p, body: resolveToonBody(p.body ?? you.body), head: hairLook?.head ?? own, hairLook };
  const same = (a?: YourHairLook, b?: YourHairLook) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  yourOwnHead = own;
  if (next.body === you.body && next.head === you.head && next.skin === you.skin && next.hair === you.hair && next.name === you.name && next.number === you.number && JSON.stringify(next.boots ?? null) === JSON.stringify(you.boots ?? null) && same(next.hairLook, you.hairLook)) return;
  you = next;
  youListeners.forEach((f) => f());
}
/** For a React screen that draws you (useSyncExternalStore(subscribeToonYou, toonYou)). */
export function subscribeToonYou(f: () => void) { youListeners.add(f); return () => { youListeners.delete(f); }; }
export function toonYou(): ToonPick { return you; }
/** The head you chose, whatever head file the barber's cut is worn on: your features come from it (yourFace.ts). */
export const yourOwnToonHead = (): ToonHead => yourOwnHead;

// ── Kits ────────────────────────────────────────────────────────────────

export interface ToonKitColours { shirt: string; shorts: string; socks: string; trim: string }

/**
 * A club kit (shirt + trim, optional shorts/socks) → the textured kit's parts.
 * Shorts take their own colour, else the trim (the game's convention); socks
 * take the shirt; the trim is the collar, cuffs, shorts hem, sock tops and the
 * shirt number. Kit clashes are settled before this (kits.ts kitsFor), so the
 * colours given are already the ones that don't clash.
 */
export function toonKitColours(kit: { shirt: string; trim: string; shorts?: string; socks?: string }): ToonKitColours {
  return { shirt: kit.shirt, shorts: kit.shorts ?? kit.trim, socks: kit.socks ?? kit.shirt, trim: kit.trim };
}

/** Managers, staff and presenters: smart clothes, never a kit. */
export const TOON_SUIT = { coat: "#1f2533", trousers: "#232733", shirt: "#eef0f2", tie: "#7a1d2b", shoes: "#141416" } as const;

/** Does this person wear the suit? (a manager; a cut-scene person whose outfit is not a kit). */
export function toonWearsSuit(role: string, outfit?: string): boolean {
  if (role === "manager") return true;
  if (outfit && !/^(kit|keeper)/.test(outfit)) return true;
  return false;
}
