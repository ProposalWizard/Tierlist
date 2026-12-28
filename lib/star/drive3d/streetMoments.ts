/**
 * STREET MOMENTS (3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md "On foot and by bike").
 *
 * Harry, 3 Dec: "why not just make this whole map walkable/bikeable — maybe a good way to have random
 * missions pop up".
 *
 * Small things that happen in the street as you move about the town, on foot, by bike or in the car. Someone
 * stands at a spot with a "!" over them (and a "!" ring on the mini-map). Walk up: two or three lines, two
 * replies (the stories' compact reply lines), a tiny bit of play or just the choice, a small effect, then they
 * wave and walk off. Walking away from someone who called to you is a small effect too.
 *
 * ADD ONE IN MINUTES: add an entry to STREET_MOMENTS below. Nothing else needs to change: the scene
 * (./footScene.ts) plays any entry from its `play` words. Keep the lines short, warm and British; no real
 * names, no brands.
 *
 * Paced and seeded (the same seed gives the same moments): at most one at a time, a few minutes apart, none
 * while a story with a deadline is waiting, never on the road itself (always on a pavement or verge).
 *
 * The football in these (a few keep-ups, one shot at coats-for-goalposts) is a simple 3D toy with its own
 * tiny rules (./footScene.ts): the "fully 3D games own their physics" exception (RUL-3D-001, RUL-3D-008).
 * It takes the ball's size and gravity from lib/star/play3d/constants.ts and never touches the match engine.
 *
 * Pure: no three.js, no React.
 */
import type { DriveEffect } from "./events";
import type { RoadNet } from "./freeRoads";
import type { WalkGround } from "./walkGround";

export type MomentId = "photo" | "kickabout" | "sign-shirt" | "lost-ball" | "bike-race" | "parcel";

/** What you do after the talk. `none`: the choice was the whole thing. */
export type MomentPlay = "none" | "photo" | "sign" | "keepups" | "shot" | "fetch" | "race" | "carry";

/** The reply lines' tones (lib/star/life/decision.ts TONE_LOOK draws the colour and the word). */
export type MomentTone = "kind" | "confident" | "humble" | "calm" | "cold";

export interface MomentReply {
  label: string;
  tone: MomentTone;
  /** What they say back. */
  answer: string;
  play: MomentPlay;
  /** With no play, or when the play goes well. */
  good: { line: string; effect: DriveEffect };
  /** When the play goes badly (dropped the ball, lost the race). Absent: it cannot go badly. */
  bad?: { line: string; effect: DriveEffect };
}

export interface StreetMoment {
  id: MomentId;
  /** On the card and the mini-map. */
  title: string;
  /** Who is talking (a role, never a real name). */
  who: string;
  /** How many people stand there (1 to 3). */
  cast: number;
  /** How many of them (the first ones, the one who talks first) are kids: a boy, a teen lad or a girl, a seeded
   *  mix on their own young bodies (lib/star/people/kids.ts). The lines say "they", so any of the three fits. */
  kids?: number;
  /** Someone on a bike is among them (the race). */
  bike?: boolean;
  /** What they shout when you come near. */
  call: string;
  /** Two or three lines, said in turn. */
  lines: string[];
  replies: [MomentReply, MomentReply];
  /** You walked off after they called to you. */
  ignored: { line: string; effect: DriveEffect };
  /** A hint under the play (what to do). */
  hint?: Partial<Record<MomentPlay, string>>;
}

