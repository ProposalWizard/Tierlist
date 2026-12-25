/**
 * THE STORY ON PAPER (6a, 25 Dec 2026): every scene played by the real player, the real blocking and the real camera,
 * with stick people in place of the 3D ones. The whole story in under a minute, so a badly filmed line is found before
 * anybody waits for a picture of it (scripts/story-mode/film.mjs takes those).
 *
 *   npx tsx scripts/story-mode/rehearse.mts                              every scene, three ways through, what is wrong
 *   npx tsx scripts/story-mode/rehearse.mts --scene=rec-late,peg --out=/tmp/boards      and a storyboard of each
 *     --ch=2          one chapter          --size=844x390        another screen         --pick=1   the second answer each time
 *
 * tests/star/storyStage.mts uses `rehearse` too.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import bookJson from "../../lib/star/storyMode/book.json";
import type { ChoiceOption, StoryBook, StoryScene, StoryState } from "../../lib/star/storyMode/types";
import { startStory } from "../../lib/star/storyMode/run";
import { StoryPlace, type Ahead, type Dir, type PlaceOptions, type Spoken } from "../../lib/star/storyMode/stage";
import { fovOf, type Ask } from "../../lib/star/storyMode/shots";
import { compileScript, rootAt, type Compiled } from "../../lib/star/cutscene/timeline";
import type { LookTrack, Vec3 } from "../../lib/star/cutscene/types";
import { headAt, headOnScreen, project } from "../../lib/star/life/talkHeads";
import { StoryPlayer, type StageLike } from "../../components/star/storyMode/player";

export const BOOK = bookJson as unknown as StoryBook;
const RAD = Math.PI / 180;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

interface Man { id: string; root: Vec3; yaw: number; seat?: string; head: Vec3; face: Vec3; walks: boolean }
export interface Board {
  scene: string; n: number; kind: "open" | "line" | "answers" | "silence" | "back"; who: string | null; text: string; heard: boolean;
  cam: { pos: Vec3; look: Vec3; fov: number }; ask: string; w: number; h: number; men: Man[]; bad: string[]; boxes: { min: Vec3; max: Vec3 }[]; speaker: { x: number; y: number; r: number; face: number } | null;
}

/** A box in its own turn: a car stood at an angle is its true shape, not the bigger straight box round it. */
const WHY = process.argv.includes("--why");
type Solid = { name: string; min: Vec3; max: Vec3; turned?: { at: Vec3; w: number; l: number; yaw: number } };
const own = (s: Solid) => {
  const t = s.turned;
  if (!t) return { ...s, of: (p: Vec3) => p };
  const c = Math.cos(t.yaw), n = Math.sin(t.yaw);
  return { ...s, min: [-t.w / 2, s.min[1], -t.l / 2] as Vec3, max: [t.w / 2, s.max[1], t.l / 2] as Vec3, of: (p: Vec3): Vec3 => { const x = p[0] - t.at[0], z = p[2] - t.at[2]; return [x * c - z * n, p[1], x * n + z * c]; } };
};

