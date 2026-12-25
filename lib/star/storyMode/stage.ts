/**
 * ONE PLACE OF THE STORY WITH ITS PEOPLE IN IT, played live. A cut scene is written before it plays; a story scene is
 * not (nobody knows what you will answer), so this turns the script's beats and [directions] into tracks as they come.
 *
 *   const p = new StoryPlace(scene, flags, w > h);  const dir = await createDirector(el, p.script, …);  p.join(dir);
 *   p.line({ … }, ahead);  p.choice();  p.do({ verb: "move", args: ["you", "touchline"] });
 *   p.tick(t, w, h);  dir.frameSeek(t);                     every frame
 *
 * Who does what:  the talk's rig (lib/star/life/talkRig.ts) plays faces, eyes, hands and weight · shots.ts films ·
 * blocking.ts says who stands where · cast.ts what they wear · notes.ts is the director's own work on single lines.
 * No React, no renderer: tests/star/storyStage.mts plays scenes on a stand-in for the director.
 */
import type { CastMember, ClipTrack, CutsceneScript, MoveTrack, PlaceTrack, PoseHold, PoseTrack, PropKind, PropSpec, PropTrack, ReachTrack, HandPose, Track, TurnTrack, Vec3 } from "../cutscene/types";
import { LOCATIONS, type LocationPreset } from "../cutscene/presets/locations";
import { STORY_OUT_SHOTS } from "../cutscene/presets/storyLocationsOut";
import { STORY_SCENE_SET, storyThing } from "../cutscene/storyIn/scenes";
import { TalkRig, type TalkCue } from "../life/talkRig";
import type { TalkPlace } from "../life/talkCamera";
import { feelingOf, reactionTo, type FaceName, type TalkFeel } from "../life/talkFeel";
import type { StoryScene } from "./types";
import { CLUB, castMember, wearOf } from "./cast";
import { blocking, lengthOf, restOf, wayOut, wayRound, type Stand } from "./blocking";
import { beside, far, setFor, sideOf, spotOf, step, towards, turn, wayTo, type Seat, type Spot, type StorySet } from "./marks";
import { StoryCamera, type Ask, type CamSpot } from "./shots";
import { notesFor, type SceneNotes, type Show } from "./notes";

export interface Dir { verb: string; args: string[] }
/** Something said (or a caption). */
export interface Spoken { id: string; who: string; text: string; face?: string; how?: string; narr: boolean }
/** What comes after a line: the silence the script asks for, who speaks next, whether your answers do. */
export interface Ahead { wait: number; who: string | null; asks: boolean }

const FAR = 1e7, OFF_Y = -50, RAD = Math.PI / 180;
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const words = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);
/** (the talk screen's own reading time: components/star/talk/talkText.ts readSeconds) */
const reading = (s: string) => Math.max(1.2, 0.35 + 0.28 * words(s));

/** How the script's things are drawn today, and how each is held: at his side, up where he can read it, in both hands. */
const THINGS: Record<string, Omit<PropSpec, "id"> & { up?: boolean; both?: boolean }> = {
  shirt: { kind: "shirt", color: CLUB.feathers.shirt, color2: CLUB.feathers.trim, number: 9, label: "ROOK", up: true },
  boots: { kind: "boots", color: "#7a5a34" }, boot: { kind: "boots", color: "#7a5a34" }, trainers: { kind: "boots", color: "#e9e7e1" }, ball: { kind: "ball" },
  phone: { kind: "phone", up: true }, bag: { kind: "bag", color: "#2b2f37" }, pen: { kind: "pen" }, clipboard: { kind: "clipboard", up: true },
  paper: { kind: "contract", up: true }, note: { kind: "contract", scale: 0.6, up: true }, drawing: { kind: "contract", up: true }, folder: { kind: "clipboard", color: "#3f6fae", up: true },
  notebook: { kind: "clipboard", scale: 0.62, color: "#5a3a26", up: true }, teamsheet: { kind: "clipboard", scale: 0.9, up: true }, cup: { kind: "mug", up: true }, flask: { kind: "mug", up: true },
};
/** What a word of the script is, here (6c's own things come in through this). */
export const thingFor = (word: string, scene = ""): (Omit<PropSpec, "id"> & { up?: boolean; both?: boolean }) | null => storyThing(scene, word) ?? THINGS[word] ?? null;

/** The script's movements: a clip of the body, how long, and what comes after it. */
const CLIPS: Record<string, { clip?: string; dur: number; pose?: PoseHold; speed?: number; from?: number }> = {
  "strike-left": { clip: "kick_l", dur: 2.3 }, hug: { clip: "hug", dur: 3 }, "shirt-off": { pose: "arms-up", dur: 1.5 }, "boots-off": { pose: "lean-in", dur: 2.4 },
  sign: { pose: "lean-in", dur: 2.6 }, "pass-off": { pose: "open-hands", dur: 1.8 }, tear: { pose: "lean-in", dur: 1.6 },
};