export const STREET_MOMENTS: StreetMoment[] = [
  {
    id: "photo", title: "A young fan", who: "Young fan", cast: 1, kids: 1,
    call: "Is that you? It's you! Is it?",
    lines: ["I've got your name on my shirt. It's in the wash.", "Can I get a photo? My mates'll say it's not you."],
    replies: [
      { label: "Go on. Come here.", tone: "kind", answer: "It's not my phone. It's my nan's.", play: "photo", good: { line: "Eleven photos. Nine of them are a thumb.", effect: { fans: 2, happiness: 1 } } },
      { label: "Can't stop, sorry.", tone: "cold", answer: "Oh. OK. Bye.", play: "none", good: { line: "They take one anyway. It's a photo of your back.", effect: { fans: -1 } } },
    ],
    ignored: { line: "You walked on. The phone went back in a pocket.", effect: { fans: -1 } },
  },
  {
    id: "kickabout", title: "A kickabout", who: "Kids in the street", cast: 3, kids: 3,
    call: "Oi! Are you still any good?",
    lines: ["That's the goal. That's my coat. Don't hit my coat.", "Go on, then. Do something."],
    replies: [
      { label: "Give it here. Count these.", tone: "confident", answer: "Five. I can do five.", play: "keepups", good: { line: "Five. One of them counted seven.", effect: { fans: 2, reputation: 1 } }, bad: { line: "It got away from you. They haven't stopped laughing.", effect: { fans: 1 } } },
      { label: "One shot. You're in goal.", tone: "kind", answer: "I've got my school shoes on.", play: "shot", good: { line: "In off the coat. The keeper says the coat moved.", effect: { fans: 2, happiness: 1 } }, bad: { line: "No goal. The keeper's running up the road with both arms out.", effect: { fans: 1, happiness: -1 } } },
    ],
    ignored: { line: "You left them to it. One of them booed.", effect: { fans: -1 } },
    hint: { keepups: "Tap when the ball drops to your foot", shot: "Tap to shoot when the mark is where you want it" },
  },
  {
    id: "sign-shirt", title: "A shirt to sign", who: "Supporter", cast: 1,
    call: "Sorry. Sorry. Have you got a second?",
    lines: ["Thirty years, same seat. I can't see one of the goals.", "Would you sign this? It's for my dad. He can't stand you."],
    replies: [
      { label: "Give us the pen.", tone: "kind", answer: "He'll say I did it myself.", play: "sign", good: { line: "You put \"I'm trying my best\". He reads it out. Twice.", effect: { fans: 2, reputation: 1 } } },
      { label: "Send it to the club. They'll do it.", tone: "calm", answer: "Right. Yeah. No, I'll do that.", play: "none", good: { line: "He folds the shirt up again.", effect: { fans: -1 } } },
    ],
    ignored: { line: "You kept walking. He put the pen back in his pocket.", effect: { fans: -1 } },
  },
  {
    id: "lost-ball", title: "A lost ball", who: "Neighbour's kids", cast: 2, kids: 2,
    call: "Mister! Our ball!",
    lines: ["It's gone over there and we're not allowed over there.", "It wasn't me. Can you get it?"],
    replies: [
      { label: "Wait there.", tone: "kind", answer: "It's by the tree. No, the other tree.", play: "fetch", good: { line: "They say thanks. It goes over again before you've got to the corner.", effect: { fans: 1, happiness: 1 } } },
      { label: "Ask your mum, you two.", tone: "cold", answer: "She said ask you.", play: "none", good: { line: "They sit on the kerb and wait for someone else.", effect: { happiness: -1 } } },
    ],
    ignored: { line: "You walked past. The ball is still over there.", effect: { fans: -1 } },
    hint: { fetch: "Walk to the ball, then bring it back" },
  },
  {
    id: "bike-race", title: "A race", who: "Kid on a bike", cast: 1, kids: 1, bike: true,
    call: "Race you! To the end of the road!",
    lines: ["I'm the fastest on this street. Ask anyone. Don't ask Jamie.", "To the end. Ready? I'm not ready. Ready?"],
    replies: [
      { label: "You're on. Three, two, one…", tone: "confident", answer: "GO!", play: "race", good: { line: "You got there first. \"I let you.\"", effect: { fans: 1, happiness: 1 } }, bad: { line: "Beaten by a kid on a bike. \"You're quite old, aren't you?\"", effect: { fans: 1, happiness: -1 } } },
      { label: "Not today. You'd only beat me.", tone: "humble", answer: "Ha! Knew it.", play: "none", good: { line: "Off they pedal, unbeaten.", effect: { fans: 1 } } },
    ],
    ignored: { line: "You didn't look round. They did the race anyway. They won.", effect: {} },
    hint: { race: "First to the flag. The bike is quickest" },
  },
  {
    id: "parcel", title: "A parcel", who: "Neighbour", cast: 1,
    call: "Have you got a minute, love?",
    lines: ["This isn't mine. I've opened it, but it isn't mine.", "It wants taking two doors down. Say it was like that."],
    replies: [
      { label: "Give it here. Two doors down?", tone: "kind", answer: "The one with the mat. Don't ring. She'll talk.", play: "carry", good: { line: "Parcel on the step. She waves from her gate.", effect: { reputation: 1, happiness: 1 } } },
      { label: "I can't today, sorry.", tone: "calm", answer: "No, you get on. I'll manage.", play: "none", good: { line: "She picks it up herself, slowly.", effect: { reputation: -1 } } },
    ],
    ignored: { line: "You walked on. She's still holding the parcel.", effect: { reputation: -1 } },
    hint: { carry: "Carry it to the marked door" },
  },
];

export const momentById = (id: string) => STREET_MOMENTS.find((m) => m.id === id) ?? null;

// ───────────────────────── pacing ─────────────────────────

/** Seconds before the first one, and between one ending and the next starting. */
export const FIRST_GAP: [number, number] = [25, 45];
export const NEXT_GAP: [number, number] = [150, 240];
/** They call to you this near (m); walk this far off after the call and you have ignored them. */
export const CALL_M = 16;
export const IGNORE_M = 34;
/** Someone nobody came to gives up after this long (s), with no effect. */
export const GIVE_UP_S = 150;
/** A new one stands this far from you (m). */
export const SITE_MIN = 28;
export const SITE_MAX = 75;

export interface MomentClock {
  seed: number;
  /** The clock's time when the next may start. */
  nextAt: number;
  /** The one that is up now (at most one), and the last one that ran. */
  active: MomentId | null;
  last: MomentId | null;
  count: number;
}

