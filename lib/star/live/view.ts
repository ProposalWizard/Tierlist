/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * LIVE MATCH: THE PICTURE. Draws what the match says (or what a replay says)
 * and decides nothing. The people, clips, ball and stadium are the game's own,
 * loaded read-only; how they are moved here is this file's.
 */
import { installAssetVersions } from "../three3d/assetUrl";
import { makeRealBall } from "../three3d/realBall";
import { loadPeople3d, makePerson3d, dressPerson3d, playerModelFor, relaxHands, toonHeadsFor, turnBoneInBody, type Person3D } from "../people3d";
import { people3dLook } from "../look3d";
import { matchPlayerStyle } from "../style3d/toon/matchLook";
import { toonHairFor, toonSkinFor, toonYou } from "../style3d/toon/bodies";
import { TIER_PROFILES, quality3dTier, type Quality3d } from "../three3d/quality";
import { acquireRenderer, abandonedSceneError } from "../three3d/perf";
import { withMeshopt } from "../three3d/meshopt";
import { addClips, clipInfo, ClipPlayer, loadAnims3d } from "../three3d/footballAnims";
import { smoothYaw, type YawState } from "../three3d/animBlend";
import { numberTexture } from "../style3d/gameplay";
import { type TimeOfDay } from "../style3d/real/assets";
import { createStadium } from "./stadium";
import { farBodies } from "../world3d/farBodies";
import { CX, L, angDiff, clamp, hyp, type Act, type Ball, type Man } from "./base";
import type { Cam } from "./camera";
import { Legs, type Stepping } from "./legs";

export interface Kit { shirt: string; trim: string; shorts?: string; socks?: string }
export interface ViewLook { kits: [Kit, Kit]; keepers: [Kit, Kit]; tod: TimeOfDay; rain: number; quality?: Quality3d }
/** What the picture needs to know: the match itself, or one frame of a replay. */
export interface Seen { /** Somebody else is playing one of them. */ pal?: { you: number }; men: Man[]; ball: Ball; owner: number; /** The feet of whoever is played by a person (feet.ts). */ steps?: Stepping[] }
export interface Marks {
  /** Dots along the way your shot will go. */
  path: { x: number; y: number; z: number }[]; pathColor: string;
  /** Rings on the grass: where a high ball lands, a place you pointed at, a team-mate a tap would find. */
  rings: { x: number; y: number; r: number; color: string; a: number }[];
  you: boolean; rival: number;
  /** Over team-mates' heads while your side has it: green = a clean pass is on, amber = risky. `pick`: who a pass goes to now. */
  heads?: { id: number; color: string; pick: boolean }[];
  /** A line along the grass to whoever the pass would find. */
  lane?: { x0: number; y0: number; x1: number; y1: number; color: string } | null;
  /** Where in the goal the shot is going. */
  aim?: { x: number; z: number; y: number; r: number; color: string } | null;
  /** A man about to go in on you, and how soon (1 = just started, 0 = now). */
  lunge?: { id: number; k: number } | null;
  /** Whose ball it is: the ring under it. */
  ballColor?: string; ballMark?: boolean; trail?: boolean; excite?: number;
}
export interface LiveView {
  draw(s: Seen, m: Marks, cam: Cam, dt: number): void;
  ground(px: number, py: number): { x: number; y: number } | null;
  /** Where a point on the screen meets the goal you attack (pitch x, height). */
  goal(px: number, py: number): { x: number; z: number } | null;
  screen(x: number, y: number, z: number): { x: number; y: number; off: boolean };
  cheer(v: number): void;
  net(z: number, x: number, y: number, hard: number): void;
  size(): { w: number; h: number };
  loop(f: ((dt: number, now: number) => void) | null): void;
  info(): { calls: number; tris: number; tier: string; rung: string; ratio: number };
  dispose(): void;
}

const CLIPS = new Set(["idle", "walk", "jog", "run", "sprint", "dribble_run", "ready_shuffle", "shot_r", "shot_low", "chip", "volley", "header_stand", "header_diving", "pass_inside", "pass_lofted", "first_touch",
  "thigh_control", "chest_control", "poke_tackle", "sliding_tackle", "high_claim", "throw_out", "catch_chest", "dive_left", "dive_right", "dive_left_low", "dive_right_low", "dive_left_high", "dive_right_high",
  "celebrate_fist", "celebrate_airplane", "celebrate_roar", "celebrate_backflip", "celebrate_statue", "knee_slide", "frustrated", "applause", "point", "hug", "get_up_side"]);

