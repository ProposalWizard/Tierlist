/**
 * THE DIRECTOR'S NOTES: what a scene does beyond the script's own [directions]. A scene with no note plays by itself
 * (stage.ts: it opens on the place, films whoever speaks, cuts to the one a silence lands on). A note adds a walk in, a
 * shot worth waiting for, something going on behind.
 *
 *   on: { "That wasn't you": (s) => … }     when a line that starts like that is said (change the words in the script
 *                                            and the scene goes back to playing itself: nothing breaks)
 *   do: { "cam over marv pitch": (s) => … } instead of that [direction]
 *
 * tests/star/storyStage.mts lists the notes whose words are no longer in the script.
 */
import type { MoodId, PoseHold, Vec3 } from "../cutscene/types";
import type { ActName, FaceName } from "../life/talkFeel";
import type { Start } from "./blocking";
import type { Wear } from "./cast";
import type { Seat, StorySet } from "./marks";
import type { Ask, CamSpot } from "./shots";

/** What a note can ask for (stage.ts StoryPlace). Metres, degrees, seconds. */
export interface Show {
  readonly t: number; readonly tall: boolean;
  here(): string[]; is(id: string): boolean; rootOf(id: string): { pos: Vec3; yaw: number };
  /** He walks there (a mark or a point) and ends turned `yaw`; over 2.4 m/s he jogs. How long it takes. */
  go(id: string, to: string | Vec3, o?: { yaw?: number; speed?: number; gone?: boolean; then?: () => void }): number;
  /** He is there at once: behind a cut. */
  put(id: string, to: string | Vec3, yaw?: number, seat?: Seat | null): void;
  off(id: string): void;
  face(id: string, yaw: number, secs?: number): void;
  stance(id: string, how: "sit" | "stand" | "lean-back" | "lean-in" | "head-down"): void;
  pose(id: string, pose: PoseHold, secs: number, o?: { amount?: number; in?: number; out?: number }): void;
  clip(id: string, name: string, o?: { dur?: number; loop?: boolean; from?: number; speed?: number; in?: number; out?: number }): number;
  look(id: string, at: string | Vec3 | null): void;
  act(id: string, name: ActName, seconds?: number): void;
  feel(id: string, face: FaceName, amount?: number, seconds?: number): void;
  hold(id: string, thing: string, hand?: "L" | "R"): void;
  give(from: string, to: string, thing: string): void;
  thing(word: string, at: Vec3 | null, yaw?: number): void;
  after(seconds: number, f: () => void): void;
  /** Every frame until it says false. */
  always(f: (t: number, dt: number) => boolean | void): void;
  switch(name: string, to: number, seconds?: number): void;
  call(name: string, o?: unknown): void;
  cut(ask: Ask, o?: { push?: number; secs?: number }): void;
  stay(): void;
  wide(o?: { push?: number; secs?: number }): void;
}

export interface SceneNotes {
  /** Where somebody starts, if not on his mark. */
  start?: Record<string, Start>;
  wear?: Record<string, Partial<Wear>>;
  /** Things the script does not name. */
  things?: string[];
  mood?: MoodId;
  options?: Record<string, string | number | boolean>;
  /** The way the camera looks (degrees), if not the way of the place's own wide shot. */
  side?: number;
  /** The place with people in it, on an upright phone and on a wide screen. */
  wide?: { tall: CamSpot; wide?: CamSpot };
  /** Before the picture comes: the first shot. */
  open?(s: Show): void;
  /** It is up. */
  begin?(s: Show): void;
  /** The picture comes back after a match in the middle of the scene (else: the place with people in it). */
  back?(s: Show): void;
  on?: Record<string, (s: Show) => void>;
  do?: Record<string, (s: Show) => void>;
}

const spot = (pos: Vec3, look: Vec3, lens = 30): Ask => ({ on: "spot", from: { pos, look, lens } });
const drift = (pos: Vec3, look: Vec3, lens: number, to: Vec3, look2: Vec3, seconds: number): Ask => ({ on: "spot", from: { pos, look, lens }, to: { pos: to, look: look2, lens }, seconds });

/** The ball stays by his feet as he runs (a touch every other step). */
function dribble(s: Show, id: string, until: () => boolean) {
  s.always((t) => {
    if (until()) return false;
    const r = s.rootOf(id), y = (r.yaw * Math.PI) / 180, k = 0.42 + 0.16 * Math.abs(Math.sin(t * 4.6)), side = Math.sin(t * 4.6) * 0.09;
    s.thing("ball", [r.pos[0] + Math.sin(y) * k + Math.cos(y) * side, 0.11, r.pos[2] + Math.cos(y) * k - Math.sin(y) * side]);
    return true;
  });
}
/** The ball goes from here to there, up to `high` in the middle, and stays where it lands. */
function fly(s: Show, from: Vec3, to: Vec3, secs: number, high: number, then?: () => void) {
  const t0 = s.t;
  s.always((t) => {
    const k = Math.min(1, (t - t0) / secs);
    s.thing("ball", [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + Math.sin(k * Math.PI) * high, from[2] + (to[2] - from[2]) * k]);
    if (k < 1) return true;
    then?.();
    return false;
  });
}

