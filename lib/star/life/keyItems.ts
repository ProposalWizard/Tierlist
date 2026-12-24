/**
 * KEY ITEMS (job S, 28 Nov 2026).
 *
 * Harry, 28 Nov: "A previous story item unlocking a new area would be cool: the club legend gives you a key to
 * the club room that unlocks a year later, and you still had it as a 'key item', a bit like Ocarina of Time."
 *
 * A key item is an unlock of kind "key" (./unlocks.ts). A story gives it with `"give"`, it goes in your POCKET
 * for good (never trimmed), and later it OPENS something (a place, a drill, a story) — but only once its
 * condition is met (time passed, the club it belongs to, the person who gave it still in your life). Until then
 * it sits in your pocket with a one-line hint that never gives the answer away.
 *
 * Three ways a key opens its thing (`by`):
 *  - "story": a story waits on `keyReady(<key>)` and uses it in a reply ("Show him the key"); the outcome says
 *    `"useKey": "<key>"` (the brass key → the old club room).
 *  - "place": a thing in a 3D place takes it (Den's ball bag in his garden corner → his hundred as a drill).
 *  - "pocket": open the pocket and use it when it is ready; a small story moment plays in 3D (the stopped
 *    watch → the legends' lounge).
 *
 * In the save: the key's code in `life.ul` (as every unlock), and its stamp in `life.ki`:
 * "code~week~club~giver~u|-" (when it came, the club it came at, who gave it, used yet). An old save holding a
 * key with no stamp reads as given at week 0, at any club, by nobody (so it is ready at once). Pure: no React,
 * no three.js. The checker (validateArcs.ts keyItemProblems) fails a key nothing uses, a key no story gives,
 * and a story opener that never reads has(<key>) / keyReady(<key>) or never uses it.
 */
import type { LifeState } from "./types";
import { UNLOCKS, UNLOCK_BY_ID, grantUnlocks, unlocksOf, type Unlock } from "./unlocks";

/** The 3D look a key item has in the pocket (lib/star/world3d/keyItems3d.ts builds it). */
export type KeyLook = "brass-key" | "ball-bag" | "pocket-watch";

export type KeyOpener =
  | { kind: "story"; arc: string }
  | { kind: "place"; place: string; object: string }
  | { kind: "pocket"; place: string; moment: string };

export interface KeyItem {
  /** Its unlock id (./unlocks.ts, kind "key"). */
  id: string;
  look: KeyLook;
  /** "What it might be for": one line, never the answer. */
  hint: string;
  /** What it opens: an unlock id (a place, a skill …). */
  opens: string;
  by: KeyOpener;
  needs: {
    /** Whole seasons since it came. */
    seasons?: number;
    /** Only at the club it came at. */
    atClub?: boolean;
    /** Only while the one who gave it is still in your life (not forgotten by the people cap). */
    giver?: boolean;
    /** Only once you have this unlock too (the garden corner for the ball bag). */
    unlock?: string;
  };
  /** While it waits: a line about the key, never about what it opens. */
  waiting: string;
  /** When it is ready: a nudge, still no spoiler. */
  ready: string;
  /** Once it has opened its thing. */
  used: string;
}

export const KEY_ITEMS: KeyItem[] = [
  {
    id: "item-brass-key", look: "brass-key", opens: "old-club-room", by: { kind: "story", arc: "arc-the-old-club-room" },
    hint: "Old, heavy, a cardboard tag in his capitals. A door somewhere at the club, one day.",
    needs: { seasons: 1, atClub: true, giver: true },
    waiting: "\"When they let you,\" the tag says. Not yet.",
    ready: "He's been asking after you at the club.",
    used: "It opened the old club room. It stays on your key ring.",
  },
  {
    id: "item-dens-ball-bag", look: "ball-bag", opens: "drill-dens-hundred", by: { kind: "place", place: "den-corner", object: "ball-bag" },
    hint: "Ten balls, his knots in the drawstring. It wants a bit of grass and a goal.",
    needs: { unlock: "hundred-balls-corner" },
    waiting: "Nowhere at home to empty it out yet.",
    ready: "There's a corner of your garden that would suit it.",
    used: "His hundred lives in your garden now. Ten balls, ten rounds.",
  },
  {
    id: "item-stopped-watch", look: "pocket-watch", opens: "legends-lounge", by: { kind: "pocket", place: "legends-lounge", moment: "the-watch-at-the-door" },
    hint: "Stopped at twenty-three minutes. Someone at the club will know it on sight.",
    needs: { seasons: 1, atClub: true, giver: true },
    waiting: "It still says twenty-three minutes. Give it time.",
    ready: "Wear it on a matchday. Someone will notice.",
    used: "The old lads' lounge knows the watch now. Your chair is by the window.",
  },
];

export const KEY_BY_ID = new Map(KEY_ITEMS.map((k) => [k.id, k]));

export interface KeyStamp { code: string; week: number; club: string; giver: string; used: boolean }