interface Once { clip: string; pin?: boolean; speed?: number; from?: number; /** Let go of it this long after the ball goes, if he is running. */ hold?: number; full?: boolean; loop?: boolean }
/** Which clip each thing he does is. */
function onceFor(act: Act, sp: number, z: number): Once | null {
  switch (act) {
    case "shot": case "finesse": case "outside": return { clip: "shot_r", pin: true, hold: 0.34 };
    case "toe": return { clip: "shot_low", pin: true, hold: 0.25 };
    case "chip": return { clip: "chip", pin: true, hold: 0.3 };
    case "volley": return { clip: "volley", pin: true, hold: 0.5 };
    case "overhead": return { clip: "volley", pin: true, hold: 1.1 };
    case "header": return { clip: "header_stand", pin: true, full: true, hold: 0.4 };
    case "dive-header": return { clip: "header_diving", pin: true, full: true, hold: 2 };
    case "pass": return { clip: "pass_inside", pin: true, hold: 0.2 };
    case "loft": return { clip: "pass_lofted", pin: true, hold: 0.28 };
    case "touch": return sp > 2 ? null : { clip: "first_touch", pin: true, hold: 0.2 };
    case "thigh": return { clip: "thigh_control", pin: true, hold: 0.25 };
    case "chest": return { clip: "chest_control", pin: true, hold: 0.3 };
    case "tackle": case "block": return { clip: "poke_tackle", pin: true, hold: 0.35 };
    case "slide": return { clip: "sliding_tackle", from: 0.12, hold: 2 };
    case "fall": return { clip: "header_diving", from: 0.32, hold: 3 };
    case "catch": return z > 1.6 ? { clip: "high_claim", pin: true, full: true, hold: 0.5 } : { clip: "catch_chest", pin: true, hold: 0.6 };
    case "punch": return { clip: "high_claim", pin: true, full: true, hold: 0.5 };
    case "smother": return { clip: "dive_left_low", from: 0.16, hold: 2 };
    case "throw": case "throw-in": return { clip: "throw_out", pin: true, hold: 0.4 };
    case "point": return { clip: "point", hold: 0.5 };
    case "despair": return { clip: "frustrated", hold: 1.8 };
    case "applause": return { clip: "applause", hold: 2 };
    case "hug": return { clip: "hug", hold: 2.5 };
    case "celebrate": return { clip: "celebrate_fist", hold: 4 };
    case "roar": return { clip: "celebrate_roar", hold: 4 };
    case "knee-slide": return { clip: "knee_slide", hold: 5 };
    case "airplane": return { clip: "celebrate_airplane", hold: 5 };
    case "backflip": return { clip: "celebrate_backflip", hold: 5 };
    case "statue": return { clip: "celebrate_statue", hold: 5 };
    default: return null;
  }
}
const FIRM = new Set<Act>(["slide", "fall", "dive-header", "overhead", "smother", "knee-slide", "backflip", "statue", "airplane", "dive"]);

interface Body {
  p: Person3D; play: ClipPlayer; id: number; k: number; ys: YawState; state: string; left: number; act: Act; actT: number; since: number; off: any; offT: number; owed: number; n: number;
  x: number; y: number; vx: number; vy: number; roll: number; pitch: number; sy: number; sx: number; tilt: any; legs: Legs | null;
}

const yawOf = (f: number) => Math.PI / 2 - f;