/** One person of the scene and the slots his moves are written into. */
interface Body {
  id: string; stand: Stand; at: PlaceTrack; move: MoveTrack; turn: TurnTrack; clips: ClipTrack[]; poses: PoseTrack[]; reach: ReachTrack[];
  /** On his way: the points still to come, when he gets there, and what he does then. */
  walk: { from: Vec3; way: Vec3[]; yaw: number | null; end: number; speed: number; gone: boolean; start: number } | null;
  things: string[]; seated: boolean;
}
interface Thing { id: string; spec: PropSpec; how: { up?: boolean }; lay: PropTrack; hold: PropTrack; put: PropTrack; by: string | null }

/** What of the director this needs (a test gives its own). */
export interface StageDirector extends TalkPlace { layout?(): { bounds?: { min: Vec3; max: Vec3 } } }
export interface PlaceTools {
  /** Where he is, from the timeline (window.__cutsceneDebug.rootAt). */
  rootAt?(id: string, t: number): { pos: Vec3; yaw: number };
  /** Where a thing is now. */
  thingAt?(id: string): Vec3 | null;
  /** The place's own switches (cutscene/storySetsOut.ts outsideControls). */
  controls?: { switches?: readonly string[]; set(name: string, to: number, seconds?: number): void; call(name: string, o?: unknown): void } | null;
}

export interface PlaceOptions { still?: boolean; flags?: Record<string, unknown>; /** Where everybody was when a match took the picture away. */ stands?: Map<string, Stand>; held?: [string, string][] }

export class StoryPlace implements Show {
  readonly script: CutsceneScript;
  readonly set: StorySet;
  readonly cam: StoryCamera;
  readonly rig: TalkRig;
  t = 0;
  tall = true;
  private readonly bodies = new Map<string, Body>();
  private readonly props = new Map<string, Thing>();
  private readonly notes: SceneNotes;
  private readonly loc: LocationPreset;
  private dir: StageDirector | null = null;
  private tools: PlaceTools = {};
  private due: { at: number; do: () => void }[] = [];
  private every: ((t: number, dt: number) => boolean | void)[] = [];
  private n = 0;
  private opened = false;
  // the camera's memory
  private last: { who: string; text: string; at: number } | null = null;
  private held: "line" | "free" = "free";
  private placeSeen = 0; private cuts = 0; private deep = 0; private spoken = 0;
  private noted = false;

  constructor(readonly scene: StoryScene, private readonly o: PlaceOptions = {}) {
    this.set = setFor(scene.place, scene.mood);
    this.loc = (LOCATIONS as Record<string, LocationPreset>)[this.set.location];
    this.notes = notesFor(scene.id, this.set);
    const L = this.set.location, stands = o.stands ?? blocking(scene, L, this.notes.start), side = this.notes.side ?? sideOf(L);
    const wear = { id: scene.id, chapter: scene.chapter, place: scene.place, flags: o.flags };
    const cast: CastMember[] = [], tracks: Track[] = [], ids = Array.from(stands.keys());
    this.rig = new TalkRig(ids.map((id) => { const s = stands.get(id)!; return { id, seated: !!s.seat, rest: restOn(s.seat), at: s.pos, yaw: s.yaw }; }), { seed: scene.id.length * 13 + scene.chapter });
    ids.forEach((id, i) => {
      const s = stands.get(id)!, m = castMember(id, wear, this.notes.wear?.[id]), root = FAR - 1000 + i * 10, mine = FAR + i * 1000;
      cast.push({ ...m, mark: this.floor(s), face: s.yaw });
      const b: Body = {
        id, stand: { ...s }, walk: null, things: [], seated: !!s.seat,
        at: { type: "place", actor: id, at: 0, to: this.floor(s), yaw: s.yaw },
        // (gait "none" until he walks: the director's own spacing of groups stays out of it)
        move: { type: "move", actor: id, at: root, dur: 0.01, path: [[0, 0, 0]], gait: "none" },
        turn: { type: "turn", actor: id, at: root + 1, to: 0, dur: 0.5 },
        clips: [0, 1].map((k): ClipTrack => ({ type: "clip", actor: id, at: mine + 15 + k, clip: "idle", dur: 0.01 })),
        poses: [0, 1, 2].map((k): PoseTrack => ({ type: "pose", actor: id, at: mine + 30 + k, dur: 0.01, pose: "stand" })),
        reach: [0, 1].map((k): ReachTrack => ({ type: "reach", actor: id, hand: k ? "L" : "R", at: mine + 50 + k, dur: 0.01, target: { point: [0, 1, 0] } })),
      };
      this.bodies.set(id, b);
      tracks.push(b.at, b.move, b.turn, ...b.clips, ...b.poses, ...b.reach);
    });
    // everything the scene shows or hands over
    const named = new Set<string>(this.notes.things ?? []);
    for (const x of scene.steps) if (x.t === "dir") { if (x.verb === "cam" && x.args[0] === "prop") named.add(x.args[1]); if (x.verb === "hold") named.add(x.args[1]); if (x.verb === "give") named.add(x.args[2]); }
    Array.from(named).forEach((word, i) => {
      const { up, both: _both, ...spec } = thingFor(word, scene.id) ?? { kind: null as unknown as PropKind };
      if (!spec.kind) return;
      const k = FAR + 900000 + i * 10, id = word, one: Thing = {
        id, spec: { id, ...spec }, how: { up }, by: null,
        lay: { type: "prop", prop: id, action: "place", at: k, to: [0, OFF_Y, 0] }, hold: { type: "prop", prop: id, action: "attach", at: k + 1, actor: ids[0], hand: "R" },
        put: { type: "prop", prop: id, action: "place", at: k + 2, to: [0, OFF_Y, 0] },
      };
      this.props.set(word, one);
      tracks.push(one.lay, one.hold, one.put);
    });
    this.cam = new StoryCamera(ids, { side, still: o.still, bounds: this.loc.bounds ?? null });
    this.cam.on = () => this.here();
    tracks.push(...this.rig.tracks, this.cam.track);
    this.script = {
      id: `story-${scene.id}`, title: scene.card || scene.id, duration: 7200,
      set: { location: L, mood: this.notes.mood ?? this.set.mood, options: { ...STORY_SCENE_SET[scene.id], ...this.notes.options } },
      cast, props: Array.from(this.props.values()).map((p) => p.spec), tracks, seed: 11 + scene.chapter,
    };
  }

