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
import type { CastMember, ClipTrack, CutsceneScript, MoveTrack, PlaceTrack, PoseHold, PoseTrack, PropTrack, ReachTrack, HandPose, Track, TurnTrack, Vec3 } from "../cutscene/types";
import { LOCATIONS, type LocationPreset } from "../cutscene/presets/locations";
import { STORY_OUT_SHOTS } from "../cutscene/presets/storyLocationsOut";
import { STORY_SCENE_SET } from "../cutscene/storyIn/scenes";
import { TalkRig, type TalkCue } from "../life/talkRig";
import type { TalkPlace } from "../life/talkCamera";
import { feelingOf, reactionTo, type FaceName, type TalkFeel } from "../life/talkFeel";
import type { StoryScene } from "./types";
import { castMember, easy } from "./cast";
import { blocking, lengthOf, restOf, wayOut, wayRound, type Stand } from "./blocking";
import { beside, far, setFor, sideOf, spotOf, step, towards, turn, wayTo, type Seat, type Spot, type StorySet } from "./marks";
import { clearOf, inTheWay, type Flat, type Room } from "./room";
import { StoryCamera, fovOf, type Ask, type CamSpot } from "./shots";
import { headAt } from "../life/talkHeads";
import { closeShot, holdTracks, STORY_PROPS, type HoldHow } from "../cutscene/storyProps";
import { thingIn, type ThingHere } from "./things";
import { notesFor, type SceneNotes, type Show } from "./notes";

export interface Dir { verb: string; args: string[] }
/** Something said (or a caption). */
export interface Spoken { id: string; who: string; text: string; face?: string; how?: string; narr: boolean }
/** What comes after a line: the silence the script asks for, who speaks next, whether your answers do. */
export interface Ahead { wait: number; who: string | null; asks: boolean }

const FAR = 1e7, OFF_Y = -50;
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const words = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);
/** (the talk screen's own reading time: components/star/talk/talkText.ts readSeconds) */
const reading = (s: string) => Math.max(1.2, 0.35 + 0.28 * words(s));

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
  /** The camera is his eyes: he is not drawn. */
  hid?: boolean;
  /** What he wears now (0: what he came in), and where each of his other outfits waits (the cast id). */
  on: number; spare: Map<number, string>;
}
interface Thing { id: string; is: ThingHere; lay: PropTrack; hold: PropTrack; put: PropTrack; by: string | null; yaw: number }

/** What of the director this needs (a test gives its own). */
export interface StageDirector extends TalkPlace { layout?(): { bounds?: { min: Vec3; max: Vec3 } } }
export interface PlaceTools {
  /** Where he is, from the timeline (window.__cutsceneDebug.rootAt). */
  rootAt?(id: string, t: number): { pos: Vec3; yaw: number };
  /** Where a thing is now. */
  thingAt?(id: string): Vec3 | null;
  /** The place's own switches (cutscene/storySetsOut.ts outsideControls). */
  controls?: { switches?: readonly string[]; set(name: string, to: number, seconds?: number): void; call(name: string, o?: unknown): void } | null;
  /** These two members of the cast change bodies: the first is the one that is seen. */
  swap?(seen: string, spare: string): void;
  /** Somebody walks: his steps are heard. */
  steps?(w: { secs: number; speed: number; gone: boolean }): void;
}

export interface PlaceOptions { still?: boolean; flags?: Record<string, unknown>; /** Where everybody was, what he held and wore, when a match took the picture away. */ stands?: Map<string, Stand>; held?: [string, string][]; worn?: Map<string, number> }

/** How each of them stands about while somebody else talks, the likeliest first (never the way the one next to him stands). Jamie has none: his arms hang. */
const HABITS: Record<string, readonly PoseHold[]> = {
  marv: ["hands-on-hips", "fold-arms"], dad: ["hands-behind", "hands-on-hips"], mum: ["hands-on-hips", "fold-arms"], cass: ["fold-arms", "hands-on-hips"],
  len: ["hands-behind", "hands-on-hips"], vic: ["hands-behind", "hands-on-hips"], ellis: ["fold-arms", "hands-behind"], garrity: ["hands-on-hips", "hands-behind"],
  nicky: ["fold-arms", "hands-on-hips"], clive: ["hands-behind"], tull: ["hands-behind", "hands-on-hips"], keith: ["fold-arms", "hands-on-hips"], baz: ["hands-on-hips", "fold-arms"],
  ref: ["hands-on-hips", "hands-behind"], steward: ["hands-behind", "fold-arms"],
};