/** Stands in for the cut-scene director: stick people at the places the timeline gives, a plain box for every solid thing. */
class Paper {
  readonly C: Compiled;
  t = 0;
  constructor(readonly place: StoryPlace, readonly w: number, readonly h: number) { this.C = compileScript(place.script); }
  root(id: string) { return rootAt(this.C, id, this.t); }
  seat(id: string): string | undefined { const b = (this.place as unknown as { bodies: Map<string, { stand: { seat?: string } }> }).bodies.get(id); return b?.stand.seat; }
  cameraPose() { const f = this.place.cam.track.shot.fixed!; return { pos: f.pos as Vec3, look: f.look as Vec3, fov: fovOf(f.lens!, this.w / this.h) }; }
  /** Which way his head is turned: towards what he looks at, as far as a neck goes. */
  private faceYaw(id: string): number {
    const r = this.root(id);
    let yaw = r.yaw;
    for (const x of (this.C.byActor.get(id) ?? []) as LookTrack[]) {
      if (x.type !== "look" || x.at > this.t || this.t > x.at + x.dur || !(x.amount ?? 1)) continue;
      const tg = x.target as { actor?: string; point?: Vec3; local?: Vec3 }, p = tg.point ?? (tg.actor && !tg.local ? this.root(tg.actor).pos : null);
      if (p) { const off = wrap(Math.atan2(p[0] - r.pos[0], p[2] - r.pos[2]) - r.yaw); yaw = r.yaw + Math.max(-1.2, Math.min(1.2, off)) * Math.min(1, x.amount ?? 1); }
      break;
    }
    return yaw;
  }
  partAt = (id: string, part: string): Vec3 | null => {
    const r = this.root(id), s = this.seat(id), eye = s === "ground" ? 1.2 : s ? 1.19 : 1.63, y = r.pos[1] + eye, fy = this.faceYaw(id), f: Vec3 = [Math.sin(fy), 0, Math.cos(fy)], L: Vec3 = [Math.cos(r.yaw), 0, -Math.sin(r.yaw)];
    const at = (dx: number, dy: number, dz = 0): Vec3 => [r.pos[0] + L[0] * dx + Math.sin(r.yaw) * dz, r.pos[1] + dy, r.pos[2] + L[2] * dx + Math.cos(r.yaw) * dz];
    switch (part) {
      case "head": return [r.pos[0], y + 0.1, r.pos[2]];
      case "eyes": return [r.pos[0] + f[0] * 0.1, y + 0.02, r.pos[2] + f[2] * 0.1];
      case "crown": return [r.pos[0], y + 0.26, r.pos[2]];
      case "chest": return at(0, eye - 0.35);
      case "shoulder.L": return at(0.2, eye - 0.2); case "shoulder.R": return at(-0.2, eye - 0.2);
      case "hand.L": return at(0.26, eye - 0.75, 0.1); case "hand.R": return at(-0.26, eye - 0.75, 0.1);
      case "feet": return at(0, 0.05, 0.05);
      default: return at(0, eye - 0.5);
    }
  };
  blocked = (a0: Vec3, b0: Vec3): boolean => (this.C.loc.solids ?? []).some((s0) => {
    const s = own(s0), a = s.of(a0), b = s.of(b0);
    // (Dad at the wheel is seen through his window: what he sits in does not hide him)
    if ([0, 1, 2].every((i) => b[i] > s.min[i] && b[i] < s.max[i])) return false;
    let t0 = 0, t1 = 1;
    for (let i = 0; i < 3; i++) {
      const d = b[i] - a[i];
      if (Math.abs(d) < 1e-6) { if (a[i] < s.min[i] || a[i] > s.max[i]) return false; continue; }
      const u = (s.min[i] - a[i]) / d, v = (s.max[i] - a[i]) / d;
      t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
    }
    return t1 - t0 > 1e-3;
  });
  layout() { return { people: this.place.here().map((id) => { const p = this.root(id).pos; return { id, x: p[0], z: p[2] }; }), sunDir: [0, 1, 0] as Vec3, bounds: this.C.loc.bounds }; }
}

const nameAsk = (a: Ask | null): string => !a ? "-" : a.on === "one" ? `${a.size} ${a.who}` : a.on === "two" ? `two ${a.who.join(" ")}` : a.on === "hands" || a.on === "feet" || a.on === "eyes" ? `${a.on} ${a.who}` : a.on === "walk" ? `${a.from} ${a.who}` : a.on;

/** A real place under the stick people (tests/star/storyStage.mts builds the outside ones without a screen). */
export interface World { controls: { set(name: string, to: number, seconds?: number): void; call(name: string, o?: unknown): void } | null; update(t: number): void; dispose(): void }
export interface Watch { build(place: StoryPlace): World | null; each(place: StoryPlace, eye: Vec3, t: number): void }