  /** The director is there: from now on it can be asked where things are. */
  join(d: StageDirector, tools: PlaceTools = {}) {
    this.dir = d; this.tools = tools;
    for (const [who, word] of this.o.held ?? []) this.hold(who, word);
  }
  get location() { return this.set.location; }
  /** Everybody as he stands now, for a place built again after a match. */
  snapshot(): { stands: Map<string, Stand>; held: [string, string][] } {
    const stands = new Map<string, Stand>();
    this.bodies.forEach((b, id) => { this.land(b); stands.set(id, { ...b.stand }); });
    return { stands, held: Array.from(this.props.values()).filter((p) => p.by).map((p) => [p.by!, p.id]) };
  }

  // ── what happens ──

  /** The scene is about to be seen: how things already are, then the first shot. */
  open(set: Dir[], again = false) {
    const cam = set.filter((d) => d.verb === "cam").pop();
    for (const d of set) if (d.verb !== "cam") this.do(d);
    if (this.notes.open && !again) this.notes.open(this);
    else if (cam && cam.args[0] !== "wide") this.do(cam);
    else this.wide();
    this.opened = true;
    this.held = "free";
  }
  /** The picture is up. */
  begin(live: Dir[]) { this.notes.begin?.(this); for (const d of live) this.do(d); }

  line(l: Spoken | null, ahead: Ahead = { wait: 0, who: null, asks: false }) {
    const t = this.t;
    if (!l) { this.rig.cue({ n: ++this.n, kind: "tell", who: "", text: "", seconds: 1, feel: null }, t); this.silence(ahead); return; }
    this.noted = false;
    const secs = reading(l.text), note = this.noteFor(l.text);
    if (l.narr) this.rig.cue({ n: ++this.n, kind: "tell", who: "", text: l.text, seconds: secs, feel: null }, t);
    else {
      const f = feelingOf({ text: l.text, feel: (l.face as FaceName | undefined) ?? undefined, how: l.how === "shout" || l.how === "quiet" ? l.how : undefined, before: this.last?.text, seed: this.n });
      const heard = l.how === "phone" || l.how === "telly", cue: TalkCue = { n: ++this.n, kind: "say", who: heard ? `(${l.who})` : l.who, text: l.text, seconds: secs, feel: f, first: this.last?.who !== l.who };
      this.rig.cue(cue, t);
      this.hurry(l.who);
    }
    // (a note may leave the camera alone, or take it for this line)
    note?.(this);
    if (!this.noted) { if (l.narr) this.caption(l, ahead); else this.shoot(l, ahead); }
    if (this.held === "line") this.held = "free";
    if (!l.narr) { this.last = { who: l.who, text: l.text, at: t }; this.spoken++; }
  }
  choice() {
    this.rig.cue({ n: ++this.n, kind: "ask", who: "", text: "", seconds: 3, feel: null }, this.t);
    if (this.held === "line") return;
    const him = this.with("you"), on = this.cam.coming;
    if (!him || (on?.on === "one" && on.who === him) || (on?.on === "two" && on.who.includes(him))) return;
    this.cut({ on: "one", who: him, size: "over", other: "you" });
  }
  answered(o: { text: string; say?: string; face?: string; silent?: boolean }, to: string | null) {
    const him = to && this.bodies.has(to) ? to : this.with("you");
    if (!him) return;
    const f = o.silent ? null : reactionTo({ text: o.say ?? o.text, feel: undefined, seed: this.n } as Parameters<typeof reactionTo>[0]);
    if (f) this.after(0.3, () => this.rig.feel(him, f.face, f.amount * 0.8, this.t, 1.8));
  }