const parse = (w: string): KeyStamp | null => {
  const [code, week, club, giver, u] = w.split("~");
  return code ? { code, week: Number(week) || 0, club: club ?? "", giver: giver ?? "", used: u === "u" } : null;
};
const write = (s: KeyStamp) => [s.code, s.week, s.club, s.giver, s.used ? "u" : "-"].join("~");

/** Every stamp in the save, by key id. */
export function stampsOf(life: Pick<LifeState, "ki"> | undefined): Map<string, KeyStamp> {
  const out = new Map<string, KeyStamp>();
  for (const w of (life?.ki ?? "").split(" ")) {
    const s = parse(w);
    const u = s && UNLOCKS.find((x) => x.code === s.code);
    if (s && u) out.set(u.id, s);
  }
  return out;
}

/** Stamp keys that have just been given (arcs.ts, after grantUnlocks): when, the club, who gave it. Mutates `life`. */
export function stampKeys(life: LifeState, added: Unlock[], o: { week: number; club: string; giver: string }): void {
  const have = stampsOf(life);
  const fresh = added.filter((u) => u.kind === "key" && !have.has(u.id));
  if (!fresh.length) return;
  const clean = (x: string) => x.replace(/[~\s]/g, "");
  life.ki = [...(life.ki ? life.ki.split(" ") : []), ...fresh.map((u) => write({ code: u.code, week: o.week, club: clean(o.club), giver: clean(o.giver), used: false }))].join(" ");
}

/** One key in the pocket as the screens see it. */
export interface PocketItem {
  key: KeyItem;
  unlock: Unlock;
  stamp: KeyStamp;
  state: "waiting" | "ready" | "used";
  /** The line under its name: the hint, then where it stands. */
  line: string;
}

/** Why a key is not ready yet (none: it is ready). Pure. */
export function keyWaits(life: LifeState, key: KeyItem, now: number, club: string): string[] {
  const s = stampsOf(life).get(key.id) ?? { code: "", week: 0, club: "", giver: "", used: false };
  const out: string[] = [];
  if (key.needs.seasons && now - s.week < key.needs.seasons * 50) out.push("time");
  if (key.needs.atClub && s.club && s.club !== club) out.push("club");
  if (key.needs.giver && s.giver && !life.people[s.giver]) out.push("giver");
  if (key.needs.unlock && !unlocksOf(life).has(key.needs.unlock)) out.push("unlock");
  return out;
}

/** Is this key in the pocket, not used, and its condition met (the condition word `keyReady(<key>)`)? */
export function keyReady(life: LifeState | undefined, id: string, now: number, club: string): boolean {
  const key = KEY_BY_ID.get(id);
  if (!life || !key || !unlocksOf(life).has(id)) return false;
  if (stampsOf(life).get(id)?.used || unlocksOf(life).has(key.opens)) return false;
  return keyWaits(life, key, now, club).length === 0;
}

/** Your pocket: every key item this career holds, in the order it came. */
export function pocketOf(life: LifeState | undefined, now: number, club: string): PocketItem[] {
  if (!life) return [];
  const has = unlocksOf(life);
  const stamps = stampsOf(life);
  return KEY_ITEMS.filter((k) => has.has(k.id))
    .map((k) => {
      const stamp = stamps.get(k.id) ?? { code: UNLOCK_BY_ID.get(k.id)!.code, week: 0, club: "", giver: "", used: false };
      const used = stamp.used || has.has(k.opens);
      const state: PocketItem["state"] = used ? "used" : keyWaits(life, k, now, club).length ? "waiting" : "ready";
      return { key: k, unlock: UNLOCK_BY_ID.get(k.id)!, stamp, state, line: state === "used" ? k.used : state === "ready" ? k.ready : k.waiting };
    })
    .sort((a, b) => a.stamp.week - b.stamp.week);
}

/**
 * Use a key: it opens its thing (the unlock goes into life.ul) and its stamp is marked used. The key stays in
 * the pocket for good. Mutates `life`. Returns what it opened (null: not in the pocket or already used; `force`
 * skips the condition, for a story outcome that has already checked it and the test page).
 */
export function turnKey(life: LifeState, id: string, o: { now: number; club: string; force?: boolean }): Unlock | null {
  const key = KEY_BY_ID.get(id);
  if (!key || !unlocksOf(life).has(id)) return null;
  const stamps = stampsOf(life);
  const s = stamps.get(id);
  if (s?.used) return null;
  if (!o.force && !keyReady(life, id, o.now, o.club)) return null;
  const added = grantUnlocks(life, [key.opens]);
  const code = UNLOCK_BY_ID.get(id)!.code;
  const mark: KeyStamp = s ? { ...s, used: true } : { code, week: 0, club: "", giver: "", used: true };
  const rest = (life.ki ?? "").split(" ").filter((w) => w && parse(w)?.code !== code);
  life.ki = [...rest, write(mark)].join(" ");
  return added[0] ?? UNLOCK_BY_ID.get(key.opens) ?? null;
}