class PaperStage implements StageLike {
  private world: World | null = null;
  boards: Board[] = [];
  place: StoryPlace | null = null;
  paper: Paper | null = null;
  private t = 0;
  private away: { scene: StoryScene; flags: Record<string, unknown>; o: PlaceOptions } | null = null;
  private flags: Record<string, unknown> = {};
  constructor(private readonly w: number, private readonly h: number, private readonly watch?: Watch) {}
  private build(scene: StoryScene, o: PlaceOptions, set: Dir[], again: boolean) {
    const p = new StoryPlace(scene, { flags: this.flags, ...o });
    this.place = p; this.paper = new Paper(p, this.w, this.h); this.t = 0;
    const paper = this.paper;
    p.join(paper as never, { rootAt: (id) => { const r = paper.root(id); return { pos: r.pos, yaw: r.yaw }; }, ...(this.watch ? { controls: (this.world?.dispose(), this.world = this.watch.build(p))?.controls ?? null } : null) });
    p.open(set, again);
    this.run(0.9);
    this.board(again ? "back" : "open", null);
  }
  run(secs: number) { for (let k = Math.max(1, Math.round(secs * 12)); k > 0; k--) { this.t += 1 / 12; this.paper!.t = this.t; this.place!.tick(this.t, this.w, this.h); if (this.world) { this.world.update(this.t); this.watch!.each(this.place!, this.paper!.cameraPose().pos, this.t); } } }
  async open(scene: StoryScene, st: StoryState, set: Dir[]) { this.flags = st.flags; this.build(scene, {}, set, false); }
  begin(live: Dir[]) { this.place!.begin(live); }
  dir(d: Dir) { this.place!.do(d); }
  line(l: Spoken | null, ahead?: Ahead) {
    this.place!.line(l, ahead);
    if (!l) return;
    this.run(1.15);
    this.board("line", l);
    this.run(Math.max(0.2, 0.28 * l.text.split(/\s+/).length - 0.6));
  }
  choice(_id: string, _o: ChoiceOption[]) { this.place!.choice(); this.run(1.1); this.board("answers", null); }
  answered(o: ChoiceOption, to: string | null) { this.place!.answered(o, to); }
  next() {}
  leave() { this.away = { scene: this.place!.scene, flags: this.flags, o: this.place!.snapshot() }; }
  async back() { if (this.away) this.build(this.away.scene, this.away.o, [], true); }
  pause() {}
  skip(s: number) { if (!this.place) return; this.run(s * 0.7); if (s >= 1) this.board("silence", null); this.run(s * 0.3); }

