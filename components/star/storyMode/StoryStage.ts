/**
 * THE 3D STAGE BEHIND THE WORDS: builds each scene's place (lib/star/storyMode/stage.ts StoryPlace, drawn by the
 * cut-scene director), runs one clock, and swaps places behind the black. One place in memory, and the next one while
 * the last lines are read. If the phone cannot run it, `onFail`: the plain picture stays and the story goes on.
 */
import { storySound } from "./storySound";
import type { Director } from "@/lib/star/cutscene/director";
import type { CareerContext, Vec3 } from "@/lib/star/cutscene/types";
import type { ChoiceOption, StoryScene, StoryState } from "@/lib/star/storyMode/types";
import { StoryPlace, type Ahead, type Dir, type PlaceOptions, type Spoken } from "@/lib/star/storyMode/stage";
import type { Stand } from "@/lib/star/storyMode/blocking";
import type { CamSpot } from "@/lib/star/storyMode/shots";
import { CLUB } from "@/lib/star/storyMode/cast";
import { headsOnScreen, project } from "../talk/talkHeads";
import type { HeadOnStage } from "../talk/talkText";
import type { StageLike } from "./player";

export interface LiveStage extends StageLike { headOf(who: string): HeadOnStage | null; dispose(): void }

/** Whose story it is, for whatever in a place reads the save: signs, a nameplate, the badge on a door. */
const CAREER: CareerContext = {
  player: { name: "Jamie", surname: "Rook", number: 39, hairStyle: "short" },
  club: { name: "Kingsmoor City", short: "Kingsmoor", shirt: CLUB.city.shirt, trim: CLUB.city.trim },
  opponent: { name: "Stanmere United", short: "Stanmere", shirt: CLUB.stanmere.shirt, trim: CLUB.stanmere.trim },
  manager: { name: "Vic Amadi" },
};

interface Seen { actor: { root: { visible: boolean } } }
interface Debug { cast: Map<string, Seen>; rootAt(id: string, t: number): { pos: Vec3; yaw: number }; pose(t: number): void; props: Map<string, { group: { visible: boolean; position: { x: number; y: number; z: number } } }>; renderer: { domElement: HTMLCanvasElement; setAnimationLoop(f: null): void; info: { render: { calls: number; triangles: number }; memory: { geometries: number; textures: number } } } }
interface Built { key: string; place: StoryPlace; dir: Director; dbg: Debug; heads: (who: string) => HeadOnStage | null }

const keyOf = (scene: StoryScene) => `${scene.id}`;
const nameOf = (e: unknown) => (e as Error)?.message ?? String(e);

