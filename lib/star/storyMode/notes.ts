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
  /** Other clothes (SceneNotes.change), from this frame on: 0 what he came in, 1 the first of them. Behind a cut. */
  change(id: string, n: number): void;
  face(id: string, yaw: number, secs?: number): void;
  stance(id: string, how: "sit" | "stand" | "lean-back" | "lean-in" | "head-down"): void;
  pose(id: string, pose: PoseHold, secs: number, o?: { amount?: number; in?: number; out?: number }): void;
  clip(id: string, name: string, o?: { dur?: number; loop?: boolean; from?: number; speed?: number; in?: number; out?: number }): number;
  look(id: string, at: string | Vec3 | null): void;
  act(id: string, name: ActName, seconds?: number): void;
  feel(id: string, face: FaceName, amount?: number, seconds?: number): void;
  hold(id: string, thing: string, hand?: "L" | "R"): void;
  give(from: string, to: string, thing: string): void;
  /** They shake hands. */
  shake(a: string, b: string, seconds?: number): void;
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
  /** What somebody changes into while the scene is on (a second body stands ready, unseen). */
  change?: Record<string, Partial<Wear>[]>;
  /** Things the script does not name. */
  things?: string[];
  mood?: MoodId;
  options?: Record<string, string | number | boolean>;
  /** The way the camera looks (degrees), if not the way of the place's own wide shot. */
  side?: number;
  /** The place with people in it, on an upright phone and on a wide screen. */
  wide?: { tall: CamSpot; wide?: CamSpot };
  /** Somebody heard from outside the picture: where his words come from (a lit window). */
  voice?: Record<string, Vec3>;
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

/** The white car's windscreen, at the car wash. */
const CAR: Vec3 = [2.35, 1.15, 0.4];
const up = (p: Vec3, y: number): Vec3 => [p[0], p[1] + y, p[2]];
/** At the Rec: where you stand on the touchline, and the one who talks to you: the car, the road and the terraces are behind the two of you. */
const YOU: Vec3 = [-5.2, 0, -0.35], BY_YOU: Vec3 = [-5.75, 0, -1.6];
/** The two on the touchline from the side, from this far, this high: the whole of both of them. */
const side = (s: Show, away: number, high: number, look: number, lens: number): Ask => {
  const a = s.rootOf("you").pos, x = a[0] - 0.28, z = a[2] - 0.62;
  return spot([x + away, high, z - 0.25], [x, look, z], lens);
};

/** The way one has to turn to face the other. */
const yawTo = (s: Show, a: string, b: string): number => { const p = s.rootOf(a).pos, q = s.rootOf(b).pos; return (Math.atan2(q[0] - p[0], q[2] - p[2]) * 180) / Math.PI; };