  board(kind: Board["kind"], l: Spoken | null) {
    const P = this.paper!, place = this.place!, cam = P.cameraPose(), { w, h } = this, bad: string[] = [], tall = h > w;
    const men: Man[] = place.here().map((id) => { const r = P.root(id), a = headAt(P as never, id)!; return { id, root: r.pos, yaw: r.yaw, seat: P.seat(id), head: a.mid, face: a.face, walks: !!r.gait }; });
    const heard = l?.how === "phone" || l?.how === "telly", ask = place.cam.ask, insert = !!ask && ["thing", "hands", "feet", "eyes", "spot"].includes(ask.on);
    let speaker: Board["speaker"] = null;
    const q = l && !l.narr && !heard ? l.who : null;
    if (q && !place.is(q)) bad.push(`${q} speaks and is not here`);
    if (q && place.is(q)) {
      const s = headOnScreen(P as never, w, h, q);
      speaker = s && { x: s.x, y: s.y, r: s.r, face: s.face };
      const out = !s || s.x < w * 0.05 || s.x > w * 0.95 || s.y < h * 0.05 || s.y > h * 0.72;
      if (!insert) {
        if (out) bad.push(`${q}'s head is out of the picture`);
        else {
          if (s!.face < -0.25) bad.push(`the back of ${q}'s head${WHY ? ` ${JSON.stringify({ up: +(place.cam as any).t.toFixed(1) - +(place.cam as any).since.toFixed(1), body: Math.round((P.root(q).yaw)), says: Math.round(((place.cam as any).bodyYaw(q) ?? 9) * 57.3), face: Math.round(((place.cam as any).faceYaw(q) ?? 9) * 57.3), real: Math.round(Math.atan2(headAt(P as never, q)!.face[0], headAt(P as never, q)!.face[2]) * 57.3), gaze: (place.cam as any).gaze(q), own: !!(place.cam as any).own })}` : ""}`);
          if (s!.r < (tall ? w * 0.03 : h * 0.03)) bad.push(`${q} is tiny (${Math.round(s!.r)} px)`);
          if (P.blocked(cam.pos, men.find((m) => m.id === q)!.head)) bad.push(`something stands before ${q}`);
          for (const m of men) if (m.id !== q) { const o = headOnScreen(P as never, w, h, m.id); if (o && o.z < s!.z - 0.2 && Math.hypot(o.x - s!.x, o.y - s!.y) < (o.r + s!.r) * 0.6) bad.push(`${m.id} is in front of ${q}`); }
        }
      }
    }
    for (const m of men) if (Math.hypot(m.head[0] - cam.pos[0], m.head[1] - cam.pos[1], m.head[2] - cam.pos[2]) < 0.42) bad.push(`the camera is in ${m.id}'s face`);
    for (const s of (P.C.loc.solids ?? []).map(own)) if ([0, 1, 2].every((i) => s.of(cam.pos)[i] > s.min[i] && s.of(cam.pos)[i] < s.max[i])) bad.push(`the camera is inside ${s.name}`);
    for (let i = 0; i < men.length; i++) for (let j = i + 1; j < men.length; j++) {
      const d = Math.hypot(men[i].root[0] - men[j].root[0], men[i].root[2] - men[j].root[2]);
      if (d < 0.5 && !(men[i].seat && men[j].seat)) bad.push(`${men[i].id} and ${men[j].id} stand in one another (${d.toFixed(2)} m)`);
    }
    for (const m of men) if (!m.seat) for (const s of (P.C.loc.solids ?? []).map(own)) if ([0, 2].every((i) => s.of(m.root)[i] > s.min[i] + 0.05 && s.of(m.root)[i] < s.max[i] - 0.05) && s.min[1] < 1 && s.max[1] > 0.15) bad.push(`${m.id} stands in ${s.name}`);
    this.boards.push({ scene: place.scene.id, n: this.boards.length + 1, kind, who: l?.who ?? null, text: l?.text ?? "", heard, cam, ask: nameAsk(ask), w, h, men, bad, boxes: (P.C.loc.solids ?? []).map((s) => ({ min: s.min, max: s.max })), speaker });
  }
}

/** One scene from its start to the next one, taking answer `pick` each time. */
export async function rehearse(id: string, o: { pick?: number; flags?: Record<string, unknown>; size?: [number, number]; watch?: Watch } = {}): Promise<Board[]> {
  const scene = BOOK.scenes[id], [w, h] = o.size ?? [390, 844], stage = new PaperStage(w, h, o.watch), pick = o.pick ?? 0;
  await new Promise<void>((ok, no) => {
    let over = false;
    const end = () => { if (!over) { over = true; p.stop(); ok(); } };
    const p: StoryPlayer = new StoryPlayer({
      book: BOOK, stage, sound: { scene() {}, play() {}, hush() {}, match() {} }, onView() {}, onScene: (s) => { if (s.scene !== id) end(); }, onChapterEnd: end, onEnding: end,
      auto: { pick: (_c, options) => options[Math.min(pick, options.length - 1)].id, match: (m) => Object.fromEntries(m.moments.map((x, i) => [x.id, pick === 1 ? false : pick === 2 ? i % 2 === 0 : true])) }, fast: { lines: true },
    });
    const st = startStory(BOOK, scene.chapter);
    // (an error in the stage is the finding: it must not vanish in the player's own safety net)
    for (const k of ["open", "begin", "dir", "line", "choice", "answered", "leave", "back", "skip"] as const) {
      const own = (stage as unknown as Record<string, (...a: unknown[]) => unknown>)[k].bind(stage);
      (stage as unknown as Record<string, unknown>)[k] = (...a: unknown[]) => { const none = k === "open" || k === "back" ? Promise.resolve() : undefined; try { return over ? none : own(...a); } catch (e) { over = true; no(e); return none; } };
    }
    p.play({ ...st, scene: id, flags: { ...(scene.when === "credits" ? { credits: true } : null), ...(o.flags ?? {}) } as StoryState["flags"] });
  });
  return stage.boards;
}