function rnd(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

export function newMomentClock(seed: number): MomentClock {
  const r = rnd(seed * 7919 + 13);
  return { seed, nextAt: FIRST_GAP[0] + r() * (FIRST_GAP[1] - FIRST_GAP[0]), active: null, last: null, count: 0 };
}

/**
 * Is it time for one? Returns its id (and marks it active), or null. Never while one is up, never before the
 * gap is over, never while `held` (a story with a deadline is waiting, the map is open, you are in a talk).
 * While held the clock does not run down: the gap starts again from now.
 */
export function dueMoment(c: MomentClock, t: number, held: boolean, pool: readonly StreetMoment[] = STREET_MOMENTS): MomentId | null {
  if (c.active) return null;
  if (held) { c.nextAt = Math.max(c.nextAt, t + 20); return null; }
  if (t < c.nextAt || !pool.length) return null;
  const r = rnd(c.seed * 104729 + c.count * 31 + 7);
  let pick = pool[Math.floor(r() * pool.length)];
  // never the same one twice running
  if (pool.length > 1 && pick.id === c.last) pick = pool[(pool.indexOf(pick) + 1 + Math.floor(r() * (pool.length - 1))) % pool.length];
  c.active = pick.id;
  return pick.id;
}

/** It is over (done, ignored or given up): the next may start after the gap. */
export function endMoment(c: MomentClock, t: number): void {
  const r = rnd(c.seed * 15485863 + c.count * 97 + 3);
  c.last = c.active; c.active = null; c.count++;
  c.nextAt = t + NEXT_GAP[0] + r() * (NEXT_GAP[1] - NEXT_GAP[0]);
}

// ───────────────────────── where it stands ─────────────────────────

export interface MomentSite {
  /** Where the main person stands, and the way they face (towards the road). */
  x: number; z: number; yaw: number;
  /** The road beside them: a point on it and the way it runs (for the race and the parcel). */
  rx: number; rz: number; rh: number;
  /** Half the road's width there (m). */
  half: number;
}

/**
 * A spot for a moment: beside a road you can reach, on its pavement or verge (never on the road), clear of
 * things for 1.3 m round, between SITE_MIN and SITE_MAX metres from you, not on a place's bay.
 */
export function siteMoment(net: RoadNet, ground: WalkGround, px: number, pz: number, seed: number, avoid: { x: number; z: number }[] = [], need = 1.3): MomentSite | null {
  const r = rnd(seed * 2654435761 + 11);
  const cands: MomentSite[] = [];
  for (const L of net.lines) {
    if (L.reach === false || L.kind === "ring" || L.kind === "join") continue;
    for (let i = 0; i + 3 < L.pts.length; i += 2) {
      const ax = L.pts[i], az = L.pts[i + 1], bx = L.pts[i + 2], bz = L.pts[i + 3];
      const len = Math.hypot(bx - ax, bz - az); if (len < 2) continue;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      const d = Math.hypot(mx - px, mz - pz);
      if (d < SITE_MIN || d > SITE_MAX) continue;
      const h = Math.atan2(bx - ax, bz - az);
      for (const side of [1, -1]) {
        const off = L.w / 2 + 1.5;
        // (the road's left is +cos, −sin of its heading: ./route.ts offsetAt)
        const x = mx + Math.cos(h) * off * side, z = mz - Math.sin(h) * off * side;
        if (!net.clamp(x, z, -1.0).hit) continue;          // still on some road (a junction): not here
        if (ground.blocked(x, z, need)) continue;
        if (avoid.some((a) => Math.hypot(a.x - x, a.z - z) < 12)) continue;
        cands.push({ x, z, yaw: Math.atan2(mx - x, mz - z), rx: mx, rz: mz, rh: h, half: L.w / 2 });
      }
    }
  }
  if (!cands.length) return null;
  // the same seed, the same spot: sorted, then picked
  cands.sort((a, b) => a.x * 7.13 + a.z - (b.x * 7.13 + b.z));
  return cands[Math.floor(r() * cands.length)];
}

/** Spots along the road from a site, on its edge (the race's line): x, z pairs for about `len` metres. */
export function roadRun(net: RoadNet, s: MomentSite, len: number): number[] {
  // straight along the road's heading while it stays on a road; stop where it ends
  const pts: number[] = [];
  let best = 0, dir = 1;
  for (const d of [1, -1]) {
    let ok = 0;
    for (let m = 4; m <= len; m += 4) { if (net.clamp(s.rx + Math.sin(s.rh) * m * d, s.rz + Math.cos(s.rh) * m * d, 0).hit) break; ok = m; }
    if (ok > best) { best = ok; dir = d; }
  }
  for (let m = 0; m <= best; m += 4) {
    const k = net.clamp(s.rx + Math.sin(s.rh) * m * dir, s.rz + Math.cos(s.rh) * m * dir, 0.8);
    pts.push(k.x, k.z);
  }
  return pts;
}

/** One line for an effect ("Fans +2 · Mood +1"), for the card. */
export function effectWords(e: DriveEffect): string {
  const names: [keyof DriveEffect, string][] = [["fans", "Fans"], ["reputation", "Reputation"], ["happiness", "Mood"], ["team", "Dressing room"], ["money", "Money"]];
  return names.filter(([k]) => e[k]).map(([k, n]) => `${n} ${Number(e[k]) > 0 ? "+" : ""}${e[k]}`).join(" · ");
}