  /** One direction of the script. */
  do(d: Dir) {
    const [a, b, c] = d.args, own = this.notes.do?.[[d.verb, ...d.args].join(" ")];
    if (own) { own(this); if (d.verb === "cam") this.held = "line"; return; }
    switch (d.verb) {
      case "cam": this.camera(d.args); return;
      case "slow": this.cam.creep(1.14, 7); return;
      case "move": { const s = spotOf(this.location, b); if (s) this.go(a, b); return; }
      case "enter": {
        const body = this.bodies.get(a);
        if (!body) return;
        const s = spotOf(this.location, body.stand.mark) ?? { pos: body.stand.pos, yaw: body.stand.yaw }, door = wayOut(this.location, s.pos);
        if (body.stand.off) this.put(a, far(door, s.pos) > 6 ? step(s.pos, wayTo(s.pos, door), 4.5) : door, wayTo(door, s.pos));
        this.go(a, body.stand.mark || s.pos);
        return;
      }
      case "exit": {
        const body = this.bodies.get(a);
        if (!body || body.stand.off) return;
        const door = wayOut(this.location, this.rootOf(a).pos);
        this.go(a, door, { gone: true });
        return;
      }
      case "look": { const at = this.bodies.has(b) ? b : this.pointOf(b); if (at) this.look(a, at); return; }
      case "pose": this.stance(a, b); return;
      case "hold": this.hold(a, b); return;
      case "give": this.give(a, b, c); return;
      case "clip": this.clip(a, b); return;
    }
  }

  // ── every frame ──

  tick(t: number, w: number, h: number) {
    const dt = Math.max(0, t - this.t);
    this.t = t; this.tall = !(w > h);
    const now = this.due.filter((x) => x.at <= t);
    if (now.length) { this.due = this.due.filter((x) => x.at > t); now.forEach((x) => x.do()); }
    if (this.every.length) this.every = this.every.filter((f) => f(t, dt) !== false);
    this.bodies.forEach((b) => {
      if (b.walk && t >= b.walk.end + 0.02) this.land(b);
      // (a clip that is over gives its slot back, so what is under it shows)
      for (const c of b.clips) if (c.at < FAR / 2 && t > c.at + (c.dur ?? 1) + (c.blendOut ?? 0.3) + 0.05) c.at = FAR * 2;
    });
    if (!this.dir) return;
    this.rig.tick(t, this.dir);
    this.cam.tick(t, this.dir, w, h);
  }

  // ── people ──

  /** Who is here. */
  here(): string[] { return Array.from(this.bodies.values()).filter((b) => !b.stand.off).map((b) => b.id); }
  is(id: string): boolean { const b = this.bodies.get(id); return !!b && !b.stand.off; }
  private floor(s: Stand): Vec3 { return s.off ? [s.pos[0], OFF_Y, s.pos[2]] : s.seat === "ground" ? [s.pos[0], s.pos[1] - 0.36, s.pos[2]] : s.pos; }
  /** Where he is now. */
  rootOf(id: string): { pos: Vec3; yaw: number } {
    const b = this.bodies.get(id), r = this.tools.rootAt?.(id, this.t);
    if (!b) return { pos: [0, 0, 0], yaw: 0 };
    if (r && b.walk) return { pos: [r.pos[0], b.stand.pos[1], r.pos[2]], yaw: (r.yaw * 180) / Math.PI };
    return { pos: b.stand.pos, yaw: b.stand.yaw };
  }
  /** The one he talks to: who spoke last, else the nearest. */
  with(id: string): string | null {
    if (this.last && this.last.who !== id && this.is(this.last.who)) return this.last.who;
    const me = this.rootOf(id).pos;
    return this.here().filter((x) => x !== id).sort((a, b) => far(this.rootOf(a).pos, me) - far(this.rootOf(b).pos, me))[0] ?? null;
  }
  private pointOf(mark: string): Vec3 | null { const s = spotOf(this.location, mark); return s ? add(s.pos, [0, 1.3, 0]) : null; }
  look(id: string, at: string | Vec3 | null) { this.rig.look(id, at); }
  act(id: string, name: Parameters<TalkRig["act"]>[1], seconds?: number) { this.rig.act(id, name, this.t, seconds); }
  feel(id: string, face: FaceName, amount = 0.8, seconds = 2) { this.rig.feel(id, face, amount, this.t, seconds); }