// ── CHAPTER 1 ─────────────────────────────────────────────────────────────

const NOTES: Record<string, SceneNotes> = {
  /** The Rec, Sunday, 10:50. The first picture of the game: a lad with a bag walks into it. Nobody says it is you. */
  "rec-late": {
    things: ["ball", "clipboard", "bag"],
    start: { you: { at: [-0.8, 0, 3.5], yaw: 236 }, dad: { yaw: 192 }, marv: { at: [-8.2, 0, -8.6], yaw: 228 }, len: { off: true } },
    open(s) {
      s.wide({ push: 1.05, secs: 14 });
      s.hold("dad", "clipboard", "L"); s.hold("you", "bag", "R");
      s.look("dad", [-11, 1, -13]);
      s.look("you", [-10, 1.2, -8]);
    },
    begin(s) {
      s.go("you", "path", { yaw: 232, speed: 1.1 });
      s.go("marv", [-12.2, 0, -12.4], { speed: 2.9, yaw: 236 });
    },
    // straight back to where the ball went, not to the whole field: the kick and this are one film
    back(s) {
      s.hold("dad", "clipboard", "L"); s.hold("you", "bag", "R");
      s.put("marv", [-13.2, 0, -13.6], 262);
      s.act("marv", "hands-on-hips", 8);
      fly(s, [-23.4, 0.9, -16.2], [-27.4, 0.11, -14.6], 0.9, 0.5, () => fly(s, [-27.4, 0.11, -14.6], [-29.3, 0.11, -11.8], 1.8, 0));
      s.cut(spot([-11.6, 1.5, -12.2], [-27, 0.55, -15.4], 31));
    },
    do: {
      // you think it is you: his back, his number, the ball, the goal, the terraces
      "cam over marv pitch": (s) => {
        s.put("marv", [-6.1, 0, -12.2], 246);
        s.go("marv", [-10.7, 0, -14.3], { speed: 2.7, yaw: 250 });
        const t0 = s.t;
        dribble(s, "marv", () => s.t > t0 + 9);
        s.cut({ on: "walk", who: "marv", from: "behind", far: 3.1, high: 1.6, lens: 30 });
      },
      // off the bus: along the path, towards us
      "move you touchline": (s) => { s.put("you", [-0.4, 0, 3.5], 236); s.go("you", [-4.3, 0, -0.16], { yaw: 232, speed: 1.2 }); s.look("dad", [-11, 1, -13]); },
      "cam you": (s) => s.cut({ on: "walk", who: "you", from: "front", far: 2.7, high: 1.62, lens: 29 }),
      "look dad pitch": (s) => { s.look("dad", [-10, 1.2, -8]); s.act("dad", "point", 2.2); },
      "cam wide pitch": (s) => {
        s.put("marv", [-3.6, 0, -4.6], 262);
        dribble(s, "marv", () => !s.is("marv"));
        s.go("marv", [-8.6, 0, -5.6], { speed: 3, yaw: 262, then: () => s.go("marv", [-6.9, 0, -7.4], { speed: 2.6, yaw: 250, then: () => { s.go("marv", [-12.4, 0, -9.6], { speed: 3.1, yaw: 240 }); } }) });
        s.cut(spot([-2.4, 1.66, 0.9], [-12.6, 0.7, -8.6], 30));
      },
    },
    on: {
      "It's in the road": (s) => s.stay(),
      "Dad looks at the team sheet": (s) => { s.look("dad", [-5.2, 0.9, -0.9]); s.after(1.3, () => { s.look("dad", "marv"); s.act("dad", "point", 2); }); s.after(2.2, () => s.look("you", "marv")); s.cut({ on: "one", who: "dad", size: "over", other: "you" }); },
    },
  },
};

const NONE: SceneNotes = {};
/** The notes of a scene, if the place it was written for is there. */
export function notesFor(id: string, set?: StorySet): SceneNotes { return set?.instead ? NONE : NOTES[id] ?? NONE; }
export const NOTED = Object.keys(NOTES);
export const notesOf = (id: string): SceneNotes | undefined => NOTES[id];
export { drift, spot };