export async function createLiveView(box: HTMLElement, first: Seen, look: ViewLook, o: { isDead: () => boolean; onLost: () => void; onStep?: (s: string, k: number) => void }): Promise<LiveView> {
  const tier = look.quality ?? quality3dTier(), prof = TIER_PROFILES[tier], T: any = await import("three");
  o.onStep?.("Opening the stadium", 0.1);
  await installAssetVersions();
  const [{ GLTFLoader }, SKm]: any = await Promise.all([import("three/examples/jsm/loaders/GLTFLoader.js"), import("three/examples/jsm/utils/SkeletonUtils.js")]);
  const SK = SKm.default ?? SKm, loader = new GLTFLoader(); await withMeshopt(loader);
  const body = people3dLook(), who = (m: Man) => `live-${m.team}-${m.name}`, model = playerModelFor("short");
  const scene = new T.Scene(), ground = createStadium(T, scene, { tod: look.tod, rain: look.rain, home: look.kits[0].shirt, home2: look.kits[0].trim, away: look.kits[1].shirt });
  const [animG, menG, fb] = await Promise.all([
    loadPeople3d(loader, "anims", body),
    loadPeople3d(loader, model, body, toonHeadsFor(first.men.map((m) => ({ who: who(m), you: m.you }))), matchPlayerStyle()),
    loadAnims3d(loader, "football"),
  ]) as [any, any, any];
  o.onStep?.("Teams in the tunnel", 0.5);
  const real = await ground;
  if (o.isDead()) throw abandonedSceneError();

  const { renderer, release, isOwner } = acquireRenderer(T, box, { ...prof, antialias: true, maxPixelRatio: 2 }) as any;
  let lost = false; const onLost = (e: Event) => { e.preventDefault(); if (lost) return; lost = true; o.onLost(); };
  renderer.domElement.addEventListener("webglcontextlost", onLost);
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = false;
  const root = new T.Group(), camera = new T.PerspectiveCamera(50, 1, 0.15, 600); scene.add(root);

  // ── the ball ──
  const ball = new T.Group(); { const b = makeRealBall(T, 0.11); b.castShadow = true; ball.add(b); } root.add(ball);
  const blob = new T.Mesh(new T.CircleGeometry(0.17, 20), new T.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.35, depthWrite: false })); blob.rotation.x = -Math.PI / 2; root.add(blob);
  const last = new T.Vector3(first.ball.x - CX, first.ball.z, first.ball.y), V1 = new T.Vector3(), V2 = new T.Vector3(), V3 = new T.Vector3(), UP = new T.Vector3(0, 1, 0), Q1 = new T.Quaternion(), E1 = new T.Euler();

  // ── the people ──
  const small = { animations: fb.animations.filter((a: any) => CLIPS.has(a.name)), scene: fb.scene } as any, nums = new Map<number, any>(), bodies: Body[] = [];
  const info = (n: string) => clipInfo(fb, n), hipsY = (fb.scene?.userData?.hipsY as number | undefined) ?? 0;
  for (const m of first.men) {
    const p: Person3D = makePerson3d(T, SK, menG, animG, { outline: prof.outlines ? 0.006 : 0, castShadow: false, who: who(m), you: m.you, ...(m.you ? {} : { toonBody: m.build > 1.07 ? "c2" as const : m.tall > 1.85 ? "c3" as const : "c1" as const }) });
    const kit = m.keeper ? look.keepers[m.team] : look.kits[m.team]; let tex = nums.get(m.num); if (!tex) { tex = numberTexture(T, m.num); nums.set(m.num, tex); }
    const me = m.you ? toonYou() : null;
    dressPerson3d(T, p, { skin: me?.skin ?? toonSkinFor(who(m)), hair: me?.hair ?? toonHairFor(who(m)), kit, number: tex, name: m.you || first.pal?.you === m.id ? m.name : null, face: null });
    relaxHands(T, p); addClips(T, p, small);
    // real sizes, the same all match: big centre-backs look big
    const sy = m.tall / 1.83, sx = 1.08 * (0.55 + 0.45 * m.build); p.root.scale.set(sx, sy, sx); p.root.rotation.order = "YXZ"; root.add(p.root);
    const play = new ClipPlayer(T, p.actions); play.play("idle", { fade: 0 });
    const rest = p.rest.get(p.bones.Hips)?.[0].y ?? p.bones.Hips.position.y, k = (hipsY > 0 ? rest / hipsY : 1) * sy;
    play.setLoco(["walk", "jog", "run", "sprint"].filter((n) => play.has(n)).map((n) => ({ name: n, speed: ((info(n)?.speed as number | undefined) ?? 0) * k })), "idle");
    bodies.push({ p, play, id: m.id, k, ys: { yaw: yawOf(m.face), vel: 0 }, state: "", left: 0, act: "none", actT: 9, since: 9, off: new T.Vector3(), offT: 0, owed: 0, n: m.id, x: m.x, y: m.y, vx: 0, vy: 0, roll: 0, pitch: 0, sy, sx, tilt: new T.Vector3(), legs: m.you || first.pal?.you === m.id ? new Legs(T, p) : null });
    if (m.id % 6 === 5) { await new Promise((r) => setTimeout(r, 0)); if (o.isDead()) { release(root); throw abandonedSceneError(); } o.onStep?.("Teams in the tunnel", 0.5 + m.id / 70); }
  }
  for (const b of bodies) for (const mt of [(b.p.body as any).material].flat()) if (mt) { mt.roughness = 0.8; mt.metalness = 0; }
  const far = farBodies(T, bodies.map((b) => ({ root: b.p.root, where: () => [b.x - CX, b.y] as [number, number] })), { far: tier === "high" ? 26 : tier === "medium" ? 17 : 11, cellOfHeight: 46 });

  // ── marks on the grass ──
  const flat = (g: any, color: string, op: number) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 3; m.visible = false; root.add(m); return m; };
  const youRing = flat(new T.RingGeometry(0.5, 0.64, 44), "#ffe14a", 0.95), arrow = flat(new T.CircleGeometry(0.2, 3), "#ffe14a", 0.95), rivalRing = flat(new T.RingGeometry(0.5, 0.62, 40), "#ff3b30", 0.9);
  const ballRing = flat(new T.RingGeometry(0.27, 0.36, 32), "#ffffff", 0.9), lane = flat(new T.PlaneGeometry(1, 1), "#ffffff", 0.4), laneTip = flat(new T.RingGeometry(0.7, 0.86, 40), "#ffffff", 0.9);
  // things that float: a pointer over the ball, chevrons over team-mates, the aim in the goal
  const float = (g: any, color: string, n = 0) => { const mt = new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false, toneMapped: false, side: T.DoubleSide }), m = n ? new T.InstancedMesh(g, mt, n) : new T.Mesh(g, mt); m.frustumCulled = false; m.renderOrder = 80; m.visible = false; root.add(m); return m; };
  const tri = () => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-0.5, 0.8, 0, 0, 0, 0, 0.5, 0.8, 0], 3)); return g; };
  const ballTip = float(tri(), "#ffffff"), chev = float(tri(), "#ffffff", 11), aimAt = float(new T.RingGeometry(0.72, 1, 36), "#ffffff"), aimDot = float(new T.CircleGeometry(0.22, 16), "#ffffff"); chev.setColorAt(0, new T.Color("#fff"));
  const TR = 16, trail = float(new T.SphereGeometry(0.1, 8, 6), "#ffffff", TR), tail: number[] = []; trail.material.depthTest = true; trail.material.opacity = 0.3;
  // one soft shadow a man, lying away from the sun: no shadow maps to draw
  const SH = 23, shadeG = new T.PlaneGeometry(1, 1); shadeG.rotateX(-Math.PI / 2);
  const shadeM = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, uniforms: { dark: { value: real.shade.dark } }, vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }", fragmentShader: "precision mediump float; varying vec2 vU; uniform float dark; void main(){ vec2 p = vU * 2. - 1.; float w = .34 + .3 * smoothstep(-1., .3, -p.y); float d = length(vec2(p.x / w, max(abs(p.y) - .45, 0.) / .55)); float a = smoothstep(1., .25, d) * mix(1., .35, clamp(-p.y * .5 + .5, 0., 1.)); gl_FragColor = vec4(.02, .05, .03, a * dark * 1.5); }" });
  const shades = new T.InstancedMesh(shadeG, shadeM, SH); shades.frustumCulled = false; shades.renderOrder = 3; root.add(shades); const shA = Math.atan2(real.shade.x, real.shade.z), C1 = new T.Color();
  const rings: any[] = []; for (let i = 0; i < 6; i++) rings.push(flat(new T.RingGeometry(0.84, 1, 44), "#fff", 0.8));
  const DOTS = 34, dots = new T.InstancedMesh(new T.SphereGeometry(0.07, 8, 6), new T.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false }), DOTS); dots.count = 0; dots.frustumCulled = false; dots.renderOrder = 4; root.add(dots);
  const M4 = new T.Matrix4();

  // ── rain ──
  let drops: any = null; const N = look.rain > 0.2 ? (tier === "low" ? 220 : 520) : 0;
  if (N) { const g = new T.BufferGeometry(), a = new Float32Array(N * 6); for (let i = 0; i < N; i++) { const x = (Math.random() - 0.5) * 34, y = Math.random() * 14, z = (Math.random() - 0.5) * 34; a.set([x, y, z, x + 0.05, y + 0.55, z], i * 6); } g.setAttribute("position", new T.BufferAttribute(a, 3)); drops = new T.LineSegments(g, new T.LineBasicMaterial({ color: "#cfe3f5", transparent: true, opacity: 0.34, depthWrite: false })); drops.frustumCulled = false; drops.renderOrder = 5; root.add(drops); }

  // ── moving a body ──
  // The clips carry him up to 3 m by themselves. The match says where he is, so that travel comes out; a small sway stays.
  const rootAt = (b: Body, clip: string, t: number): [number, number] => {
    const tr = b.p.actions[clip]?.getClip().tracks.find((q: any) => /Hips\.position$/.test(q.name)); if (!tr) return [0, 0];
    const v = (tr as any).createInterpolant(new Float32Array(3)).evaluate(t), r = b.p.rest.get(b.p.bones.Hips)?.[0]; return [v[0] - (r?.x ?? 0), v[2] - (r?.z ?? 0)];
  };
  const keepHome = (b: Body) => {
    if (b.state.startsWith("dive:")) return; const h = b.p.bones.Hips, r = b.p.rest.get(h)?.[0]; if (!h || !r) return;
    const dx = h.position.x - r.x, dz = h.position.z - r.z, lim = r.y * 0.09, d = Math.hypot(dx, dz); if (d > lim) { h.position.x = r.x + dx / d * lim; h.position.z = r.z + dz / d * lim; }
  };
  const startOnce = (b: Body, m: Man, a: Once, bl: Ball) => {
    const ci = info(a.clip); if (!ci || !b.play.has(a.clip)) return;
    const contact = ci.contact ?? 0, from = a.pin ? Math.max(0, contact - 0.05 + m.actT) : a.from ?? 0;
    b.play.play(a.clip, { fade: a.pin ? 0.06 : 0.12, from: Math.min(from, ci.duration * 0.9), speed: a.speed ?? 1, once: true });
    b.state = `once:${a.clip}`; b.left = Math.min(a.hold ?? 9, ci.duration - from); b.since = 0; b.off.set(0, 0, 0); b.offT = 0;
    let cp = ci.contactPoint as [number, number, number] | undefined;
    if (a.pin && cp && hyp(bl.x - m.x, bl.y - m.y) < 1.9) {
      const c = Math.cos(b.ys.yaw), s = Math.sin(b.ys.yaw), ra = rootAt(b, a.clip, contact); cp = [cp[0] - ra[0], cp[1], cp[2] - ra[1]]; V1.set(m.x - CX + (cp[0] * c + cp[2] * s) * b.sx, cp[1] * b.sy, m.y + (-cp[0] * s + cp[2] * c) * b.sx); V2.set(last.x, last.y, last.z).sub(V1);
      V2.y = a.full ? clamp(V2.y, -0.3, 0.5) : 0; const h = Math.hypot(V2.x, V2.z); const most = m.act === "chest" || m.act === "thigh" ? 0.12 : 0.6; if (h > most) { V2.x *= most / h; V2.z *= most / h; } b.off.copy(V2); b.offT = 0.42;
    }
  };
  /** His feet, when he has the ball at them (or has only just let it go). */
  const stepsOf = (b: Body, m: Man, s: Seen) => { const q = b.legs ? s.steps?.find((x) => x.id === m.id) : undefined; return q && !m.gk && m.stun <= 0 && (s.owner === m.id || q.f.on === 3) && !b.state.startsWith("once:") ? q : null; };
  const animate = (b: Body, m: Man, s: Seen, dt: number) => {
    const sp = hyp(m.vx, m.vy), fresh = m.act !== b.act || m.actT < b.actT - 1e-6; b.act = m.act; b.actT = m.actT; b.since += dt;
    const g = m.gk;
    if (g && g.mode === "dive" && g.prog > 0 && g.t < 3) {
      const left = (m.team === 0) === (g.side > 0) ? "dive_right" : "dive_left"; // his own left or right (his goal is behind him)
      const base = left, hi = g.up > 0.55 ? `${base}_high` : g.up < 0.2 ? `${base}_low` : base, clip = b.play.has(hi) ? hi : base, ci = info(clip);
      if (ci) { const la = (ci.launch as number) ?? 0.12, re = ci.contact ?? 0.42; if (b.state !== `dive:${clip}`) { b.play.play(clip, { fade: 0.06, from: la, once: true }); b.state = `dive:${clip}`; b.left = ci.duration - la; } if (g.prog < 1) b.p.actions[clip].time = la + g.prog * (re - la); }
    } else {
      b.left -= dt; const feet = !!b.legs && s.owner === m.id && !!s.steps, o1 = fresh && m.actT < 0.3 && !(feet && m.act === "touch") ? onceFor(m.act, sp, s.ball.z) : null;
      if (o1) startOnce(b, m, o1, s.ball);
      else {
        const busy = b.state.startsWith("once:") || b.state.startsWith("dive:"), firm = FIRM.has(m.act);
        // a man running doesn't glide through the end of a kick
        const done = b.left <= 0 || busy && !firm && b.since > 0.3 && sp > 3.2;
        if (!busy || done) {
          const want = g?.mode === "hold" ? "hold" : m.keeper && sp < 2.4 ? "ready_shuffle" : !feet && s.owner === m.id && sp > 1.6 && sp < 6.4 && b.play.has("dribble_run") ? "dribble_run" : "loco";
          if (want !== b.state) {
            const f = busy && firm ? 0.35 : 0.2; b.state = want; if (want === "loco") b.play.loco(sp, { fade: f }); else if (want === "hold") b.play.play("throw_out", { fade: 0.2, from: 0.1, speed: 0 }); else b.play.play(b.play.has(want) ? want : "idle", { fade: f });
          }
        }
      }
      if (b.state === "loco") { b.play.loco(sp);
        // his arms and his run keep time with the touches: right foot forward as it meets the ball
        if (feet && sp > 0.7) { const f = s.steps!.find((x) => x.id === m.id)?.f, c = (b.play as unknown as { phase: { phase: number } }).phase; if (f) { let e = (f.ph / (Math.PI * 2) + 0.5 - c.phase) % 1; if (e > 0.5) e -= 1; if (e < -0.5) e += 1; c.phase = (c.phase + e * (1 - Math.exp(-dt * 14)) + 1) % 1; } }
      } else if (b.state === "dribble_run") { const a = b.p.actions.dribble_run; if (a) a.timeScale = clamp(sp / (((info("dribble_run")?.speed as number) || 4.6) * b.k), 0.6, 1.6); }
    }
    b.play.update(dt); b.p.mixer.update(dt); keepHome(b);
  };

  const place = (b: Body, m: Man, s: Seen, dt: number) => {
    const jumped = hyp(m.x - b.x, m.y - b.y) > 1.6; b.x = m.x; b.y = m.y;
    if (jumped) { b.ys.yaw = yawOf(m.face); b.ys.vel = 0; b.roll = b.pitch = 0; } else smoothYaw(b.ys, yawOf(m.face), dt, b.state.startsWith("once:") || b.state.startsWith("dive:") ? 0.05 : 0.09);
    // lean into turns, forward when he pushes off, back when he brakes
    const ax = dt > 0 ? (m.vx - b.vx) / dt : 0, ay = dt > 0 ? (m.vy - b.vy) / dt : 0; b.vx = m.vx; b.vy = m.vy; const f = m.face, fw = ax * Math.cos(f) + ay * Math.sin(f), sd = -ax * Math.sin(f) + ay * Math.cos(f), k = 1 - Math.exp(-dt * 8), sp = hyp(m.vx, m.vy);
    const quiet = b.state.startsWith("dive:") ? 0 : 1; b.roll += (clamp(sd / 9.8 * 0.42, -0.3, 0.3) * quiet * clamp(sp / 4, 0, 1) - b.roll) * k; b.pitch += (clamp(fw / 9.8 * 0.2, -0.13, 0.17) * quiet - b.pitch) * k;
    let pitch = b.pitch, roll = b.roll, lift = 0; const t = m.actT;
    if (m.act === "overhead" && t < 1.15) { const up = t < 0.12 ? 1 : clamp(1 - (t - 0.12) / 0.33, 0, 1), down = clamp((t - 0.75) / 0.4, 0, 1); pitch = -1.45 * (1 - down) ; lift = 0.25 + up * 0.85; if (down > 0) lift *= 1 - down; }
    if (m.act === "stumble" && t < 0.7) { const e = Math.sin(clamp(t / 0.7, 0, 1) * Math.PI); pitch += e * 0.42; roll += e * 0.2 * (m.id % 2 ? 1 : -1); }
    if (m.act === "feint" && t < 0.45) roll += Math.sin(t / 0.45 * Math.PI * 2) * 0.3;
    if (m.act === "stepover" && t < 0.6) roll += Math.sin(t / 0.6 * Math.PI * 2) * 0.3;
    if (m.act === "dragback" && t < 0.5) pitch -= Math.sin(t / 0.5 * Math.PI) * 0.26;
    if (m.act === "cut" && t < 0.45) { roll += Math.sin(t / 0.45 * Math.PI) * clamp(sd * 0.05, -0.42, 0.42); lift -= Math.sin(t / 0.45 * Math.PI) * 0.05; }
    if (m.act === "nutmeg" && t < 0.45) pitch += Math.sin(t / 0.45 * Math.PI) * 0.2;
    if (m.shield) pitch -= 0.13;
    if (m.stun > 0 && m.act === "none") pitch += 0.1;
    let kO = 0; if (b.offT > 0) { b.offT -= dt; kO = clamp(b.offT / 0.42, 0, 1); }
    // a keeper's dive goes as high as it has to
    if (m.gk && b.state.startsWith("dive:")) { const ci = info(b.state.slice(5)), a = b.p.actions[b.state.slice(5)], la = (ci?.launch as number) ?? 0.12, ln = (ci?.land as number) ?? 0.7, e = a ? clamp((a.time - la) / (ln - la), 0, 1) : 0, hy = (ci?.contactPoint?.[1] ?? 0.75) * b.sy; lift = Math.max(0, m.gk.tz - hy) * Math.sin(e * Math.PI); }
    b.p.root.position.set(m.x - CX + b.off.x * kO, b.off.y * kO + lift, m.y + b.off.z * kO); E1.set(pitch, b.ys.yaw, roll, "YXZ"); b.p.root.quaternion.setFromEuler(E1); void s; void Q1; void angDiff;
  };
  /** Small moves on top of the clips, only for men near enough to see. */
  const extras = (b: Body, m: Man, s: Seen) => {
    const t = m.actT, turn = (n: string, ax: [number, number, number], d: number) => turnBoneInBody(T, b.p, n, ax, d);
    if (m.act === "backheel" && t < 0.4) { const e = Math.sin(clamp(t / 0.4 + 0.25, 0, 1) * Math.PI); turn("RightUpLeg", [1, 0, 0], 32 * e); turn("RightLeg", [1, 0, 0], 70 * e); }
    else if (m.act === "outside" && t < 0.3) turn("RightFoot", [0, 1, 0], -30);
    else if (m.act === "stepover" && t < 0.6 && !b.legs) { const e = Math.sin(t / 0.6 * Math.PI); turn("RightUpLeg", [0, 1, 0], -34 * e); turn("RightUpLeg", [1, 0, 0], -26 * e); }
    else if (m.act === "dragback" && t < 0.5) { const e = Math.sin(t / 0.5 * Math.PI), z = Math.cos(t / 0.5 * Math.PI); turn("RightUpLeg", [1, 0, 0], -48 * e * z - 14 * e); turn("RightLeg", [1, 0, 0], 30 * e); turn("LeftArm", [0, 0, 1], 40 * e); turn("RightArm", [0, 0, 1], -40 * e); }
    else if (m.act === "nutmeg" && t < 0.35) turn("RightUpLeg", [1, 0, 0], -46 * Math.sin(t / 0.35 * Math.PI));
    else if (m.act === "cut" && t < 0.4) { const e = Math.sin(t / 0.4 * Math.PI); turn("RightUpLeg", [0, 1, 0], 36 * e); turn("RightLeg", [1, 0, 0], 30 * e); turn("LeftArm", [0, 0, 1], 34 * e); }
    else if (m.act === "throw-in" && t < 0.5) { const e = 1 - t / 0.5; turn("LeftArm", [1, 0, 0], -110 * e); turn("RightArm", [1, 0, 0], -70 * e); }
    if (m.shield) { turn("LeftArm", [0, 0, 1], 38); turn("RightArm", [0, 0, 1], -38); }
    // heads follow the ball; a tired man's drops
    if (b.state === "loco" || b.state === "ready_shuffle") { const d = clamp(angDiff(m.face, Math.atan2(s.ball.y - m.y, s.ball.x - m.x)), -1.1, 1.1); if (Math.abs(d) > 0.1 && s.owner !== m.id) turn("Head", [0, 1, 0], -d * 40); if (m.energy < 0.55 && hyp(m.vx, m.vy) < 2) turn("Spine", [1, 0, 0], (0.55 - m.energy) * 55); }
  };

  // ── size, quality, loop ──
  let W1 = 1, H1 = 1; const resize = () => { W1 = box.clientWidth || 1; H1 = box.clientHeight || 1; renderer.setSize(W1, H1, false); camera.aspect = W1 / H1; camera.updateProjectionMatrix(); }; resize();
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null; ro?.observe(box);
  // KEEPING IT SMOOTH: if frames come too slowly, draw fewer points. One way only, so it never hunts up and down.
  let ratio = renderer.getPixelRatio(), wait = 40; const base = ratio, times: number[] = [];
  const steady = (ms: number) => { if (wait > 0) { wait--; return; } if (ms > 250) return; times.push(ms); if (times.length < 40) return; const q = [...times].sort((a, b) => a - b), mid = q[20], slow = q[32]; times.length = 0; if ((mid > 18.5 || slow > 26) && ratio > Math.max(0.6, base * 0.5)) { ratio = Math.max(0.6, base * 0.5, ratio * clamp(17 / Math.max(mid, slow * 0.75), 0.72, 0.92)); renderer.setPixelRatio(ratio); resize(); wait = 25; } };
  let fn: ((dt: number, now: number) => void) | null = null, lastNow = 0, even = 1 / 60;
  // screens report times that wobble a little; evening them out is what makes running look smooth
  const frame = (now0?: number) => { const now = now0 ?? performance.now(), raw = Math.max(0, now - lastNow); lastNow = now; steady(raw); const dt = Math.min(0.05, raw / 1000); even = Math.abs(dt - even) < even * 0.7 ? even + (dt - even) * 0.12 : dt; fn?.(even, now); };

  let clock = 0;
  const draw = (s: Seen, mk: Marks, cam: Cam, dt: number) => {
    clock += dt; renderer.info.autoReset = false; renderer.info.reset();
    const shake = cam.shake > 0 ? cam.shake * 0.09 : 0; camera.position.set(cam.px - CX + Math.sin(clock * 71) * shake * 0.5, cam.pz + Math.sin(clock * 83 + 1) * shake * 0.5, cam.py); camera.lookAt(cam.lx - CX, cam.lz, cam.ly); if (Math.abs(camera.fov - cam.fov) > 0.02) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld(); const cx = camera.position.x, cz = camera.position.z, dir = camera.getWorldDirection(V1), dx = dir.x, dz = dir.z;
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i], m = s.men[i];
      const rx = m.x - CX - cx, rz = m.y - cz, d = Math.hypot(rx, rz), behind = rx * dx + rz * dz < -2.5;
      // anyone right in front of the lens steps out of the picture, so nobody blocks your view
      b.p.root.visible = !m.off && (m.you || Math.hypot(d, camera.position.y - 1) > (b.p.root.visible ? 3.6 : 4.3)); if (m.off) { M4.makeScale(0, 0, 0); shades.setMatrixAt(i, M4); continue; }
      { const h = b.p.root.position.y, len = 0.9 + m.tall * real.shade.long; E1.set(0, shA, 0); Q1.setFromEuler(E1); V2.set(1.05, 1, len); V3.set(m.x - CX + real.shade.x * (len * 0.5 - 0.42 + h), 0.015, m.y + real.shade.z * (len * 0.5 - 0.42 + h)); M4.compose(V3, Q1, V2); shades.setMatrixAt(i, M4); }
      b.owed += dt; b.n++;
      // far men move their limbs every other or every third frame; you can't tell
      const every = m.you || b.legs || m.act === "dive" ? 1 : behind ? 6 : d < 24 ? 1 : d < 46 ? 2 : 3;
      if (b.n % every === 0) { animate(b, m, s, b.owed); b.owed = 0; if (d < 26 && !behind) { place(b, m, s, dt); extras(b, m, s); b.legs?.fit(m, stepsOf(b, m, s), s.ball, b.sy, dt); continue; } }
      place(b, m, s, dt); b.legs?.fit(m, stepsOf(b, m, s), s.ball, b.sy, dt);
    }
    far.update(camera.position); shades.count = bodies.length; shades.instanceMatrix.needsUpdate = true;
    // the ball rolls the way it goes
    const bl = s.ball; V1.set(bl.x - CX, bl.z, bl.y); const mv = V1.distanceTo(last); if (mv > 1e-4 && mv < 3) { V2.subVectors(V1, last).cross(UP).normalize().negate(); if (V2.lengthSq() > 0) ball.rotateOnWorldAxis(V2, mv / 0.11); } last.copy(V1); ball.position.copy(V1);
    const bk = clamp(1 - bl.z / 7, 0.3, 1); blob.position.set(V1.x, 0.012, V1.z); blob.scale.setScalar(bk * (1 + (1 - bk) * 1.6)); blob.material.opacity = 0.36 * bk;
    // marks
    const y = s.men.find((m) => m.you)!, inv = camera.quaternion, away = (x: number, yy: number, z: number) => Math.hypot(x - camera.position.x, yy - camera.position.y, z - camera.position.z);
    youRing.visible = arrow.visible = mk.you && !y.off; if (mk.you) { const big = clamp(away(y.x - CX, 0, y.y) / 16, 1, 1.9); youRing.scale.setScalar(big); arrow.scale.setScalar(big); youRing.position.set(y.x - CX, 0.02, y.y); arrow.position.set(y.x - CX + Math.cos(y.face) * 0.86 * big, 0.02, y.y + Math.sin(y.face) * 0.86 * big); arrow.rotation.z = -y.face; }
    const lg = mk.lunge ? s.men[mk.lunge.id] : null; rivalRing.visible = !!lg && !lg.off; if (lg) { rivalRing.position.set(lg.x - CX, 0.02, lg.y); rivalRing.scale.setScalar(1 + mk.lunge!.k * 2.2); }
    ballRing.visible = !!mk.ballMark && bl.z < 6; if (ballRing.visible) { const k = clamp(away(V1.x, 0, V1.z) / 15, 1, 3); ballRing.position.set(V1.x, 0.022, V1.z); ballRing.scale.setScalar(k); ballRing.material.color.set(mk.ballColor ?? "#ffffff"); }
    ballTip.visible = !!mk.ballMark; if (mk.ballMark) { const k = clamp(away(V1.x, V1.y, V1.z) * 0.021, 0.2, 1.2), top = s.owner >= 0 && s.men[s.owner] ? Math.max(V1.y, s.men[s.owner].tall + 0.12) : V1.y + 0.4; const o2 = s.owner >= 0 ? s.men[s.owner] : null; ballTip.position.set(o2 ? o2.x - CX : V1.x, top + 0.1 + Math.abs(Math.sin(clock * 4)) * 0.1 * k, o2 ? o2.y : V1.z); ballTip.quaternion.copy(inv); ballTip.scale.setScalar(k); ballTip.material.color.set(mk.ballColor ?? "#ffffff"); }
    const H = mk.heads ?? []; chev.visible = H.length > 0; chev.count = Math.min(11, H.length); for (let i = 0; i < chev.count; i++) { const q = s.men[H[i].id], k = clamp(away(q.x - CX, 2, q.y) * 0.0155, 0.17, 0.8) * (H[i].pick ? 1.55 : 1); V2.set(k, k, k); V3.set(q.x - CX, q.tall + 0.22, q.y); M4.compose(V3, inv, V2); chev.setMatrixAt(i, M4); chev.setColorAt(i, C1.set(H[i].color)); } if (chev.count) { chev.instanceMatrix.needsUpdate = true; chev.instanceColor.needsUpdate = true; }
    lane.visible = laneTip.visible = !!mk.lane; if (mk.lane) { const a = mk.lane, ln = Math.hypot(a.x1 - a.x0, a.y1 - a.y0), an = Math.atan2(a.y1 - a.y0, a.x1 - a.x0); lane.position.set((a.x0 + a.x1) / 2 - CX, 0.018, (a.y0 + a.y1) / 2); lane.rotation.z = -an; lane.scale.set(Math.max(0.01, ln - 0.8), 0.14, 1); laneTip.position.set(a.x1 - CX, 0.02, a.y1); laneTip.scale.setScalar(1 + 0.08 * Math.sin(clock * 8)); lane.material.color.set(a.color); laneTip.material.color.set(a.color); }
    aimAt.visible = aimDot.visible = !!mk.aim; if (mk.aim) { aimAt.position.set(mk.aim.x - CX, mk.aim.z, mk.aim.y); aimAt.quaternion.copy(inv); aimAt.scale.setScalar(mk.aim.r); aimAt.material.color.set(mk.aim.color); aimDot.position.copy(aimAt.position); aimDot.quaternion.copy(inv); aimDot.material.color.set(mk.aim.color); }
    if (mk.trail && mv > 0.02) { tail.unshift(V1.x, V1.y, V1.z); tail.length = Math.min(tail.length, TR * 3); } else if (tail.length) tail.length -= 3; trail.visible = tail.length > 0; trail.count = tail.length / 3; for (let i = 0; i < trail.count; i++) { const k = 1 - i / TR; M4.makeScale(k, k, k).setPosition(tail[i * 3], tail[i * 3 + 1], tail[i * 3 + 2]); trail.setMatrixAt(i, M4); } if (trail.count) trail.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < rings.length; i++) { const r = rings[i], q = mk.rings[i]; r.visible = !!q; if (!q) continue; r.position.set(q.x - CX, 0.025, q.y); r.scale.setScalar(q.r * (1 + 0.05 * Math.sin(clock * 7))); r.material.color.set(q.color); r.material.opacity = q.a; }
    const n = Math.min(DOTS, mk.path.length); dots.count = n; for (let i = 0; i < n; i++) { const q = mk.path[i], sc = 0.75 + (1 - i / n) * 0.5 + (i === n - 1 ? 1.4 : 0); M4.makeScale(sc, sc, sc).setPosition(q.x - CX, Math.max(0.05, q.z), q.y); dots.setMatrixAt(i, M4); } if (n) { dots.instanceMatrix.needsUpdate = true; dots.material.color.set(mk.pathColor); }
    if (drops) { const a = drops.geometry.attributes.position.array as Float32Array; for (let i = 0; i < a.length; i += 6) { let y1 = a[i + 1] - 15 * dt; if (y1 < 0) y1 += 14; a[i + 1] = y1; a[i + 4] = y1 + 0.55; } drops.geometry.attributes.position.needsUpdate = true; drops.position.set(cx + dx * 13, 0, cz + dz * 13); }
    real.update(dt, camera, mk.excite ?? 0); renderer.setRenderTarget(null); renderer.render(scene, camera);
  };
  if (o.isDead()) { real.dispose(); release(root); throw abandonedSceneError(); }
  // draw everything once from every kind of camera while the loading screen is up, so nothing stalls mid-match
  o.onStep?.("Kick-off", 0.94);
  { const mk: Marks = { path: [{ x: CX, y: L / 2, z: 0.2 }, { x: CX, y: L / 2 - 1, z: 0.4 }], pathColor: "#ffffff", rings: rings.map((_: unknown, i: number) => ({ x: CX + i, y: L / 2, r: 1, color: "#ffffff", a: 0.5 })), you: true, rival: -1, heads: [{ id: 9, color: "#fff", pick: true }], lane: { x0: CX, y0: 50, x1: CX + 3, y1: 45, color: "#fff" }, aim: { x: CX, z: 1, y: 0, r: 0.3, color: "#fff" }, lunge: { id: 12, k: 1 }, ballMark: true, trail: true };
    const at = (px: number, py: number, pz: number, lx: number, ly: number, lz: number, fov: number): Cam => ({ px, py, pz, lx, ly, lz, fov, heading: 0, ready: true, mode: "close", shake: 0, yaw: 0 });
    for (const c of [at(CX, L / 2 + 10, 6, CX, L / 2 - 6, 1, 55), at(CX + 41, L / 2, 20, CX, L / 2, 0, 34), at(CX, L / 2 + 30, 27, CX, L / 2 - 5, 0, 52), at(CX - 2.6, -4.4, 1.6, CX, 20, 1, 52), at(CX, 103, 2, CX, L, 1, 58), at(CX, L / 2, 9, CX - 30, L / 2, 6, 100), at(CX, L / 2, 9, CX + 30, L / 2, 6, 100), at(CX, L / 2, 9, CX, 0, 6, 100), at(CX, L / 2, 9, CX, L, 6, 100)]) { draw(first, mk, c, 1 / 60); await new Promise((r) => setTimeout(r, 0)); if (o.isDead()) { real.dispose(); release(root); throw abandonedSceneError(); } } }
  o.onStep?.("Kick-off", 1);
  const near = new T.Vector3(), farV = new T.Vector3(), PV = new T.Vector3();
  return {
    draw,
    ground(sx, sy) { const nx = sx / W1 * 2 - 1, ny = 1 - sy / H1 * 2; near.set(nx, ny, -1).unproject(camera); farV.set(nx, ny, 1).unproject(camera); const dy = farV.y - near.y; if (dy >= -1e-6) return null; const k = -near.y / dy; return { x: near.x + (farV.x - near.x) * k + CX, y: near.z + (farV.z - near.z) * k }; },
    goal(sx, sy) { near.set(sx / W1 * 2 - 1, 1 - sy / H1 * 2, -1).unproject(camera); farV.set(sx / W1 * 2 - 1, 1 - sy / H1 * 2, 1).unproject(camera); const dz = farV.z - near.z; if (dz >= -1e-6) return null; const k = -near.z / dz; if (k < 0) return null; return { x: near.x + (farV.x - near.x) * k + CX, z: near.y + (farV.y - near.y) * k }; },
    screen(x, y, z) { PV.set(x - CX, z, y).project(camera); let px = (PV.x + 1) / 2 * W1, py = (1 - PV.y) / 2 * H1; const back = PV.z > 1; if (back) { px = W1 - px; py = H1 * 2; } return { x: px, y: py, off: back || px < 0 || px > W1 || py < 0 || py > H1 }; },
    cheer: (v) => real.cheer(v), net: (z, x, y, h) => real.net(z, x, y, h), size: () => ({ w: W1, h: H1 }),
    ...(process.env.NODE_ENV === "development" ? { scene, legs: () => bodies.find((b) => b.legs)?.legs } : {}),
    loop(f) { fn = f; lastNow = performance.now(); if (isOwner()) renderer.setAnimationLoop(f ? frame : null); },
    info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, tier, rung: "", ratio }),
    dispose() { fn = null; ro?.disconnect(); renderer.domElement.removeEventListener("webglcontextlost", onLost); if (isOwner()) renderer.setAnimationLoop(null); real.dispose(); nums.forEach((t) => t.dispose()); release(root); },
  };
}