/** The garages at ten to midnight: the lad, the chalk goal, and up the lane the window over the road. */
const GARAGES: CamSpot = { pos: [-5.8, 1.6, -18.6], look: [-4.85, 0.65, -9.6], lens: 30 };
/** That window, from the mouth of the lane; and closer. */
const WINDOW: Ask = { on: "spot", from: { pos: [-7.6, 1.6, 1.5], look: [-11.4, 3.3, 11.4], lens: 40 } };
const WINDOW_NEAR: Ask = { on: "spot", from: { pos: [-9.4, 1.75, 4.6], look: [-11.6, 3.55, 11.4], lens: 34 } };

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
      s.put("marv", [-13.6, 0, -13.5], 262);
      s.act("marv", "hands-on-hips", 8);
      fly(s, [-22.4, 1.5, -15.6], [-25.6, 0.11, -14.6], 0.7, 0.5, () => fly(s, [-25.6, 0.11, -14.6], [-26.4, 0.11, -13.4], 1.4, 0));
      s.after(0.2, () => s.switch("van", 1, 2.2));
      s.cut(spot([-10.9, 1.62, -12.4], [-26, 0.95, -15.2], 31));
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
  /**
   * Half-time. Two lads, one kit. Marv jogs over, takes the shirt off, sits down in the mud and hands you the boots.
   * Behind you, by the old car, the man with the flask is writing a name down off your dad's team sheet.
   */
  "rec-half": {
    things: ["clipboard", "notebook", "ball", "pen", "slider"],
    options: { players: 7, driver: 0 },
    start: { you: { at: YOU, yaw: 200 }, marv: { at: [-8.7, 0, -3.8], yaw: 52 }, dad: { at: [-16.9, 0, -1.05], yaw: 316 }, len: { at: [-18.0, 0, 0.1], yaw: 136 } },
    change: {
      marv: [
        // the shirt's off: a white T-shirt you could wring out, and the boots still on
        { cloth: "kit", colours: { top: "#e2dfd6", trim: "#e2dfd6" }, kit: { club: "feathers" } },
        // and the boots are off: socks, sliders
        { cloth: "kit", colours: { top: "#e2dfd6", trim: "#e2dfd6" }, kit: { club: "feathers" }, on: [{ kind: "sliders", color: "#1d2b47" }] },
      ],
      you: [{ cloth: "kit", kit: { club: "feathers", number: 9 } }],
    },
    open(s) {
      s.hold("dad", "clipboard", "L"); s.hold("dad", "pen", "R"); s.hold("len", "notebook", "L");
      s.look("len", "dad"); s.look("dad", "len"); s.look("you", "marv"); s.look("marv", "you");
      // past your shoulder along the touchline: the two of them by the old car, the road, the terraces; and Marv comes in
      s.cut(drift([-1.8, 1.7, -1.25], [-17, 1.0, -0.95], 30, [-2.15, 1.7, -1.25], [-17, 1.0, -0.95], 9));
    },
    do: {
      "move marv touchline": (s) => { s.go("marv", BY_YOU, { speed: 2.5, yaw: 22 }); },
      // (all of this in the line's own time, below)
      "clip marv shirt-off": () => {}, "give marv you shirt": () => {}, "pose marv sit": () => {},
      // what you see: him sat in the mud, holding your boots up at you
      "give marv you boots": (s) => { s.give("marv", "you", "boots"); s.cut({ on: "eyes", who: "you", at: () => up(s.rootOf("marv").pos, 0.86), lens: 40 }); },
      "cam wide": (s) => {
        // the two of you, and past you the two of them. Then what you do not see, and we do.
        s.cut(spot([-2.75, 1.22, -1.15], [-17, 1.02, -0.7], 31));
        s.after(1.5, () => { s.cut(drift([-17.35, 1.55, 2.75], [-17.6, 1.05, -1.2], 36, [-17.4, 1.52, 2.45], [-17.6, 1.05, -1.2], 5)); s.give("dad", "len", "pen"); });
        // (meanwhile he has got up)
        s.after(1.7, () => { s.stance("marv", "stand"); s.put("marv", BY_YOU, 22); });
        s.after(3.3, () => { s.pose("len", "lean-in", 3, { amount: 0.4 }); s.look("len", up(s.rootOf("len").pos, 0.9)); });
      },
      "exit marv": () => {},
      "cam you boots": () => {},
      "move dad touchline": (s) => {
        s.stance("you", "stand"); s.put("you", YOU, 200); s.put("dad", [-9.4, 0, -1.9], 85);
        s.go("dad", BY_YOU, { yaw: 24 }); s.look("you", "dad"); s.look("dad", "you");
      },
      // your turn: your back, your number, the goal
      title(s) {
        s.put("you", [-6.3, 0, -3.4], 226); s.off("dad"); s.thing("shirt", null);
        s.go("you", [-10.2, 0, -8.2], { speed: 1.25, yaw: 226 });
        s.cut({ on: "walk", who: "you", from: "behind", far: 3.1, high: 1.6, lens: 30 });
      },
    },
    on: {
      // arms up, over his head on a cut to your face, and there it is in his hand
      "He pulls the shirt over his head": (s) => {
        s.pose("marv", "arms-up", 1, { in: 0.35, out: 0.2 });
        s.cut({ on: "one", who: "marv", size: "single", other: "you" });
        s.after(0.95, () => { s.change("marv", 1); s.hold("marv", "shirt"); s.look("you", up(BY_YOU, 1.1)); s.feel("you", "smirk", 0.7, 2); s.cut({ on: "one", who: "you", size: "single", other: "marv" }); });
        s.after(2.15, () => { s.give("marv", "you", "shirt"); s.cut(side(s, 3.1, 1.3, 1.0, 38)); });
        s.after(3.7, () => { s.look("you", up(YOU, 0.95)); s.after(0.9, () => s.look("you", "marv")); });
      },
      "He sits down in the mud": (s) => {
        s.stance("marv", "sit"); s.clip("marv", "boots-off"); s.look("marv", up(BY_YOU, 0.1)); s.look("you", "marv");
        s.cut(side(s, 3.3, 1.02, 0.82, 38), { push: 1.05 });
        s.after(2.5, () => { s.change("marv", 2); s.hold("marv", "boots"); s.look("marv", "you"); });
      },
      "His hand's all mud": (s) => { s.shake("marv", "you", 2.4); s.cut({ on: "hands", who: "marv" }); },
      // off he goes: past the two of them, one slider stays behind, back he comes for it
      "He runs for the bus": (s) => {
        s.put("marv", [-7.4, 0, -1.5], 268); s.look("marv", null); s.look("you", "marv");
        s.cut(drift([-4.4, 1.12, -0.75], [-14.5, 0.86, -0.9], 33, [-5.0, 1.12, -0.8], [-14.5, 0.86, -0.9], 5));
        s.go("marv", [-12.7, 0, -1.15], { speed: 3, yaw: 95 });
        s.after(1.15, () => s.thing("slider", [-10.55, 0.03, -1.45], 40));
        s.after(2.0, () => s.go("marv", [-11.0, 0, -1.35], { speed: 2, yaw: 100 }));
        s.after(2.95, () => s.clip("marv", "pickup", { dur: 1.5 }));
        s.after(3.7, () => s.thing("slider", null));
        s.after(4.4, () => s.go("marv", [-23.6, 0, -0.6], { speed: 3, gone: true }));
      },
      "You sit in the mud and do the laces": (s) => {
        s.off("marv"); s.change("you", 1); s.stance("you", "sit"); s.pose("you", "lean-in", 2.6); s.look("you", up(s.rootOf("you").pos, 0.05));
        s.cut({ on: "feet", who: "you" }, { push: 1.06 });
        s.after(2.4, () => {
          s.switch("car", 0); s.off("len"); s.put("dad", [-14.6, 0, -1.1], 88); s.go("dad", [-10.4, 0, -1.6], { speed: 1.1, yaw: 85 });
          s.look("you", [-19.5, 1, -3]); s.look("dad", "you"); s.cut({ on: "one", who: "you", size: "single", other: null });
        });
        // where it stood there are two wet tyre marks, and your dad on his way back
        s.after(3.8, () => s.cut(spot([-4.7, 0.98, -0.75], [-17.5, 0.95, -2.1], 34)));
      },
    },
  },
  /**
   * Monday, the kitchen. Mum's sweeping up somebody's hair, the house phone goes, and it is the call every lad wants,
   * about the other lad. Dad looks for his keys. They are in his hand.
   */
  call: {
    things: ["handset"],
    on: {
      "Hello?": (s) => { s.hold("you", "handset"); s.look("you", null); s.look("mum", "you"); s.cut({ on: "one", who: "you", size: "over", other: null }); },
      "Len Purvis. Kingsmoor": (s) => { s.look("mum", "you"); s.cut({ on: "one", who: "you", size: "single", other: null }); },
      "I've been sat behind": (s) => s.act("you", "look-away", 1.6),
      "That left foot": (s) => { s.feel("you", "worried", 0.7, 5); s.look("you", up(s.rootOf("you").pos, 0.3)); },
      "He's still going under": (s) => { s.look("you", "mum"); s.feel("you", "worried", 0.6, 3); },
      "Who was that?": (s) => { s.thing("handset", null); s.look("you", "mum"); s.look("mum", "you"); },
      "\"Have they\"? Is that it?": (s) => { s.face("mum", yawTo(s, "mum", "dad") + 30); s.look("mum", "dad"); s.cut({ on: "one", who: "mum", size: "over", other: null }); },
      "He's looking for his keys": (s) => { s.look("dad", up(s.rootOf("dad").pos, 0.8)); s.cut({ on: "one", who: "dad", size: "over", other: null }); s.after(1.8, () => s.look("dad", null)); },
      "He goes out to start": (s) => { s.look("you", "mum"); s.look("mum", "you"); s.cut({ on: "two", who: ["you", "mum"] }); },
    },
  },
  /** The sheet on the door: he congratulates you, and he means the bench. Then the room is empty. */
  sheet: { on: {
    "Congratulations.": (s) => { s.look("ellis", "you"); s.face("ellis", yawTo(s, "ellis", "you")); s.look("you", "ellis"); s.cut({ on: "one", who: "ellis", size: "over", other: null }); },
    "They've gone.": (s) => { s.off("garrity"); s.off("ellis"); s.look("you", null); s.wide(); },
  } },
  cass: { on: { "That's my bus.": (s) => { s.look("cass", "you"); s.cut({ on: "one", who: "cass", size: "single", other: "you" }); } } },
  // ── the goalmouth in March: two cars came for Marv, and he asks the one person he shouldn't have to ──
  twocars: {
    // Ray Tull waits by the clean car; the old boy walks out to the goal on his own
    start: { tull: { at: [-17.4, 0, -8.6], yaw: 150 }, len: { at: [-13.0, 0, -11.2], yaw: 205 }, marv: { at: [-15.0, 0, -15.35], yaw: 70 }, you: { at: [-15.2, 0, -16.85], yaw: 40 } },
    wide: { tall: { pos: [-8.2, 1.5, -20.6], look: [-15.4, 0.95, -13.8], lens: 30 }, wide: { pos: [-7.6, 1.5, -20.2], look: [-15.6, 1.0, -13.0], lens: 32 } },
    do: {
      "move len near": (s) => { s.go("len", [-13.3, 0, -14.6], { yaw: 246, speed: 1.0 }); s.look("marv", "len"); s.look("you", "len"); s.look("tull", "marv"); },
      "exit len": (s) => { s.go("len", [-16.9, 0, -5.2], { speed: 1.0 }); },
      "exit tull": (s) => { s.go("tull", [-17.7, 0, -8.9], { speed: 1.2 }); },
      // the two of them, and behind them the two cars, waiting
      "cam two you marv": (s) => { s.face("marv", 178); s.face("you", 8); s.look("marv", "you"); s.look("you", "marv"); s.cut({ on: "two", who: ["marv", "you"] }); s.stay(); },
    },
    on: {
      "Marvin.": (s) => { s.look("len", "marv"); s.cut({ on: "two", who: ["len", "marv"] }); },
      "All right.": (s) => { s.look("marv", "len"); s.cut({ on: "one", who: "marv", size: "over", other: "len" }); },
      "I came back, you know": (s) => { s.look("len", "marv"); s.cut({ on: "one", who: "len", size: "over", other: "marv" }); },
      "I was waiting for the phone": (s) => { s.feel("marv", "sad", 0.5, 4); s.cut({ on: "one", who: "marv", size: "single", other: "len" }); s.after(1.4, () => s.look("marv", s.rootOf("len").pos)); },
      "I had the wrong number": (s) => { s.look("len", "marv"); s.feel("len", "sad", 0.5, 4); s.cut({ on: "one", who: "len", size: "single", other: "marv" }); },
      "He pours one out": (s) => { s.look("marv", "len"); s.cut({ on: "two", who: ["marv", "len"] }); },
      "There's one place. I'll": (s) => { s.look("len", "marv"); s.cut({ on: "one", who: "len", size: "single", other: "marv" }); },
      "Ray Tull": (s) => { s.put("tull", [-14.0, 0, -13.3], 207); s.look("tull", "marv"); s.look("marv", "tull"); s.look("len", "tull"); s.face("marv", 32); s.cut({ on: "one", who: "tull", size: "over", other: "marv" }); },
    },
  },
  // ── the garages, three nights ──
  roof: { wide: { tall: GARAGES } },
  /** You practise; his light comes on. If he knows, the window goes up and he tells you what you are doing wrong. */
  "wall-thud": {
    wide: { tall: GARAGES },
    voice: { marv: [-11.6, 4.1, 11.4] },
    start: { marv: { off: true } },
    on: {
      "A light goes on over the road": (s) => { s.cut(WINDOW, { push: 1.05, secs: 6 }); s.after(0.5, () => s.switch("marv", 1, 0.05)); },
      "YOU'RE LEANING": (s) => { s.switch("open", 1, 0.3); s.cut(WINDOW_NEAR); s.after(2.0, () => s.cut({ on: "one", who: "you", size: "single", other: null })); },
      "A dog starts": (s) => { s.switch("three", 1, 1.6); s.wide(); },
      "It goes off again": (s) => { s.after(0.4, () => s.switch("marv", 0, 0.05)); s.stay(); },
    },
  },
  /** The paper goes home. */
  "wall-end": {
    start: { marv: { seat: "chair" } },
    do: { "pose marv stand": (s) => { s.put("marv", [-1.25, 0, 2.2], 30); s.look("marv", "you"); } },
    on: {
      "A cat walks along": (s) => { s.call("cat"); s.cut({ on: "spot", from: { pos: [-3.6, 1.35, 4.3], look: [0.2, 0.55, 1.5], lens: 34 } }); },
      "He folds the paper up": (s) => {
        s.switch("letter", 0.35, 0.6); s.after(0.1, () => { s.put("marv", [-2.75, 0, 0.75], 190); s.look("marv", [-3.0, 1.0, 0]); });
        s.cut({ on: "spot", from: { pos: [-0.9, 1.5, 3.6], look: [-3.0, 1.05, 0], lens: 38 } }); s.after(2.2, () => s.switch("letter", 1, 0.5));
      },
    },
  },
  monday: { start: { marv: { seat: "chair" } } },
  garages: { wide: { tall: GARAGES }, on: { "The light over the road stays off": (s) => s.cut(WINDOW, { push: 1.05, secs: 6 }) } },
  /** His go: round the back, on the cut. */
  "wall-named": {
    back: (s) => { s.put("marv", "garage2"); s.put("you", "garage"); s.look("you", "marv"); s.look("marv", "you"); s.cut({ on: "spot", from: GARAGES }); },
    on: {
      "You go round the back": (s) => { s.put("marv", "garage2"); s.put("you", "garage"); s.cut({ on: "spot", from: GARAGES }, { push: 1.04, secs: 8 }); },
      "That's Cass": (s) => { s.switch("marv", 1, 0.05); s.look("marv", null); },
    },
  },
  /**
   * Tuesday. You tell him, and he is glad: it is all over his face before the question is. Then he washes the van for
   * nothing, gets the phone out of the freezer bag it has been turned up loud in, and turns the sound down.
   */
  carwash: {
    things: ["sponge"],
    options: { other: "white", baz: 1, dirt: 1 },
    on: {
      "He turns the hose down": (s) => { s.switch("hose", 0.12, 0.7); s.look("marv", "you"); },
      // two words each, and nobody moves
      "Rang who?": (s) => { s.look("marv", "you"); s.cut({ on: "one", who: "marv", size: "single", other: "you" }); },
      "They want a look at me": (s) => { s.cut({ on: "one", who: "marv", size: "over", other: "you" }); s.after(1.7, () => s.cut({ on: "one", who: "marv", size: "close", other: "you" }, { push: 1.05 })); },
      "GET IN!": (s) => { s.pose("marv", "arms-up", 1.3, { in: 0.18, out: 0.35 }); s.feel("you", "smile", 0.9, 5); s.cut({ on: "two", who: ["marv", "you"] }); },
      // over their shoulders: the hut, and Baz in it
      "BAZ!": (s) => { s.look("marv", [1, 1.4, -4.8]); s.look("you", "marv"); s.cut(spot([-2.75, 1.68, 6.1], [0.35, 1.15, -4.7], 34)); },
      "Baz doesn't look up": (s) => {
        s.cut(spot([0.75, 1.55, -1.7], [1.05, 1.42, -5.2], 34));
        s.after(2.1, () => s.cut(spot([3.55, 1.42, 3.9], [2.2, 0.98, -0.1], 34)));
      },
      "City! What'd they like": (s) => { s.look("marv", "you"); s.look("you", "marv"); },
      "He nods": (s) => { s.act("marv", "nod", 3.4); s.after(1.6, () => s.look("marv", up(s.rootOf("marv").pos, 0.5))); s.cut({ on: "one", who: "marv", size: "close", other: "you" }); },
      "The man in the white car leans": (s) => { s.call("horn"); s.look("marv", CAR); s.look("you", CAR); s.cut(spot([3.55, 1.42, 3.9], [2.2, 0.98, -0.1], 34)); },
      // one picture that never moves: you waiting, him at one wheel, then the other, then the first again
      "He does the whole car": (s) => {
        const wheel = (z: number) => { s.put("marv", [0.86, 0, z], 88); s.stance("marv", "stand"); s.pose("marv", "kneel", 9, { in: 0.01 }); s.look("marv", [1.5, 0.35, z]); };
        s.put("you", [-0.55, 0, 3.7], 150); s.hold("marv", "sponge"); s.look("you", null); wheel(1.0);
        s.cut(spot([-1.75, 1.5, 6.3], [1.15, 0.95, 0.2], 34));
        s.after(1.5, () => { wheel(-1.6); s.look("you", CAR); }); s.after(3, () => { wheel(1.0); s.look("you", up(s.rootOf("you").pos, 0.4)); });
      },
      "So what are you wearing": (s) => { s.thing("sponge", null); s.put("marv", "bay"); s.put("you", "van"); s.pose("marv", "stand", 0.1, { in: 0.01 }); s.look("marv", "you"); s.look("you", "marv"); s.cut({ on: "two", who: ["marv", "you"] }); },
      // the van comes up white under his hand, and he is still at the stuck window with a finger in a cloth
      "He does the whole van": (s) => {
        s.switch("hose", 1, 0.5); s.switch("dirt", 0, 5); s.put("you", [-0.35, 0, 3.9], 215); s.look("you", "marv");
        s.put("marv", [-1.02, 0, 0.95], 262); s.hold("marv", "sponge"); s.look("marv", [-1.6, 1.25, 0.8]);
        s.cut(spot([1.15, 1.6, 6.2], [-1.7, 1.05, 0.4], 34));
      },
      "When he's done he gets the phone": (s) => { s.switch("hose", 0, 0.3); s.switch("dirt", 0, 0.1); s.put("marv", "bay"); s.thing("sponge", null); s.off("you"); s.hold("marv", "phone"); s.look("marv", up(s.rootOf("marv").pos, 1)); s.feel("marv", "neutral", 1, 8); s.cut({ on: "one", who: "marv", size: "single", other: null }); },
    },
    do: {
      "exit marv": () => {}, "enter marv": () => {},
      "clip marv hug": (s) => {
        const you = s.rootOf("you").pos, me = s.rootOf("marv").pos, d = Math.hypot(me[0] - you[0], me[2] - you[2]) || 1;
        s.go("marv", [you[0] + ((me[0] - you[0]) / d) * 0.62, 0, you[2] + ((me[2] - you[2]) / d) * 0.62], { speed: 2.4, then: () => s.clip("marv", "hug", { dur: 2.4 }) });
      },
    },
  },
};

const NONE: SceneNotes = {};
/** The notes of a scene, if the place it was written for is there. */
export function notesFor(id: string, set?: StorySet): SceneNotes { return set?.instead ? NONE : NOTES[id] ?? NONE; }
export const NOTED = Object.keys(NOTES);
export const notesOf = (id: string): SceneNotes | undefined => NOTES[id];
export { drift, spot };