export class StoryPlace implements Show {
  readonly script: CutsceneScript;
  readonly set: StorySet;
  readonly cam: StoryCamera;
  readonly rig: TalkRig;
  t = 0;
  tall = true;
  private aspect = 390 / 844;
  private readonly bodies = new Map<string, Body>();
  private readonly props = new Map<string, Thing>();
  private readonly notes: SceneNotes;
  private readonly loc: LocationPreset;
  private dir: StageDirector | null = null;
  private tools: PlaceTools = {};
  private due: { at: number; do: () => void }[] = [];
  private every: ((t: number, dt: number) => boolean | void)[] = [];
  /** What everybody is looking at, as far as we told them. */
  private readonly eyes = new Map<string, string | Vec3 | null>();
  private n = 0;
  private opened = false;
  // the camera's memory
  private last: { who: string; text: string; at: number } | null = null;
  private held: "line" | "free" = "free";
  private placeSeen = 0; private cuts = 0; private deep = 0; private spoken = 0;
  private noted = false;
  /** The cut for which the people who run about were last put out of the way. */
  private roomAt = -1;

  constructor(readonly scene: StoryScene, private readonly o: PlaceOptions = {}) {
    this.set = setFor(scene.place, scene.mood);
    this.loc = (LOCATIONS as Record<string, LocationPreset>)[this.set.location];
    this.notes = notesFor(scene.id, this.set);
    const L = this.set.location, stands = o.stands ?? blocking(scene, L, this.notes.start), side = this.notes.side ?? sideOf(L);
    const wear = { id: scene.id, chapter: scene.chapter, place: scene.place, flags: o.flags };
    const cast: CastMember[] = [], spares: CastMember[] = [], tracks: Track[] = [], ids = Array.from(stands.keys());
    this.rig = new TalkRig(ids.map((id) => { const s = stands.get(id)!; return { id, seated: !!s.seat, rest: restOn(s.seat), at: s.pos, yaw: s.yaw, habit: HABITS[id] }; }), { seed: scene.id.length * 13 + scene.chapter });
    ids.forEach((id, i) => {
      const s = stands.get(id)!, on = o.worn?.get(id) ?? 0, clothes = (n: number) => castMember(id, wear, { ...this.notes.wear?.[id], ...(n ? this.notes.change?.[id]?.[n - 1] : null) }), root = FAR - 1000 + i * 10, mine = FAR + i * 1000;
      cast.push({ ...clothes(on), mark: this.floor(s), face: s.yaw });
      // (his other clothes: the same man again, under the ground, until he changes)
      const spare = new Map<number, string>();
      (this.notes.change?.[id] ?? []).forEach((_, k) => { if (k + 1 <= on) return; spare.set(k + 1, `${id}~${k + 1}`); spares.push({ ...clothes(k + 1), id: `${id}~${k + 1}`, mark: [s.pos[0], OFF_Y, s.pos[2]], face: s.yaw }); });
      const b: Body = {
        id, stand: { ...s }, walk: null, things: [], seated: !!s.seat, on, spare,
        at: { type: "place", actor: id, at: 0, to: this.floor(s), yaw: s.yaw },
        // (the turn comes before the walk in his list: the timeline stops reading at the first of them that has not begun)
        turn: { type: "turn", actor: id, at: root, to: 0, dur: 0.5 },
        // (gait "none" until he walks: the director's own spacing of groups stays out of it)
        move: { type: "move", actor: id, at: root + 1, dur: 0.01, path: [[0, 0, 0]], gait: "none" },
        clips: [0, 1].map((k): ClipTrack => ({ type: "clip", actor: id, at: mine + 15 + k, clip: "idle", dur: 0.01 })),
        poses: [0, 1, 2].map((k): PoseTrack => ({ type: "pose", actor: id, at: mine + 30 + k, dur: 0.01, pose: "stand" })),
        reach: [0, 1].map((k): ReachTrack => ({ type: "reach", actor: id, hand: k ? "L" : "R", at: mine + 50 + k, dur: 0.01, target: { point: [0, 1, 0] } })),
      };
      this.bodies.set(id, b);
      tracks.push(b.at, b.turn, b.move, ...b.clips, ...b.poses, ...b.reach);
    });
    // everything the scene shows or hands over
    const named = new Set<string>(this.notes.things ?? []);
    for (const x of scene.steps) if (x.t === "dir") { if (x.verb === "cam" && x.args[0] === "prop") named.add(x.args[1]); if (x.verb === "hold") named.add(x.args[1]); if (x.verb === "give") named.add(x.args[2]); }
    Array.from(named).forEach((word, i) => {
      const what = thingIn(word, scene.id, o.flags);
      if (!what) return;
      const k = FAR + 900000 + i * 10, id = word, one: Thing = {
        id, is: what, by: null, yaw: 0,
        lay: { type: "prop", prop: id, action: "place", at: k, to: [0, OFF_Y, 0] }, hold: { type: "prop", prop: id, action: "attach", at: k + 1, actor: ids[0], hand: "R" },
        put: { type: "prop", prop: id, action: "place", at: k + 2, to: [0, OFF_Y, 0] },
      };
      this.props.set(word, one);
      tracks.push(one.lay, one.hold, one.put);
    });
    this.cam = new StoryCamera(ids, { side, still: o.still, outside: !this.loc.indoor, bounds: this.loc.bounds ?? null });
    this.cam.on = () => this.here();
    this.cam.goal = (id) => { const b = this.bodies.get(id), w = b?.walk; if (b && !w && this.t - (this.placed.get(id) ?? -9) < 0.3) return { pos: b.stand.pos, yaw: b.stand.yaw }; return w && !w.gone ? { pos: w.way[w.way.length - 1], yaw: w.yaw ?? wayTo(w.way[w.way.length - 2] ?? w.from, w.way[w.way.length - 1]) } : null; };
    this.cam.gaze = (id) => this.eyes.get(id) ?? null;
    tracks.push(...this.rig.tracks, this.cam.track);
    this.script = {
      id: `story-${scene.id}`, title: scene.card || scene.id, duration: 7200,
      set: { location: L, mood: this.notes.mood ?? this.set.mood, options: { ...STORY_SCENE_SET[scene.id], ...this.notes.options } },
      cast: [...cast, ...spares], props: Array.from(this.props.values()).map((p) => p.is.spec), tracks, seed: 11 + scene.chapter,
    };
  }