export class StoryStage implements LiveStage {
  /** What is on, for the test page and the picture scripts. */
  on: Built | null = null;
  private ahead: { key: string; made: Promise<Built | null> } | null = null;
  private t = 0;
  private last = 0;
  private raf = 0;
  private calm = false;
  private held = false;
  private dead = false;
  private failed = false;
  private away: { scene: StoryScene; flags: Record<string, unknown>; was: Pick<PlaceOptions, "stands" | "held" | "worn"> } | null = null;
  private flags: Record<string, unknown> = {};
  /** (one place is built at a time) */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly el: HTMLElement, private readonly o: { onFail?(why: string): void; onReady?(on: boolean): void; } = {}) {
    this.calm = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    this.raf = requestAnimationFrame(this.loop);
  }

  // ── building ──

  private build(scene: StoryScene, flags: Record<string, unknown>, o: PlaceOptions = {}): Promise<Built | null> {
    const job = async (): Promise<Built | null> => {
      if (this.dead || this.failed) return null;
      try {
        const [{ createDirector }, sets] = await Promise.all([import("@/lib/star/cutscene/director"), import("@/lib/star/cutscene/storySetsOut")]);
        const place = new StoryPlace(scene, { still: this.calm, flags, ...o });
        const dir = await createDirector(this.el, place.script, { career: CAREER, camera: "old", light: "soft" });
        const dbg = (window as unknown as { __cutsceneDebug: Debug }).__cutsceneDebug;
        // (it draws when we say so, not by itself: another place may still be on the screen)
        dbg.renderer.setAnimationLoop(null);
        if (this.dead) { dir.dispose(); return null; }
        const outside = sets.isStoryOut(place.location) ? sets.outsideControls() : null;
        // (somebody's other clothes are on a second body nobody sees: stage.ts change)
        dbg.cast.forEach((c, id) => { if (id.includes("~")) c.actor.root.visible = false; });
        place.join(dir, {
          rootAt: (id, t) => dbg.rootAt(id, t), controls: outside as never,
          steps: (w) => storySound().walk(w),
          swap: (seen, spare) => { const a = dbg.cast.get(seen), b = dbg.cast.get(spare); if (!a || !b) return; [a.actor, b.actor] = [b.actor, a.actor]; a.actor.root.visible = true; b.actor.root.visible = false; },
          thingAt: (id) => { const g = dbg.props.get(id)?.group; return g?.visible ? [g.position.x, g.position.y, g.position.z] : null; },
        });
        return { key: keyOf(scene), place, dir, dbg, heads: headsOnScreen(dir, this.el, () => place.here()) };
      } catch (e) {
        if (!this.dead) { this.failed = true; console.warn("[story] the 3D place is not playing:", nameOf(e)); this.o.onFail?.(nameOf(e)); }
        return null;
      }
    };
    const p = this.queue.then(job, job);
    this.queue = p;
    return p;
  }

  /** Go on `seconds` without drawing: people settle, the camera finds its place. */
  private run(b: Built, seconds: number) {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    for (let k = Math.max(1, Math.round(seconds * 12)); k > 0; k--) { this.t += seconds > 0 ? 1 / 12 : 0; b.place.tick(this.t, w, h); b.dbg.pose(this.t); }
    this.last = performance.now();
  }
  private draw(b: Built, now: number) {
    b.place.tick(this.t, this.el.clientWidth, this.el.clientHeight);
    b.dir.frameSeek(this.t, now);
  }
  private show(b: Built, set: Dir[], again: boolean) {
    const old = this.on;
    this.t = 0;
    b.dbg.pose(0);
    b.place.open(set, again);
    this.run(b, 0.9);
    this.on = b;
    this.draw(b, performance.now());
    old?.dir.dispose();
    this.o.onReady?.(true);
  }

  // ── StageLike ──

  async open(scene: StoryScene, st: StoryState, set: Dir[]): Promise<void> {
    if (this.dead || this.failed) return;
    this.flags = st.flags; this.away = null; this.forget();
    const ready = this.ahead?.key === keyOf(scene) ? this.ahead.made : null;
    if (!ready) { this.drop(); }
    this.ahead = null;
    const b = await (ready ?? this.build(scene, st.flags));
    if (!b || this.dead) { this.o.onReady?.(false); return; }
    this.show(b, set, false);
  }
  /** People stood where they are put, from one spot (CastPage.tsx). */
  async gallery(scene: StoryScene, stands: Map<string, Stand>, from: CamSpot) {
    const b = await this.build(scene, {}, { stands });
    if (!b || this.dead) return;
    this.show(b, [], false);
    b.place.cut({ on: "spot", from }, { push: 1 }); this.run(b, 0.5); this.draw(b, performance.now());
  }
  begin(live: Dir[]) { this.on?.place.begin(live); }
  dir(d: Dir) { this.on?.place.do(d); }
  line(l: Spoken | null, ahead?: Ahead) { this.on?.place.line(l, ahead); }
  choice(_id: string, _options: ChoiceOption[]) { this.on?.place.choice(); }
  answered(o: ChoiceOption, to: string | null) { this.on?.place.answered(o, to); }
  next(scene: StoryScene, st: StoryState, left: number) {
    if (left > 2 || this.dead || this.failed || this.away || this.ahead?.key === keyOf(scene) || this.on?.key === keyOf(scene)) return;
    this.scrap();
    this.ahead = { key: keyOf(scene), made: this.build(scene, st.flags) };
  }
  /** Set aside while a match has the screen (director.ts rest and wake): one, never more. */
  private asleep: Built | null = null;
  /** A match takes the screen: the place is set aside, and everybody's spot is remembered in case it cannot come back. */
  leave() {
    const b = this.on;
    if (b) this.away = { scene: b.place.scene, flags: this.flags, was: b.place.snapshot() };
    this.scrap();
    // (through.mjs --rebuild: as it was before, to compare)
    if (b && !(window as { __storyRebuild?: boolean }).__storyRebuild) { b.dir.rest(); this.asleep = b; this.on = null; this.o.onReady?.(false); } else this.drop();
  }
  private forget() { this.asleep?.dir.dispose(); this.asleep = null; }
  async back(): Promise<void> {
    const a = this.away;
    if (!a || this.dead || this.failed) return;
    const old = this.asleep, up = old ? await old.dir.wake().catch(() => false) : false;
    if (this.asleep !== old || this.dead) return;
    if (old && up) { this.asleep = null; this.away = null; old.place.open([], true); this.run(old, 0.9); this.on = old; this.draw(old, performance.now()); this.o.onReady?.(true); return; }
    this.forget();
    const b = await this.build(a.scene, a.flags, a.was);
    this.away = null;
    if (b && !this.dead) this.show(b, [], true);
  }
  pause(on: boolean) { this.held = on; this.last = performance.now(); }
  skip(seconds: number) { if (this.on) this.run(this.on, seconds); }
  /** The picture tool: nothing moves by itself; draw this moment. */
  still() { this.held = true; if (this.on) this.draw(this.on, performance.now()); }
  headOf(who: string): HeadOnStage | null { 
    const b = this.on, w = this.el.clientWidth, h = this.el.clientHeight;
    if (!b) return null;
    if (b.place.is(who)) return b.heads(who);
    // (a voice from outside: its words sit by the window they come from, or at that edge of the picture)
    const at = b.place.voiceAt(who), p = at && project(b.dir.cameraPose(), w, h, at);
    return p ? { x: Math.max(w * 0.08, Math.min(w * 0.92, p.x)), y: Math.max(h * 0.22, Math.min(h * 0.6, p.y)), r: 10 } : null;
  }
  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.scrap(); this.drop();
  }

  private drop() { this.forget(); this.on?.dir.dispose(); this.on = null; this.o.onReady?.(false); }
  private scrap() { const a = this.ahead; this.ahead = null; void a?.made.then((b) => { if (b && b !== this.on) b.dir.dispose(); }); }

  private readonly loop = (now: number) => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.25, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (!this.on || this.held) return;
    this.t += dt;
    try { this.draw(this.on, now); } catch (e) { this.failed = true; console.warn("[story] the 3D place stopped:", nameOf(e)); this.drop(); this.o.onFail?.(nameOf(e)); }
  };
}