  /** He is somewhere else at once (do it behind a cut). */
  put(id: string, to: string | Vec3, yaw?: number, seat?: Seat | null) {
    const b = this.bodies.get(id), s = typeof to === "string" ? spotOf(this.location, to) : { pos: to, yaw: yaw ?? b?.stand.yaw ?? 0 };
    if (!b || !s) return;
    b.walk = null;
    b.stand = { pos: [...s.pos] as Vec3, yaw: yaw ?? s.yaw, seat: seat === null ? undefined : seat ?? (s as Spot).seat, off: false, mark: typeof to === "string" ? to : b.stand.mark };
    this.write(b);
    this.sitting(b);
  }
  off(id: string) { const b = this.bodies.get(id); if (b) { b.walk = null; b.stand.off = true; this.write(b); } }
  private write(b: Body) { b.at.to = this.floor(b.stand); b.at.yaw = b.stand.yaw; b.move.at = FAR; b.move.gait = "none"; b.turn.at = FAR + 1; }
  private sitting(b: Body) {
    const on = !!b.stand.seat;
    if (on === b.seated) return;
    b.seated = on;
    this.rig.rest(b.id, restOn(b.stand.seat), { seated: on }, this.t);
  }
  /** He has arrived (or is told he has). */
  private land(b: Body) {
    const w = b.walk;
    if (!w) return;
    const yaw = w.yaw ?? (w.way.length > 1 ? wayTo(w.way[w.way.length - 2], w.way[w.way.length - 1]) : wayTo(w.from, w.way[0]));
    b.walk = null;
    b.stand.pos = w.way[w.way.length - 1]; b.stand.off = w.gone;
    // the last turn plays from where the walk left him
    const from = this.tools.rootAt?.(b.id, this.t)?.yaw;
    b.stand.yaw = yaw;
    b.at.to = this.floor(b.stand); b.at.yaw = from === undefined ? yaw : (from * 180) / Math.PI;
    b.move.at = FAR; b.move.gait = "none";
    b.turn.at = this.t; b.turn.to = yaw; b.turn.dur = Math.max(0.35, Math.abs(turn(yaw - (b.at.yaw as number))) / 200);
    this.sitting(b);
  }

  go(id: string, to: string | Vec3, o: { yaw?: number; speed?: number; gone?: boolean; near?: string; then?: () => void } = {}): number {
    const b = this.bodies.get(id);
    if (!b) return 0;
    const from = this.rootOf(id).pos, side = sideOf(this.location);
    let s: Spot | null = typeof to === "string" ? spotOf(this.location, to) : { pos: to, yaw: o.yaw ?? 0 };
    if (!s) return 0;
    const others = Array.from(this.bodies.values()).filter((x) => x !== b && !x.stand.off).map((x) => (x.walk ? x.walk.way[x.walk.way.length - 1] : x.stand.pos));
    if (!o.gone && others.some((p) => far(p, s!.pos) < 0.6)) s = beside(s, from, others, side);
    if (b.seated) { b.stand.seat = undefined; this.sitting(b); }
    const way = wayRound(this.location, from, s.pos), long = lengthOf(from, way);
    // at the end: turned to whoever he came to talk to
    const him = !o.gone && o.yaw === undefined ? this.here().filter((x) => x !== id && far(this.rootOf(x).pos, s!.pos) < 2.6)[0] : null;
    const yaw = o.gone ? null : o.yaw ?? (him ? towards(s.pos, this.rootOf(him).pos, s.yaw) : s.yaw);
    b.stand = { ...b.stand, off: false, mark: typeof to === "string" ? to : b.stand.mark, seat: s.seat };
    const speed = o.speed ?? (long > 7 ? 1.55 : 1.4), secs = Math.max(0.5, long / speed);
    this.walkOff(b, from, way, yaw, secs, speed, !!o.gone);
    // the one he comes to sees him come, and turns to him
    if (him) { this.look(him, id); const h = this.bodies.get(him)!; if (!h.walk && !h.seated) this.after(Math.max(0, secs - 0.9), () => this.face(him, towards(h.stand.pos, s!.pos, h.stand.yaw))); }
    if (o.then) this.after(secs + 0.05, o.then);
    return secs;
  }
  private walkOff(b: Body, from: Vec3, way: Vec3[], yaw: number | null, secs: number, speed: number, gone: boolean) {
    const now = this.rootOf(b.id);
    b.at.to = from; b.at.yaw = now.yaw;
    // (a hair's breadth: the director works a path out again only when it starts somewhere else)
    this.n++;
    Object.assign(b.move, { at: this.t, dur: secs, from: [from[0] + (this.n % 97) * 1e-6, from[1], from[2]] as Vec3, path: way, gait: speed > 2.4 ? "jog" : "walk", facing: "path", ease: 0.25 });
    b.turn.at = FAR + 1;
    b.walk = { from, way, yaw, end: this.t + secs, speed, gone, start: this.t };
  }
  /** He turns on the spot. */
  face(id: string, yaw: number, secs?: number) {
    const b = this.bodies.get(id);
    if (!b || b.walk) return;
    const off = Math.abs(turn(yaw - b.stand.yaw));
    b.at.to = this.floor(b.stand); b.at.yaw = b.stand.yaw; b.move.at = FAR; b.move.gait = "none";
    b.turn.at = this.t; b.turn.to = yaw; b.turn.dur = secs ?? Math.max(0.35, off / 170);
    b.stand.yaw = yaw;
  }
  /** Somebody speaks who is still on his way: the walk is shorter than it was (the cut to him hides it). */
  private hurry(who: string) {
    for (const id of [who, this.last?.who]) {
      const b = id ? this.bodies.get(id) : null;
      if (!b?.walk || b.walk.gone || b.walk.end - this.t < 2.6 || this.t - b.walk.start < 0.05) continue;
      const cut = restOf(b.walk.from, b.walk.way, 1.9 * b.walk.speed);
      this.walkOff(b, cut.from, cut.way, b.walk.yaw, 1.9, b.walk.speed, false);
      this.cam.cut(this.cam.coming ?? { on: "two", who: [b.id] });
    }
  }