  /** The director is there: from now on it can be asked where things are. */
  join(d: StageDirector, tools: PlaceTools = {}) {
    this.dir = d; this.tools = tools;
    for (const [who, word] of this.o.held ?? []) this.hold(who, word);
  }
  get location() { return this.set.location; }
  /** Everybody as he stands now, for a place built again after a match. */
  snapshot(): Required<Pick<PlaceOptions, "stands" | "held" | "worn">> {
    const stands = new Map<string, Stand>(), worn = new Map<string, number>();
    this.bodies.forEach((b, id) => { this.land(b); stands.set(id, { ...b.stand }); worn.set(id, b.on); });
    return { stands, worn, held: Array.from(this.props.values()).filter((p) => p.by).map((p) => [p.by!, p.id]) };
  }

  // ── what happens ──

  /** The scene is about to be seen: how things already are, then the first shot. */
  open(set: Dir[], again = false) {
    const cam = set.filter((d) => d.verb === "cam").pop();
    for (const d of set) if (d.verb !== "cam") this.do(d);
    if (again && this.notes.back) this.notes.back(this);
    else if (this.notes.open && !again) this.notes.open(this);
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
      if (!l.face) Object.assign(f, easy(l.who, this.scene.id, f.face, f.amount));
      const heard = l.how === "phone" || l.how === "telly", cue: TalkCue = { n: ++this.n, kind: "say", who: heard ? `(${l.who})` : l.who, text: l.text, seconds: secs, feel: f, first: this.last?.who !== l.who };
      this.rig.cue(cue, t);
      const to = this.is(l.who) ? this.with(l.who) : null;
      if (to) { this.eyes.set(l.who, to); this.eyes.set(to, l.who); }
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
    if (own) { this.noted = false; own(this); if (d.verb === "cam" || this.noted) this.held = "line"; return; }
    switch (d.verb) {
      case "cam": this.camera(d.args); return;
      case "slow": this.cam.creep(1.14, 7); return;
      case "move": { const s = spotOf(this.location, b); if (s) this.go(a, b); return; }
      case "enter": {
        const body = this.bodies.get(a);
        if (!body) return;
        const s = spotOf(this.location, body.stand.mark) ?? { pos: body.stand.pos, yaw: body.stand.yaw }, door = wayOut(this.location, s.pos);
        if (body.stand.off) this.put(a, far(door, s.pos) > 6 ? step(s.pos, wayTo(s.pos, door), 4.5) : door, wayTo(door, s.pos));
        // (somebody stands there by now: next to them)
        const others = this.here().filter((x) => x !== a).map((x) => this.rootOf(x).pos);
        if (others.some((p) => far(p, s.pos) < 0.6)) this.go(a, beside(s as Spot, null, others, sideOf(this.location)).pos, { yaw: s.yaw });
        else this.go(a, body.stand.mark || s.pos);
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
    this.t = t; this.tall = !(w > h); this.aspect = w / Math.max(1, h);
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
    this.throughHisEyes();
    if (this.cam.since !== this.roomAt) { this.roomAt = this.cam.since; this.makeRoom(); }
  }

  /** What he sees: his own head and shirt are not in it. He is back with the next cut. */
  private unseen: string | null = null;
  private throughHisEyes() {
    const a = this.cam.ask, who = a?.on === "eyes" ? a.who : null;
    if (who === this.unseen) return;
    for (const [id, gone] of [[this.unseen, false], [who, true]] as const) { const b = id ? this.bodies.get(id) : null; if (b && !b.stand.off) { b.hid = gone; this.write(b); } }
    this.unseen = who;
  }

  /** On a cut: whoever plays or runs about in this place is clear of the picture and of the people in it (room.ts). */
  private makeRoom() {
    const L = this.cam.line;
    if (!L || !this.tools.controls) return;
    const flat = (p: Vec3): Flat => [p[0], p[2]], people: Flat[] = [], lines: Room["lines"] = [{ eye: flat(L.eye), at: L.at && flat(L.at) }], ask = this.cam.ask;
    for (const id of this.here()) {
      const from = this.rootOf(id).pos, w = this.bodies.get(id)!.walk;
      people.push(flat(from));
      // (who walks keeps his whole way, and a camera that goes with him keeps its own)
      let a = from;
      for (const b of w?.way ?? []) { const n = Math.ceil(far(a, b) / 1.2); for (let k = 1; k <= n; k++) people.push([a[0] + ((b[0] - a[0]) * k) / n, a[2] + ((b[2] - a[2]) * k) / n]); a = b; }
      if (w && ask?.on === "walk" && ask.who === id) for (const k of [0.33, 0.66, 1]) { const go = (p: Vec3): Flat => [p[0] + (a[0] - from[0]) * k, p[2] + (a[2] - from[2]) * k]; lines.push({ eye: go(L.eye), at: L.at && go(L.at) }); }
    }
    const room: Room = { lines, people };
    this.call("room", { move: (loop: Flat[], was: Flat | null, fixed?: boolean) => fixed ? (inTheWay(loop, room) ? null : [0, 0]) : clearOf(loop, room, [-14.4, -30.4, 26, -1.5], was) });
  }

  // ── people ──

  /** Who is here. */
  here(): string[] { return Array.from(this.bodies.values()).filter((b) => !b.stand.off).map((b) => b.id); }
  voiceAt(id: string): Vec3 | null { return this.notes.voice?.[id] ?? null; }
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
    const stays = (x: string) => this.is(x) && !this.bodies.get(x)!.walk?.gone;
    if (this.last && this.last.who !== id && stays(this.last.who)) return this.last.who;
    const me = this.rootOf(id).pos;
    return this.here().filter((x) => x !== id && stays(x)).sort((a, b) => far(this.rootOf(a).pos, me) - far(this.rootOf(b).pos, me))[0] ?? null;
  }
  private pointOf(mark: string): Vec3 | null { const s = spotOf(this.location, mark); return s ? add(s.pos, [0, 1.3, 0]) : null; }
  look(id: string, at: string | Vec3 | null) { this.eyes.set(id, at); this.rig.look(id, at); }
  act(id: string, name: Parameters<TalkRig["act"]>[1], seconds?: number) { this.rig.act(id, name, this.t, seconds); }
  feel(id: string, face: FaceName, amount = 0.8, seconds = 2) { this.rig.feel(id, face, amount, this.t, seconds); }

  /** He is somewhere else at once (do it behind a cut). */
  /** When somebody was last put somewhere behind a cut: the shot of that cut is framed on where he is now, not where he was. */
  private readonly placed = new Map<string, number>();
  put(id: string, to: string | Vec3, yaw?: number, seat?: Seat | null) {
    const b = this.bodies.get(id), s = typeof to === "string" ? spotOf(this.location, to) : { pos: to, yaw: yaw ?? b?.stand.yaw ?? 0 };
    if (!b || !s) return;
    b.walk = null; this.placed.set(id, this.t);
    b.stand = { pos: [...s.pos] as Vec3, yaw: yaw ?? s.yaw, seat: seat === null ? undefined : seat ?? (s as Spot).seat, off: false, mark: typeof to === "string" ? to : b.stand.mark };
    this.write(b);
    this.sitting(b);
  }
  off(id: string) { const b = this.bodies.get(id); if (b) { b.walk = null; b.stand.off = true; this.write(b); } }
  /** Other clothes from this frame on: the body that wears them takes his place, his own waits under the ground. */
  change(id: string, n: number) {
    const b = this.bodies.get(id), spare = b?.spare.get(n);
    if (!b || !spare) return;
    this.tools.swap?.(id, spare);
    b.spare.delete(n); b.spare.set(b.on, spare); b.on = n;
  }
  private write(b: Body) { b.at.to = this.floor(b.hid ? { ...b.stand, off: true } : b.stand); b.at.yaw = b.stand.yaw; b.move.at = FAR; b.move.gait = "none"; b.turn.at = FAR + 1; }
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
    const way = wayRound(this.location, from, s.pos, undefined, others), long = lengthOf(from, way);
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
    this.rig.loose(b.id, this.t);
    const now = this.rootOf(b.id);
    b.at.to = from; b.at.yaw = now.yaw;
    // (a hair's breadth: the director works a path out again only when it starts somewhere else)
    this.n++;
    Object.assign(b.move, { at: this.t, dur: secs, from: [from[0] + (this.n % 97) * 1e-6, from[1], from[2]] as Vec3, path: way, gait: speed > 2.4 ? "jog" : "walk", facing: "path", ease: 0.25 });
    Object.assign(b.turn, { at: 0, to: now.yaw, dur: 0.01 });
    if (!b.walk) this.tools.steps?.({ secs, speed, gone });
    b.walk = { from, way, yaw, end: this.t + secs, speed, gone, start: this.t };
  }
  /** He turns on the spot. */
  face(id: string, yaw: number, secs?: number) {
    const b = this.bodies.get(id);
    if (!b || b.walk) return;
    const off = Math.abs(turn(yaw - b.stand.yaw));
    b.at.to = this.floor(b.stand); b.at.yaw = b.stand.yaw; b.move.at = FAR; b.move.gait = "none";
    b.turn.at = this.t; b.turn.to = yaw; b.turn.dur = secs ?? Math.max(0.35, off / 170);
    b.stand.yaw = yaw; this.placed.set(id, this.t); // (a cut made now is right for when he has turned)
  }
  /** Somebody speaks who is still on his way: the walk is shorter than it was (the cut to him hides it). */
  private hurry(who: string) {
    for (const id of [who, this.last?.who]) {
      const b = id ? this.bodies.get(id) : null;
      if (!b?.walk || b.walk.gone || b.walk.end - this.t < 1.7 || this.t - b.walk.start < 0.05) continue;
      const cut = restOf(b.walk.from, b.walk.way, 1.2 * b.walk.speed);
      this.walkOff(b, cut.from, cut.way, b.walk.yaw, 1.2, b.walk.speed, false);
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

  /** It is his: in his hand the way such a thing is held (cutscene/storyProps.ts holdTracks). */
  hold(who: string, word: string, hand: "L" | "R" = "R", how?: HoldHow) {
    const p = this.props.get(word), b = this.bodies.get(who);
    if (!p || !b) return;
    if (p.by && p.by !== who) this.letGo(p.by, word);
    // (what a slot held before is written into the one under it, so a thing can change hands for ever)
    p.lay.at = FAR * 2; p.put.at = FAR * 2 + 2;
    p.by = who;
    if (!b.things.includes(word)) b.things.push(word);
    this.rig.full(who, true, this.t);
    for (const x of holdTracks(who, word, how ?? p.is.hold, this.t, 1e6, { seated: b.seated, hand, span: p.is.span })) {
      if (x.type === "prop") Object.assign(p.hold, { at: this.t, actor: who, hand, dur: x.dur ?? 0.16 });
      else if (x.type === "reach") {
        // (a telephone goes where his ear is now, however he sits)
        const ear = (how ?? p.is.hold) === "ear" && this.dir ? headAt(this.dir, who) : null;
        if (ear) {
          const r = this.rootOf(who), [dx, dz] = [ear.mid[0] - r.pos[0], ear.mid[2] - r.pos[2]], c = Math.cos((r.yaw * Math.PI) / 180), n = Math.sin((r.yaw * Math.PI) / 180), k = hand === "R" ? -1 : 1;
          this.arm(b, x.hand, { ...x, target: { actor: who, local: [dx * c - dz * n + 0.115 * k, ear.mid[1] - r.pos[1] - 0.05, dx * n + dz * c + 0.05] } });
        } else this.arm(b, x.hand, x);
      }
    }
  }
  /** One arm's place in the tracks, written new. */
  private arm(b: Body, hand: "L" | "R", x: Partial<ReachTrack>) {
    Object.assign(b.reach[hand === "L" ? 1 : 0], { along: undefined, palm: undefined, grip: undefined, toolGrip: undefined, pole: undefined, blendIn: 0.45, blendOut: 0.4 }, x, { at: this.t, actor: b.id, hand });
  }
  private lower(b: Body) { for (const r of b.reach) if (r.at < FAR / 2) { r.dur = Math.max(0.01, this.t - r.at); } }
  private letGo(who: string, word: string) { const b = this.bodies.get(who); if (!b) return; b.things = b.things.filter((x) => x !== word); this.rig.full(who, b.things.length > 0, this.t); this.lower(b); }
  /** Where the hands of two people meet: half way, at the height both can reach (one may sit on the ground). */
  private between(a: Body, b: Body): Vec3 {
    const A = this.rootOf(a.id).pos, B = this.rootOf(b.id).pos, high = (x: Body) => (x.stand.seat === "ground" ? 0.66 : x.seated ? 1 : 1.16);
    return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + (high(a) + high(b)) / 2, (A[2] + B[2]) / 2];
  }
  /** They shake on it. */
  shake(a: string, b: string, secs = 1.7) {
    const x = this.bodies.get(a), y = this.bodies.get(b);
    if (!x || !y) return;
    const mid = this.between(x, y);
    this.look(a, b); this.look(b, a);
    for (const m of [x, y]) {
      const R = this.rootOf(m.id).pos, at = far(R, mid) > 0.6 ? add(step([R[0], 0, R[2]], wayTo(R, mid), 0.58), [0, mid[1], 0]) : mid;
      this.arm(m, "R", { dur: secs, target: { point: at }, grip: "shake", pump: [0.025, 2.2], blendIn: 0.35, blendOut: 0.45 });
    }
  }
  /** From one to the other: he holds it out, the other takes it. */
  give(from: string, to: string, word: string) {
    const p = this.props.get(word), a = this.bodies.get(from), b = this.bodies.get(to);
    if (!p || !a || !b) return;
    const mid = this.between(a, b);
    this.look(from, to); this.look(to, from);
    this.hold(from, word, "R", "out");
    // (the other's hand comes to meet it: no further than an arm)
    this.after(0.55, () => {
      const R = this.rootOf(to).pos, at = far(R, mid) > 0.62 ? add(step([R[0], 0, R[2]], wayTo(R, mid), 0.6), [0, mid[1], 0]) : mid;
      this.arm(b, "R", { dur: 1, target: { point: at }, blendIn: 0.5, blendOut: 0.5, grip: "grip" as HandPose });
    });
    this.after(1.25, () => this.hold(to, word, "R", p.is.after));
  }
  /** Nobody has it: it lies there; null: it is gone. */
  thing(word: string, at: Vec3 | null, yaw = 0) {
    const p = this.props.get(word);
    if (!p) return;
    if (p.by) { this.letGo(p.by, word); p.by = null; }
    p.hold.at = FAR * 2 + 1; p.put.at = FAR * 2 + 2;
    if (!at) { p.lay.at = FAR * 2; return; }
    p.lay.at = Math.min(p.lay.at, this.t); p.lay.to = at; p.lay.yaw = yaw; p.yaw = yaw;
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
  wide(o: { push?: number; secs?: number } = {}) { this.cut({ on: "spot", from: this.withThem(this.wideSpot()) }, { push: o.push ?? 1.06, secs: o.secs ?? 12 }); }
  /** Turned just enough that everybody is in it, and nobody is cut by the edge (a view somebody placed by hand stays). */
  private withThem(c: CamSpot): CamSpot {
    if (this.notes.wide) return c;
    const dx = c.look[0] - c.pos[0], dz = c.look[2] - c.pos[2], yaw = Math.atan2(dx, dz), half = Math.atan(Math.tan((fovOf(c.lens, this.aspect) * Math.PI) / 360) * this.aspect) * 0.7;
    const at = this.here().map((id) => this.rootOf(id).pos).map((p) => { const a = Math.atan2(p[0] - c.pos[0], p[2] - c.pos[2]) - yaw; return Math.atan2(Math.sin(a), Math.cos(a)); }).filter((a) => Math.abs(a) < 1);
    if (!at.length) return c;
    const lo = Math.min(...at), hi = Math.max(...at), by = hi - lo > 2 * half ? (hi + lo) / 2 : hi > half ? hi - half : lo < -half ? lo + half : 0;
    if (Math.abs(by) < 0.01) return c;
    const t = Math.max(-0.45, Math.min(0.45, by)), r = Math.hypot(dx, dz);
    return { ...c, look: [c.pos[0] + Math.sin(yaw + t) * r, c.look[1], c.pos[2] + Math.cos(yaw + t) * r] };
  }
  wideSpot(): CamSpot {
    const n = this.notes.wide, e = this.loc.establish;
    if (n) return this.tall ? n.tall : n.wide ?? n.tall;
    // (the stadium's own wide view is from ten metres up: here we stand on the grass, a few steps behind them, a full stand ahead)
    if (this.location === "pitch") {
      const [x, , z] = this.rootOf(this.is("you") ? "you" : this.here()[0] ?? "you").pos, up = this.tall ? 5.6 : 3.4;
      if (z < 30) return { pos: [x - 3.4, 1.55, z + 5.2], look: [1.2, up, -3], lens: 26 };
      if (x < -20) return { pos: [x + 3.2, 1.6, z + 5.4], look: [x + 0.5, up, z - 24], lens: 26 };
      return { pos: [x + 5.2, 1.6, z + 2.6], look: [x - 26, up, z - 9], lens: 26 };
    }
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
        const p = this.props.get(b), here = at();
        if (p && !p.by && here) return { on: "spot", from: closeShot(p.is.name, here, p.yaw, { aspect: this.aspect }) };
        if (here) return { on: "thing", at, span: Math.max(...this.sizeOf(b)) };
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
  private sizeOf(word: string): [number, number] { return STORY_PROPS[this.props.get(word)?.is.name ?? ""]?.size ?? [0.4, 0.4]; }
  private eyesAhead(id: string): Vec3 { const r = this.rootOf(id); return add(step(r.pos, r.yaw, 12), [0, 2.2, 0]); }

  private noteFor(text: string): ((s: Show) => void) | null {
    const on = this.notes.on;
    if (!on) return null;
    const k = Object.keys(on).find((x) => text.startsWith(x));
    return k ? on[k] : null;
  }
  /** Is he in the picture now, with his face to us? */
  private seen(id: string): boolean { const s = this.cam.sees(id); return !!s && s.face > 0.05; }

  private readonly framed = new Map<string, { size: string; n: number }>();
  /** Nobody stood up talks over his shoulder to somebody behind him: he turns round first. */
  private turnTo(id: string, other: string) {
    const b = this.bodies.get(id)!;
    if (b.seated || b.stand.seat || b.stand.off) return;
    const at = this.rootOf(other).pos, to = (Math.atan2(at[0] - b.stand.pos[0], at[2] - b.stand.pos[2]) * 180) / Math.PI, by = turn(to - b.stand.yaw);
    if (Math.abs(by) < 63) return; // (as far as a head goes round)
    this.face(id, to - Math.sign(by) * 25); this.placed.set(id, this.t);
  }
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
    if (other && !walking) this.turnTo(X, other);
    if (walking && walking.end - t > 1) { if (!(on?.on === "walk" && on.who === X)) this.cut(other ? { on: "two", who: [X, other] } : { on: "walk", who: X, from: "front" }); return; }
    // both in the picture and the words are quick: a film stays on the two of them
    if (on?.on === "two" && on.who.includes(X) && this.seen(X) && up < 6.5 && (short || up < 1.6)) return;
    if (on?.on === "one" && on.who === X && up < 7) { if (up > 5 && on.size === "over" && !short) this.cam.creep(1.1, 6); return; }
    if (!other) { this.cut({ on: "one", who: X, size: "single", other: null }); return; }
    // the place comes back now and then: never more than five shots of faces in a row
    if (this.cuts >= 5 || t - this.placeSeen > 16 || (short && ahead.who === other && this.cuts >= 1 && up < 2.4)) { this.cut({ on: "two", who: [X, other] }); return; }
    if (this.spoken === 0 && !this.scene.steps.some((s) => s.t === "choice" && this.spoken > 2)) { this.cut({ on: "two", who: [X, other] }); return; }
    this.deep++;
    // (never a third time from the same spot: the size changes when the talk comes back to him, or stays with him long)
    const usual = this.deep > 4 && !short ? "single" : "over", was = this.framed.get(X), size = was && was.size === usual && (was.n >= 2 || (on?.on === "one" && on.who === X)) ? (usual === "over" ? "single" : "over") : usual;
    this.framed.set(X, { size, n: was?.size === size ? was.n + 1 : 1 });
    this.cut({ on: "one", who: X, size, other });
  }
  /** Nobody speaks: words over a picture. */
  private caption(l: Spoken, _ahead: Ahead) {
    if (this.held === "line" || !this.opened) return;
    const about = this.here().find((id) => id !== "you" && new RegExp(`\\b${id === "dad" ? "(Dad|Your dad)" : id}\\b`, "i").test(l.text));
    const up = this.t - this.cam.since, on = this.cam.coming;
    if (on?.on === "spot" && up < 9) return;
    if (this.cuts >= 3 || this.t - this.placeSeen > 12) { this.wide(); return; }
    if (about && !(on?.on === "one" && on.who === about) && !(on?.on === "two" && on.who.includes(about))) this.cut({ on: "one", who: about, size: "over", other: null }); // (nobody talks: nobody's shoulder in the way)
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