const DRAW = `
import sys, json, math
from PIL import Image, ImageDraw, ImageFont
boards, out, cols = json.load(open(sys.argv[1])), sys.argv[2], int(sys.argv[3])
S = 0.5 if boards[0]["h"] > boards[0]["w"] else 0.45
W, H = round(boards[0]["w"] * S), round(boards[0]["h"] * S)
try: F = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 10)
except Exception: F = ImageFont.load_default()
COL = {"you": (150, 156, 166), "marv": (240, 130, 50), "dad": (40, 60, 120), "mum": (200, 80, 130), "cass": (90, 140, 70), "len": (205, 180, 130), "vic": (90, 60, 50), "ellis": (230, 60, 60), "garrity": (110, 70, 160), "nicky": (60, 160, 200)}
def sub(a, b): return [a[i] - b[i] for i in range(3)]
def dot(a, b): return sum(a[i] * b[i] for i in range(3))
def cross(a, b): return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]
def norm(a):
    l = math.sqrt(dot(a, a)) or 1
    return [x / l for x in a]
def cam(c):
    f = norm(sub(c["look"], c["pos"])); r = norm(cross(f, [0, 1, 0])); u = cross(r, f); k = H / 2 / math.tan(math.radians(c["fov"]) / 2)
    def pr(p):
        d = sub(p, c["pos"]); z = dot(d, f)
        return None if z < 0.08 else (W / 2 + dot(d, r) * k / z, H / 2 - dot(d, u) * k / z, z, k / z)
    def seg(a, b):
        za, zb = dot(sub(a, c["pos"]), f), dot(sub(b, c["pos"]), f)
        if za < 0.1 and zb < 0.1: return None
        if za < 0.1 or zb < 0.1:
            t = (0.1 - za) / (zb - za); m = [a[i] + (b[i] - a[i]) * t for i in range(3)]
            if za < 0.1: a = m
            else: b = m
        p, q = pr(a), pr(b)
        return None if not p or not q else (p[0], p[1], q[0], q[1])
    return pr, seg
rows = -(-len(boards) // cols)
sheet = Image.new("RGB", (cols * (W + 8) + 8, rows * (H + 40) + 8), (18, 18, 20)); D = ImageDraw.Draw(sheet)
for n, b in enumerate(boards):
    im = Image.new("RGB", (W, H), (196, 208, 216)); d = ImageDraw.Draw(im); pr, seg = cam(b["cam"])
    c = b["cam"]["pos"]; cx, cz = round(c[0]), round(c[2])
    # the ground: a metre a line
    hz = pr([c[0] + (b["cam"]["look"][0] - c[0]) * 1000, 0, c[2] + (b["cam"]["look"][2] - c[2]) * 1000])
    if hz: d.rectangle([0, hz[1], W, H], fill=(150, 168, 140))
    for i in range(-14, 15):
        for s in (([cx + i, 0, cz - 14], [cx + i, 0, cz + 14]), ([cx - 14, 0, cz + i], [cx + 14, 0, cz + i])):
            q = seg(*s)
            if q: d.line(q, fill=(128, 146, 120))
    for x in b["boxes"]:
        a, e = x["min"], x["max"]; P = [[(a, e)[i][0], (a, e)[j][1], (a, e)[k][2]] for i in (0, 1) for j in (0, 1) for k in (0, 1)]
        for i in range(8):
            for m in (1, 2, 4):
                if not i & m:
                    q = seg(P[i], P[i | m])
                    if q: d.line(q, fill=(70, 72, 80), width=1)
    order = sorted(b["men"], key=lambda m: -math.dist(m["head"], c))
    for m in order:
        h = pr(m["head"]); col = COL.get(m["id"], (120, 120, 120))
        if not h: continue
        r = m["root"]; ny = m["head"][1] - 0.2; L = [math.cos(m["yaw"]), -math.sin(m["yaw"])]
        hip = ny - 0.62
        def quad(y0, y1, w0, w1):
            q = [pr([r[0] + L[0] * s * w, y, r[2] + L[1] * s * w]) for y, w, s in ((y1, w1, -1), (y1, w1, 1), (y0, w0, 1), (y0, w0, -1))]
            return None if any(p is None for p in q) else [(p[0], p[1]) for p in q]
        q = quad(max(r[1], 0) if r[1] > -0.2 else 0, hip, 0.14, 0.17)
        if q and not m.get("seat"): d.polygon(q, fill=tuple(int(v * 0.6) for v in col))
        q = quad(hip, ny, 0.17, 0.23)
        if q: d.polygon(q, fill=col, outline=(20, 20, 24))
        R = 0.13 * h[3]; d.ellipse([h[0] - R, h[1] - R * 1.2, h[0] + R, h[1] + R * 1.2], fill=(236, 200, 170), outline=(20, 20, 24))
        nose = pr([m["head"][i] + m["face"][i] * 0.16 for i in range(3)])
        tow = dot(m["face"], norm(sub(c, m["head"])))
        if nose and tow > -0.1: d.ellipse([nose[0] - R * .22, nose[1] - R * .22, nose[0] + R * .22, nose[1] + R * .22], fill=(200, 60, 40))
        if tow < -0.1: d.ellipse([h[0] - R * .9, h[1] - R * 1.1, h[0] + R * .9, h[1] + R], fill=(70, 50, 40))
        d.text((h[0] - 8, h[1] - R * 1.3 - 12), m["id"], fill=(10, 10, 10), font=F)
    if H > W: d.line([0, H * .2, W, H * .2], fill=(255, 255, 255)); d.line([0, H * .67, W, H * .67], fill=(255, 255, 255))
    x, y = 8 + (n % cols) * (W + 8), 8 + (n // cols) * (H + 40)
    sheet.paste(im, (x, y)); red = (255, 110, 100) if b["bad"] else (215, 215, 220)
    D.text((x, y + H + 2), f'{b["n"]} {b["ask"]}' + ("" if b["kind"] == "line" else f' [{b["kind"]}]'), fill=red, font=F)
    D.text((x, y + H + 14), ((b["who"] or "") + ": " + b["text"])[: W // 6] if b["text"] else "", fill=(215, 215, 220), font=F)
    if b["bad"]: D.text((x, y + H + 26), "; ".join(b["bad"])[: W // 5], fill=red, font=F)
sheet.save(out)
`;
export function draw(boards: Board[], file: string) {
  if (!boards.length) return;
  const j = `${file}.json`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(j, JSON.stringify(boards));
  execFileSync("python3", ["-I", "-c", DRAW, j, file, boards[0].h > boards[0].w ? "9" : "5"]);
  fs.unlinkSync(j);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => { const [k, ...v] = a.slice(2).split("="); return [k, v.length ? v.join("=") : "1"]; })) as Record<string, string>;
  const ids = arg.scene ? arg.scene.split(",") : BOOK.chapters.filter((c) => !arg.ch || c.n === Number(arg.ch)).flatMap((c) => c.scenes);
  const ways = arg.pick ? [Number(arg.pick)] : arg.scene ? [0] : [0, 1, 2], size = (arg.size ?? "390x844").split("x").map(Number) as [number, number];
  const flags = Object.fromEntries((arg.flags ?? "").split(",").filter(Boolean).map((x) => { const [k, v] = x.split("="); return [k, v === undefined || v === "yes" ? true : /^-?\d+$/.test(v) ? Number(v) : v === "no" ? false : v]; }));
  let all = 0, wrong = 0;
  for (const id of ids) {
    const said = new Set<string>();
    for (const pick of ways) {
      let boards: Board[] = [];
      try { boards = await rehearse(id, { pick, size, flags }); } catch (e) { console.log(`${id}: BROKE ${(e as Error).stack?.split("\n").slice(0, 4).join(" | ")}`); wrong++; continue; }
      all += boards.length;
      for (const b of boards) for (const x of b.bad) { const s = `  ${id} ${b.n} [${b.ask}] ${b.who ?? b.kind}: "${b.text.slice(0, 44)}": ${x}`; if (!said.has(s)) { said.add(s); wrong++; console.log(s); } }
      if (arg.out && pick === ways[0]) draw(boards, path.join(path.resolve(arg.out), `${id}.png`));
    }
  }
  console.log(`${ids.length} scenes, ${all} pictures, ${wrong} with something wrong`);
}