  /** Sit, stand, lean, look down. */
  stance(id: string, how: string) {
    const b = this.bodies.get(id);
    if (!b) return;
    if (how === "sit" || how === "stand") {
      const sit = how === "sit";
      if (sit === b.seated) return;
      const s = sit ? spotOf(this.location, b.stand.mark) : null;
      b.stand.seat = sit ? s?.seat ?? "ground" : undefined;
      this.land(b); this.write(b); this.sitting(b);
      return;
    }
    const pose: PoseHold | null = how === "lean-back" ? "lean-back" : how === "head-down" ? "head-down" : how === "lean-in" ? "lean-in" : null;
    if (pose) this.pose(id, pose, 9);
  }
  pose(id: string, pose: PoseHold, secs: number, o: { amount?: number; in?: number; out?: number } = {}) {
    const b = this.bodies.get(id);
    if (!b) return;
    const p = b.poses.reduce((x, y) => (x.at >= FAR / 2 ? x : y.at >= FAR / 2 ? y : x.at <= y.at ? x : y));
    Object.assign(p, { at: this.t, dur: secs, pose, amount: o.amount ?? 1, blendIn: o.in ?? 0.45, blendOut: o.out ?? 0.6 });
  }
  /** A movement by the script's name, or a clip of the body by its own. */
  clip(id: string, name: string, o: { dur?: number; loop?: boolean; from?: number; speed?: number; in?: number; out?: number } = {}): number {
    const b = this.bodies.get(id), m = CLIPS[name] ?? { clip: name, dur: o.dur ?? 2 };
    if (!b) return 0;
    if (m.pose) this.pose(id, m.pose, m.dur);
    if (m.clip) {
      const c = b.clips.find((x) => x.at >= FAR / 2) ?? b.clips[0];
      Object.assign(c, { at: this.t, clip: m.clip, dur: o.dur ?? m.dur, loop: o.loop ?? false, from: o.from ?? m.from, speed: o.speed ?? m.speed, blendIn: o.in ?? 0.2, blendOut: o.out ?? 0.35 });
    }
    return o.dur ?? m.dur;
  }

  // ── things ──

  hold(who: string, word: string, hand: "L" | "R" = "R") {
    const p = this.props.get(word), b = this.bodies.get(who);
    if (!p || !b) return;
    if (p.by && p.by !== who) this.letGo(p.by, word);
    // (what a slot held before is written into the one under it, so a thing can change hands for ever)
    p.lay.at = FAR * 2; p.put.at = FAR * 2 + 2;
    Object.assign(p.hold, { at: this.t, actor: who, hand, dur: 0.16 });
    p.by = who;
    if (!b.things.includes(word)) b.things.push(word);
    if (p.how.up) this.raise(b, hand);
  }
  /** The hand comes up in front of him with what is in it. */
  private raise(b: Body, hand: "L" | "R") {
    const r = b.reach[hand === "L" ? 1 : 0], x = hand === "L" ? 1 : -1;
    Object.assign(r, { at: this.t, dur: 1e6, target: { actor: b.id, local: b.seated ? [0.11 * x, 1.02, 0.36] : [0.13 * x, 1.16, 0.33] }, blendIn: 0.45, blendOut: 0.4, grip: "grip" as HandPose, pole: [0.5 * x, -0.8, -0.2] as Vec3 });
  }
  private lower(b: Body) { for (const r of b.reach) if (r.at < FAR / 2) { r.dur = Math.max(0.01, this.t - r.at); } }
  private letGo(who: string, word: string) { const b = this.bodies.get(who); if (!b) return; b.things = b.things.filter((x) => x !== word); this.lower(b); }
  /** From one to the other: he holds it out, the other takes it. */
  give(from: string, to: string, word: string) {
    if (!this.props.has(word)) return;
    if (this.props.get(word)!.by !== from) this.hold(from, word);
    const a = this.bodies.get(from), b = this.bodies.get(to);
    if (!a || !b) return;
    const A = this.rootOf(from).pos, B = this.rootOf(to).pos, mid: Vec3 = [(A[0] + B[0]) / 2, 1.16 + Math.max(a.seated ? -0.16 : 0, b.seated ? -0.16 : 0), (A[2] + B[2]) / 2];
    const reach = (p: Body, dur: number) => Object.assign(p.reach[0], { at: this.t, dur, target: { point: far(this.rootOf(p.id).pos, mid) > 0.62 ? add(step([this.rootOf(p.id).pos[0], 0, this.rootOf(p.id).pos[2]], wayTo(this.rootOf(p.id).pos, mid), 0.6), [0, mid[1], 0]) : mid }, blendIn: 0.55, blendOut: 0.5, grip: "grip" as HandPose });
    this.look(from, to); this.look(to, from);
    reach(a, 1.5);
    this.after(0.55, () => reach(b, 1.0));
    this.after(1.2, () => { this.hold(to, word); if (!this.props.get(word)?.how.up) this.lower(b); });
  }
  /** Nobody has it: it lies there; null: it is gone. */
  thing(word: string, at: Vec3 | null, yaw = 0) {
    const p = this.props.get(word);
    if (!p) return;
    if (p.by) { this.letGo(p.by, word); p.by = null; }
    p.hold.at = FAR * 2 + 1; p.put.at = FAR * 2 + 2;
    if (!at) { p.lay.at = FAR * 2; return; }
    p.lay.at = Math.min(p.lay.at, this.t); p.lay.to = at; p.lay.yaw = yaw;
  }
  private thingAt(word: string): Vec3 | null {
    const p = this.props.get(word);
    if (!p || (p.lay.at > this.t && !p.by)) return null;
    return this.tools.thingAt?.(word) ?? (p.by ? this.dir?.partAt(p.by, "hand.R") ?? null : (p.lay.to as Vec3));
  }

  // ── time ──

  after(seconds: number, f: () => void) { this.due.push({ at: this.t + seconds, do: f }); }
  always(f: (t: number, dt: number) => boolean | void) { this.every.push(f); }
  /** A switch of the place, or something it does once (the fence rattles). */
  switch(name: string, to: number, seconds?: number) { try { this.tools.controls?.set(name, to, seconds); } catch { /* the place has no such switch */ } }
  call(name: string, o?: unknown) { try { this.tools.controls?.call(name, o); } catch { /* nor such a thing */ } }

  // ── the camera ──

  /** A shot by a note: the automatic camera leaves this line alone. */
  cut(ask: Ask, o: { push?: number; secs?: number } = {}) {
    this.noted = true;
    this.cam.cut(ask, o);
    this.cuts++;
    if (ask.on === "spot" || ask.on === "two") { this.placeSeen = this.t; this.cuts = 0; }
  }
  /** Leave the picture as it is for this line. */
  stay() { this.noted = true; }
  /** The place with people in it: how every scene opens, and what it comes back to. */
  wide(o: { push?: number; secs?: number } = {}) { this.cut({ on: "spot", from: this.wideSpot() }, { push: o.push ?? 1.06, secs: o.secs ?? 12 }); }
  wideSpot(): CamSpot {
    const n = this.notes.wide, e = this.loc.establish;
    if (n) return this.tall ? n.tall : n.wide ?? n.tall;
    return { pos: e.pos as Vec3, look: e.look as Vec3, lens: e.lens ?? 28 };
  }
  private shotOf(name: string): CamSpot | null { return (STORY_OUT_SHOTS as Record<string, Record<string, CamSpot> | undefined>)[this.location]?.[name] ?? null; }

  /** [cam …] */
  private camera(args: string[]) {
    const [a, b, c] = args, is = (x?: string) => !!x && this.bodies.has(x);
    const ask = ((): Ask | null => {
      if (a === "wide") {
        const s = b ? this.shotOf(b) : null, at = b ? this.pointOf(b) : null;
        if (s) return { on: "spot", from: s };
        if (at) { const you = this.is("you") ? this.rootOf("you").pos : at, back = wayTo(at, you), p = step(you, back, 2.2); return { on: "spot", from: { pos: [p[0], p[1] + 1.7, p[2]], look: at, lens: 34 } }; }
        return { on: "spot", from: this.wideSpot() };
      }
      if (a === "prop") {
        const s = this.shotOf(b), at = () => this.thingAt(b);
        if (s) return { on: "spot", from: s };
        if (at()) return { on: "thing", at };
        return null;
      }
      if (a === "pov") { const at = b ? this.pointOf(b) : null; return { on: "eyes", who: "you", at: () => at ?? this.eyesAhead("you") }; }
      if (a === "close" && is(b)) return { on: "one", who: b, size: "close" };
      if (a === "hands" && is(b)) return { on: "hands", who: b };
      if (a === "two") return { on: "two", who: [b, c].filter(is) };
      if (a === "over" && is(b)) return is(c) ? { on: "one", who: c, size: "over", other: b } : { on: "walk", who: b, from: "behind" };
      if (is(a) && b === "boots") return { on: "feet", who: a };
      if (is(a)) return this.bodies.get(a)!.walk ? { on: "walk", who: a, from: "front" } : { on: "one", who: a, size: "single" };
      return null;
    })();
    if (!ask) return;
    this.cut(ask);
    this.held = "line";
  }
  private eyesAhead(id: string): Vec3 { const r = this.rootOf(id); return add(step(r.pos, r.yaw, 12), [0, 2.2, 0]); }

  private noteFor(text: string): ((s: Show) => void) | null {
    const on = this.notes.on;
    if (!on) return null;
    const k = Object.keys(on).find((x) => text.startsWith(x));
    return k ? on[k] : null;
  }
  /** Is he in the picture now, with his face to us? */
  private seen(id: string): boolean { const s = this.cam.sees(id); return !!s && s.face > 0.05; }

  /** Which shot for this line? */
  private shoot(l: Spoken, ahead: Ahead) {
    if (this.held === "line") return;
    const X = l.who, t = this.t, on = this.cam.coming, up = t - this.cam.since, n = words(l.text);
    if (!this.is(X)) {
      // only a voice: stay on the one who hears it
      const you = this.is("you") ? "you" : this.here()[0];
      if (you && !(on?.on === "one" && on.who === you)) this.cut({ on: "one", who: you, size: "single", other: null });
      return;
    }
    const other = this.with(X), short = n <= 5, walking = this.bodies.get(X)!.walk;
    if (walking && walking.end - t > 1) { if (!(on?.on === "walk" && on.who === X)) this.cut(other ? { on: "two", who: [X, other] } : { on: "walk", who: X, from: "front" }); return; }
    // both in the picture and the words are quick: a film stays on the two of them
    if (on?.on === "two" && on.who.includes(X) && this.seen(X) && up < 9 && (short || up < 1.6)) return;
    if (on?.on === "one" && on.who === X) { if (up > 6 && on.size === "over" && !short) this.cam.creep(1.1, 6); return; }
    if (!other) { this.cut({ on: "one", who: X, size: "single", other: null }); return; }
    // the place comes back now and then: never more than five shots of faces in a row
    if (this.cuts >= 5 || t - this.placeSeen > 16 || (short && ahead.who === other && this.cuts >= 1 && up < 2.4)) { this.cut({ on: "two", who: [X, other] }); return; }
    if (this.spoken === 0 && !this.scene.steps.some((s) => s.t === "choice" && this.spoken > 2)) { this.cut({ on: "two", who: [X, other] }); return; }
    this.deep++;
    this.cut({ on: "one", who: X, size: this.deep > 4 && !short ? "single" : "over", other });
  }
  /** Nobody speaks: words over a picture. */
  private caption(l: Spoken, _ahead: Ahead) {
    if (this.held === "line" || !this.opened) return;
    const about = this.here().find((id) => id !== "you" && new RegExp(`\\b${id === "dad" ? "(Dad|Your dad)" : id}\\b`, "i").test(l.text));
    const up = this.t - this.cam.since, on = this.cam.coming;
    if (on?.on === "spot" && up < 9) return;
    if (this.cuts >= 3 || this.t - this.placeSeen > 12) { this.wide(); return; }
    if (about && !(on?.on === "one" && on.who === about) && !(on?.on === "two" && on.who.includes(about))) this.cut({ on: "one", who: about, size: "over", other: this.with(about) });
  }
  /** [wait]: the silence is the acting. The camera goes to whoever it landed on, and stays. */
  private silence(ahead: Ahead) {
    if (this.held === "line" || ahead.wait < 1.1 || !this.last) return;
    const said = this.last.who, to = ahead.who && ahead.who !== said && this.is(ahead.who) ? ahead.who : this.is(said) ? this.with(said) : "you", on = this.cam.coming;
    if (!to || !this.is(to) || (on?.on === "one" && on.who === to)) { this.cam.creep(1.06, 3); return; }
    this.after(0.22, () => { if (this.held !== "line") this.cut({ on: "one", who: to, size: "single" }); });
  }
}

/** The clip a body rests on. */
function restOn(seat?: Seat): string { return seat ? "sit-listen" : "idle"; }
export { RAD, wearOf };
