/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * LOOK H's STADIUM — a modern two-tier bowl round a 105 × 68 pitch, built in
 * code (no model to download):
 *
 *   - four stands, two tiers behind each goal and along each side, closed by
 *     corner sections; concrete steps, aisles every 14 m, a padded front wall
 *     and glass rails
 *   - the crowd: row after row of a real cheering crowd photo, every person
 *     tinted in the home or away colours (or left in a jacket), bobbing on
 *     their own beat and jumping on a goal
 *   - LED boards round the pitch and a ribbon board between the tiers (our own
 *     invented brands only), scrolling
 *   - roofs of ribbed metal on a deep white truss, with a row of floodlights
 *     under the leading edge (lit at night, with soft light shafts), and four
 *     corner masts
 *   - dugouts and a tunnel on the west side, corner flags that wave
 *   - goals with a real mesh net that bulges where the ball hits it
 *
 * Coordinates as the pitch: X across, Y up, Z out from the near goal line.
 */
import { BIG_BOARDS, BIG_GLOW, BIG_MATCH, BIG_PAINT, FULL, type GroundSize } from "./bigMatch";
import { boardsCanvas, street, type Street } from "./bigPaint";
import type { Quality3d } from "../../three3d/quality";
import type { TimeOfDay } from "./assets";
import { CROWD_LIGHT, CROWD_PLAY, PLAY_CROWD, crowdPeople, crowdSize, limbsFor, paintCrowd, shirtOf } from "./playCrowd";
import { PITCH_LEN, PITCH_HALF_W } from "./pitch";
import { mergeStaticByMaterial } from "../../three3d/perf";
import { tierLookNew } from "../../three3d/tierLook";

/**
 * 3D quality look New, round 2 (12 Oct 2026): Medium draws 1.5 pixels a point
 * (High 2), so the far crowd and boards take a softer mip level. A small negative
 * mip bias picks the sharper level: no extra reads (the same one read a pixel),
 * only a few more texture-cache misses on those two materials. Seen on the
 * round-2 stills (Medium round 1 vs round 2). Not tried: −1 (likely shimmer as the crowd bobs).
 */
/**
 * The goal frame's size (× real), fixed for a whole match: the 3D match sets it from
 * MATCH_SCALES (style3d/match2dCam.ts) before it builds its stadium, and puts it back to 1
 * when it closes. Every other scene builds true-size goals. The pitch lines are not scaled.
 */
let arenaGoalScale = 1;
export function setArenaGoalScale(s: number): void { arenaGoalScale = s > 0 ? s : 1; }

/** Round 3: the goal net fades to a flat haze where its cells get too small to draw (Medium, New look). */
export const netFade = (tier: Quality3d) => tier === "medium" && tierLookNew();
/** Cells per pixel where the fade starts / is complete (a cell ~7 px → ~2 px wide). */
export const NET_FADE: [number, number] = [0.15, 0.45];
/** The net's see-through-ness once faded: about what its lines cover, seen from afar on High. */
export const NET_FAR_ALPHA = 0.05;
/** At most this much faded: a trace of the mesh stays, the bands drop to under a third. */
export const NET_FADE_MAX = 0.7;
export const crowdMipBias = (tier: Quality3d) => (tier === "medium" && tierLookNew() ? -0.5 : 0);

const GOAL_W = 7.32, GOAL_H = 2.44, NET_D = 2.0;

/**
 * PLAY VIEW (25 Dec 2026): the stadium as the match's own camera needs it (style3d/gameCam.ts: low, behind the
 * ball, the goal end across the top of a phone). Off for everything else that borrows this stadium.
 *   - the stand's front is a solid low wall with a pale edge; the metre of glass over the front rows read as a
 *     white strip lying across the crowd
 *   - the goal is the clearest thing there: a white net with a wider mesh and thicker cord that turns into an even
 *     white veil far off (never into nothing), and posts a touch thicker. The thickness is added on the OUTSIDE,
 *     so the mouth the match scores in stays 7.32 x 2.44 (RUL-3D-006)
 *   - the boards right behind the goal are turned down, the rest of the ring stays lit
 */
export const PLAY_VIEW = {
  /** The front wall and its pale edge (metres). */
  wall: 1.5, cap: 0.09,
  /** The posts' radius (the match's own is 0.06). */
  post: 0.085,
  /** One net cell (metres), the cord as a share of a cell, and the veil between the cords (0..1 see-through). */
  cell: 0.2, cord: 0.1, veil: 0.12,
  /** How much the net lights itself (0.3 elsewhere). */
  netGlow: 0.62,
  /** The boards behind the goal: this bright out to `near` metres from its middle, back to full by `far`. */
  board: 0.34, near: 7, far: 13,
  /** The crowd's picture, read this many mip levels softer (it is behind the goal, not beside it). The people themselves: playCrowd.ts. */
  crowdSoft: 0,
  /** The sky, a share of its own brightness: over the stands' corners it was the brightest thing in the picture, a plain white. Blue with clouds by day, an evening sky at golden hour. */
  sky: { day: 0.4, golden: 0.14, night: 1 } as Record<TimeOfDay, number>,
};

function rand(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export interface ArenaColours { home: string; home2: string; away: string; /** The away end's other colour (the match's own camera only). */ away2?: string }

export interface Arena {
  group: any;
  /** Crowd excitement 0..1 (a goal: 1, falling back by itself). */
  cheer(v: number): void;
  /** Floodlights on or off; `tod` when it is known (golden hour is not night, and not day either). */
  setNight(on: boolean, tod?: TimeOfDay): void;
  setColours(c: ArenaColours): void;
  /** The vivid look (look.ts RealLookOptions.vivid): more of the crowd in club colours, stronger colour. */
  setVivid?(on: boolean): void;
  update(dt: number, ball?: { x: number; y: number; z: number; vx: number; vy: number; vz: number }): void;
  /**
   * THE SAME STADIUM ROUND A BIGGER PITCH (dribblePitch.ts), ahead and in small steps: each step is a few ms at most. The same paints,
   * crowd picture and boards as this one, so nothing new is drawn with; only its shapes are its own. Not shown until `showWide`.
   */
  wide?(ground: { halfW: number; len: number }): Generator<void, void>;
  /** Which of the two is there (false: the real pitch's own). */
  showWide?(on: boolean): void;
  dispose(): void;
}

/** One stadium's own shapes: what stands round one size of pitch. */
interface Lay { G: any; disp: any[]; nets: any[]; flags: any[]; shafts: any; glare: any; homes: Street | null }

interface Tier { z0: number; y0: number; rows: number; depth: number; rise: number }

const CROWD_HEAD = /* glsl */ `
attribute float aTeam;
attribute float aShade;
varying float vTeam;
varying float vShade;`;
const CROWD_FRAG_HEAD = /* glsl */ `
varying float vTeam;
varying float vShade;
uniform float uTime, uBob, uCheer, uLit, uMipBias, uVivid;
uniform vec3 uHome, uHome2, uAway;
float ch(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.743); }`;
const CROWD_MAP = /* glsl */ `
{
  vec2 cuv = vMapUv;
  float pc = floor(cuv.x * 22.0);
  float pr = floor(cuv.y * 5.0);
  float hs = ch(vec2(pc, pr) + vec2(vTeam * 13.0, 0.0));
  float beat = uTime * (4.5 + 3.5 * hs) + hs * 6.283;
  float hop = sin(beat) * (0.25 + 0.75 * hs);
  float jump = max(0.0, sin(uTime * 9.0 + hs * 6.283)) * uCheer;
  cuv.y -= (hop * uBob * 0.006 + jump * 0.03);
  vec4 tc = texture2D(map, cuv, uMipBias);
  float mx = max(tc.r, max(tc.g, tc.b)), mn = min(tc.r, min(tc.g, tc.b));
  float sat = (mx - mn) / max(mx, 1e-3);
  float lum = dot(tc.rgb, vec3(0.3333));
  float cloth = (1.0 - smoothstep(0.14, 0.32, sat)) * smoothstep(0.03, 0.2, lum);
  vec3 kit = vTeam > 0.5 ? uAway : (hs < 0.58 ? uHome : uHome2);
  float wears = hs < mix(0.8, 0.94, uVivid) ? 1.0 : 0.0;
  tc.rgb = mix(tc.rgb, kit * (0.2 + lum * mix(2.4, 2.9, uVivid)), cloth * wears * mix(0.92, 0.97, uVivid));
  // the vivid look: the shirts in the stands a touch more saturated (a sea of club colour)
  float tl = dot(tc.rgb, vec3(0.299, 0.587, 0.114));
  tc.rgb = max(vec3(0.0), mix(vec3(tl), tc.rgb, 1.0 + 0.35 * uVivid));
  diffuseColor *= vec4(tc.rgb * vShade * uLit, 1.0);
}`;

function netCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  g.strokeStyle = "#ffffff"; g.lineWidth = 7;
  g.beginPath(); g.moveTo(0, 32); g.lineTo(32, 0); g.lineTo(64, 32); g.lineTo(32, 64); g.closePath(); g.stroke();
  return c;
}

/** Play view: square cells, one cord each way, a thin white veil between (its far-off average stays white). */
function playNetCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = `rgba(255,255,255,${PLAY_VIEW.veil})`; g.fillRect(0, 0, 128, 128);
  const w = Math.round(128 * PLAY_VIEW.cord);
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, w); g.fillRect(0, 0, w, 128);
  return c;
}

function roofCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#b8bec6"; g.fillRect(0, 0, 64, 256);
  for (let x = 0; x < 64; x += 8) {
    const gr = g.createLinearGradient(x, 0, x + 8, 0);
    gr.addColorStop(0, "#8e959e"); gr.addColorStop(0.45, "#d4d9df"); gr.addColorStop(1, "#9aa1aa");
    g.fillStyle = gr; g.fillRect(x, 0, 8, 256);
  }
  const r = rand(4);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(60,50,40,${0.04 + r() * 0.06})`; g.fillRect(r() * 64, r() * 256, 2 + r() * 10, 20 + r() * 60); }
  return c;
}

function concreteCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#8a8d92"; g.fillRect(0, 0, 128, 128);
  const r = rand(9);
  for (let i = 0; i < 900; i++) { const v = 110 + Math.floor(r() * 60); g.fillStyle = `rgba(${v},${v},${v + 4},0.25)`; g.fillRect(r() * 128, r() * 128, 1 + r() * 2, 1 + r() * 2); }
  return c;
}

type ArenaOptions = { colours?: ArenaColours; looseGoal?: boolean; /** Round a bigger pitch (dribblePitch.ts). */ ground?: { halfW: number; len: number }; skip?: ("N" | "S" | "W" | "E")[]; merge?: (gs: any[], useGroups?: boolean) => any; /** Seen from the match's playing camera (PLAY_VIEW). */ play?: boolean; /** The Big match look (bigMatch.ts): how big this ground is. */ big?: GroundSize };

export function buildArena(T: any, tier: Quality3d, maps: { crowd: any; led: any }, o: ArenaOptions = {}): Arena {
  const steps = arenaSteps(T, tier, maps, o);
  for (;;) { const s = steps.next(); if (s.done) return s.value as Arena; }
}

/** The build, a step at a time. `paints`: the first stadium's own materials, for a second one that shares them; it gives back its shapes only. */
function* arenaSteps(T: any, tier: Quality3d, maps: { crowd: any; led: any }, o: ArenaOptions, paints?: Map<string, any>): Generator<void, Arena | Lay> {
  const play = !!o.play, big = play ? o.big ?? null : null;
  const W = o.ground?.halfW ?? PITCH_HALF_W, L = o.ground?.len ?? PITCH_LEN;
  const G = new T.Group();
  G.name = paints ? "h-arena-wide" : "h-arena-own";
  const disp: any[] = [];
  const keep = <X>(x: X) => { disp.push(x); return x; };
  /** A paint or a picture, made once: the second stadium takes the first one's. */
  const pots = paints ?? new Map<string, any>();
  const once = <X>(name: string, make: () => X): X => { if (!pots.has(name)) { if (paints) throw new Error(`arena: no ${name} to share`); pots.set(name, make()); } return pots.get(name); };
  const skip = new Set(o.skip ?? []);
  const hi = tier !== "low";
  // the match's camera stands on the grass: a low evening sun laid the stands' shadow over all of it, so your player's
  // feet stood on near-black grass (25 Dec 2026). There they throw none; the baked shade (lights.ts) is a light tint of it
  const cast = hi && !play;
  const r = rand(17);
  const colours: ArenaColours = o.colours ?? { home: "#c8102e", home2: "#f2f2f2", away: "#1d4ed8" };

  const canvasTex = (c: HTMLCanvasElement, srgb = true) => {
    const t = keep(new T.CanvasTexture(c));
    t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  const concreteMap = once("concreteMap", () => canvasTex(concreteCanvas()));
  concreteMap.repeat.set(0.25, 0.25);
  const concrete = once("concrete", () => keep(new T.MeshStandardMaterial({ color: big ? BIG_PAINT.steps : "#9a9ea4", map: concreteMap, roughness: 0.92 })));
  const darkConcrete = once("darkConcrete", () => keep(new T.MeshStandardMaterial({ color: big ? BIG_PAINT.dark : "#3a3d43", roughness: 0.9 })));
  const steel = once("steel", () => keep(new T.MeshStandardMaterial({ color: "#e9edf1", roughness: 0.38, metalness: 0.6 })));
  const roofMap = once("roofMap", () => canvasTex(roofCanvas()));
  const roofMat = once("roofMat", () => keep(new T.MeshStandardMaterial({ color: "#ffffff", map: roofMap, roughness: 0.42, metalness: 0.55 })));
  const glass = once("glass", () => keep(new T.MeshStandardMaterial({ color: "#bcd6e6", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false })));
  const padding = once("padding", () => keep(new T.MeshStandardMaterial({ color: big ? BIG_PAINT.wall : "#3b4a5e", roughness: 0.7 })));
  const lampOff = new T.Color("#dfe4ea"), lampOn = new T.Color(14, 14, 12.5);
  const lampMat = once("lampMat", () => keep(new T.MeshBasicMaterial({ color: lampOff.clone(), toneMapped: true })));
  // what hangs over the seats (roof, truss, masts, lamps): a turned 3D match camera standing over a
  // stand clips only these, and keeps the seats under it (style3d/engineView.ts clipArenaNearSide)
  for (const m of [steel, roofMat, lampMat]) m.userData.overhead = true;

  // ── the crowd material ──
  /** People drawn here and now, no download (playCrowd.ts). */
  const crowdPicture = () => {
    const c = document.createElement("canvas"), z = crowdSize();
    c.width = z.w; c.height = z.h;
    paintCrowd(c.getContext("2d")!);
    const t = canvasTex(c); t.anisotropy = tier === "low" ? 4 : 8;
    return t;
  };
  const cu: Record<string, { value: any }> = paints ? pots.get("cu") : {
    uTime: { value: 0 }, uBob: { value: 1 }, uCheer: { value: 0 }, uLit: { value: 1 }, uMipBias: { value: play ? PLAY_VIEW.crowdSoft : crowdMipBias(tier) }, uVivid: { value: 0 }, uCalm: { value: 0 },
    uHome: { value: new T.Color(colours.home) }, uHome2: { value: new T.Color(colours.home2) }, uAway: { value: new T.Color(colours.away) },
  };
  pots.set("cu", cu);
  // the match's own camera: people drawn for it, with a light of their own (playCrowd.ts)
  if (play && !paints) Object.assign(cu, { uAway2: { value: new T.Color("#ffffff") }, uFloor: { value: new T.Vector3() }, uGain: { value: new T.Vector3() }, uSkin: { value: new T.Vector2(1, 1) }, uToe: { value: 1 }, uCoats: { value: big ? 1 : 0 } });
  const clubs = (c: ArenaColours) => {
    const put = (into: any, hex: string) => { into.set(hex); if (play) into.setRGB(...shirtOf([into.r, into.g, into.b])); };
    put(cu.uHome.value, c.home); put(cu.uHome2.value, c.home2); put(cu.uAway.value, c.away); if (play) put(cu.uAway2.value, c.away2 ?? "#ffffff");
  };
  if (!paints) clubs(colours);
  /** How bright the crowd is: by the time of day, the vivid look and the match's own camera. */
  const crowdLight = () => {
    // at night the stands sit darker than the floodlit pitch (0.62 until 17 Dec 2026: the crowd read grey-white,
    // lit like an afternoon; a floodlit crowd is a darker band round a bright pitch)
    cu.uLit.value = (night ? 0.42 : 1) * (cu.uVivid.value ? 1.18 : 1);
    if (play) { const l = big ? { ...CROWD_LIGHT[hour], ...BIG_MATCH[hour].crowd } : CROWD_LIGHT[hour]; cu.uFloor.value.set(...l.floor); cu.uGain.value.set(...l.gain); cu.uSkin.value.set(...l.skin); cu.uToe.value = l.toe; }
  };
  const crowdMat = once("crowdMat", () => keep(play ? new T.MeshBasicMaterial({ map: crowdPicture(), side: T.FrontSide }) : new T.MeshStandardMaterial({ map: maps.crowd, roughness: 0.95, side: T.FrontSide })));
  if (!paints) {
  crowdMat.userData.calm = cu.uCalm; // (engineView.ts: a ball on its way to you)
  crowdMat.onBeforeCompile = (sh: any) => {
    Object.assign(sh.uniforms, cu);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>\n${play ? CROWD_PLAY.vertHead : CROWD_HEAD}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${play ? CROWD_PLAY.vert : "vTeam = aTeam; vShade = aShade;"}`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\n${play ? CROWD_PLAY.fragHead : CROWD_FRAG_HEAD}`)
      .replace("#include <map_fragment>", play ? CROWD_PLAY.map : CROWD_MAP);
  };
  crowdMat.customProgramCacheKey = () => (play ? "h-crowd-play-v3" : "h-crowd-v1");
  }

  // ── LED boards ──
  const ledMats: any[] = once("ledMats", () => []);
  // One LED material per scroll speed (9 Oct 2026, lag): each board used to be a
  // six-material box (six draws) with its own texture copy. Now the box is plain
  // dark concrete (merged with the rest) and the screen is a plane whose UVs
  // carry the board's length, sharing its speed's material: a handful of draws in all.
  const ledBySpeed = once("ledBySpeed", () => new Map<number, any>());
  const ledMatFor = (speed: number) => {
    let m = ledBySpeed.get(speed);
    if (!m) {
      const t = big ? canvasTex(boardsCanvas(big === "small")) : keep(maps.led.clone());
      if (big) t.anisotropy = 8;
      t.wrapS = T.RepeatWrapping; t.needsUpdate = true;
      m = keep(new T.MeshBasicMaterial({ map: t, color: new T.Color(1.05, 1.05, 1.05), vertexColors: play }));
      const bias = crowdMipBias(tier);
      if (bias !== 0) {
        m.onBeforeCompile = (sh: any) => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `vec4 sampledDiffuseColor = texture2D( map, vMapUv, ${bias.toFixed(2)} );\ndiffuseColor *= sampledDiffuseColor;`); };
        m.customProgramCacheKey = () => `h-led-bias${bias}`;
      }
      m.userData.speed = speed;
      ledMats.push(m);
      ledBySpeed.set(speed, m);
    }
    return m;
  };
  const ledBoard = (len: number, h: number, scrollSpeed: number, lit?: (x: number) => number) => {
    const box = new T.Mesh(keep(new T.BoxGeometry(len, h, 0.18)), darkConcrete);
    const sg = keep(new T.PlaneGeometry(len, h, lit ? Math.round(len / 2) : 1));
    const uv = sg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (len / 13));
    if (play) {
      const at = sg.attributes.position, col = new Float32Array(at.count * 3);
      for (let i = 0; i < at.count; i++) col.fill(lit ? lit(at.getX(i)) : 1, i * 3, i * 3 + 3);
      sg.setAttribute("color", new T.BufferAttribute(col, 3));
    }
    sg.translate(0, 0, 0.11); // 2 cm clear of its box (1 mm until 25 Dec 2026: from the match's camera the black box ate holes in the adverts)
    const screen = new T.Mesh(sg, ledMatFor(scrollSpeed));
    box.add(screen);
    return box;
  };
  const boardRing = () => {
    // play view: turned down right behind the goal
    const behindGoal = (x: number) => { const k = Math.min(1, Math.max(0, (Math.abs(x) - PLAY_VIEW.near) / (PLAY_VIEW.far - PLAY_VIEW.near))); return PLAY_VIEW.board + (1 - PLAY_VIEW.board) * k * k * (3 - 2 * k); };
    const add = (len: number, x: number, z: number, ry: number, sp: number) => {
      const b = ledBoard(len, 1.0, sp, play && x === 0 ? behindGoal : undefined);
      b.position.set(x, 0.5, z); b.rotation.y = ry;
      b.castShadow = cast;
      G.add(b);
    };
    add(86, 0, -3.6, 0, 0.012); add(86, 0, L + 3.6, Math.PI, 0.012);
    add(L + 4, -W - 4.0, L / 2, Math.PI / 2, 0.009); add(L + 4, W + 4.0, L / 2, -Math.PI / 2, 0.009);
  };
  boardRing();

  // ── a stand: tiers, crowd, ribbon board, roof, truss, lamps ──
  const lampPos: { x: number; y: number; z: number; tx: number; tz: number }[] = [];
  const crowdP: number[] = [], crowdUV: number[] = [], crowdTeam: number[] = [], crowdShade: number[] = [], crowdIdx: number[] = [], crowdWave: number[] = [];
  const fans = once("fans", () => (play ? crowdPeople() : []));
  let lastStrip = -1;
  const pushQuad = (a: any, b: any, c: any, d: any, u0: number, u1: number, v0: number, v1: number, team: number, shade: number) => {
    const base = crowdP.length / 3;
    crowdP.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z);
    crowdUV.push(u0, v0, u1, v0, u1, v1, u0, v1);
    for (let i = 0; i < 4; i++) { crowdTeam.push(team); crowdShade.push(shade); }
    crowdIdx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const tmpM = new T.Matrix4();
  const trussBars: any[] = [];

  /**
   * One row of people for the match's own camera: whole people, one strip of the picture (playCrowd.ts), never the
   * strip of the row in front, every other row half a place along. An arm in the air or a scarf is a strip of its own
   * just in front, only in the stands you attack (`limbs`).
   */
  const full = big ? FULL[big] : 1;
  const fanRow = (len: number, t: Tier, i: number, under: boolean, aisle: number, block: number, opts: { team?: (x: number) => number; tunnelAt?: number; limbs?: (x: number) => boolean }) => {
    const { people: N, strips: K, manW, stripH } = PLAY_CROWD;
    const zf = t.z0 + i * t.depth + t.depth * 0.55, y0 = t.y0 + (i + 1) * t.rise - 0.04;
    const shade = 0.82 + 0.18 * (1 - i / t.rows) * (under ? 0.7 : 1);
    let k = Math.floor(r() * K); if (k === lastStrip) k = (k + 1) % K;
    lastStrip = k;
    for (let x = -len / 2 + 0.6; x < len / 2 - 0.6; x += block) {
      const xa = x + (i % 2 ? 0.16 : -0.16), xb = Math.min(len / 2 - 0.6, x + block - aisle) + (i % 2 ? 0.16 : -0.16);
      if (opts.tunnelAt !== undefined && under && i < 6 && Math.abs((xa + xb) / 2 - opts.tunnelAt) < 6) continue;
      const n = Math.round((xb - xa) / manW); if (n < 2) continue;
      if (full < 1 && r() > full) continue; // nobody in this stretch of the row
      const w = (xb - xa) / n, team = opts.team ? opts.team((xa + xb) / 2) : 0, uo = Math.floor(r() * N), beat = r() * 6.283;
      const p = (px: number, py: number, out = 0) => new T.Vector3(px, py, zf - out);
      // facing the pitch (-z): wind so the front face looks at -z
      pushQuad(p(xb, y0), p(xa, y0), p(xa, y0 + stripH), p(xb, y0 + stripH), (uo + n) / N, uo / N, k / K, (k + 1) / K, team, shade);
      crowdWave.push(...[0, 1, 2, 3].flatMap(() => [0, beat, 0]));
      if (!opts.limbs?.((xa + xb) / 2)) continue;
      for (let m = 0; m < n; m++) {
        const who = fans[k * N + ((uo + m) % N)], bits = limbsFor(who, r());
        if (!bits) continue;
        const mid = xa + (m + who.at) * w, lap = Math.floor((uo + m) / N), sway = r() * 6.283;
        for (const b of bits) {
          const dx = b.x1 - b.x0, dy = b.y1 - b.y0, l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * b.half, ny = (dx / l) * b.half;
          const at = (bx: number, by: number) => p(mid + bx, y0 + by, 0.03);
          const c = [at(b.x1 - nx, b.y1 - ny), at(b.x0 - nx, b.y0 - ny), at(b.x0 + nx, b.y0 + ny), at(b.x1 + nx, b.y1 + ny)];
          // a strip going to the left would show its back
          const [q0, q1, q2, q3] = (c[0].x - c[1].x) * (c[2].y - c[1].y) - (c[0].y - c[1].y) * (c[2].x - c[1].x) > 0 ? c : [c[3], c[2], c[1], c[0]];
          pushQuad(q0, q1, q2, q3, lap + b.u0, lap + b.u1, b.v0, b.v1, team, -(shade + (b.light ? 1 : 0)));
          for (const q of [q0, q1, q2, q3]) crowdWave.push(Math.max(0, q.y - y0 - 0.8), beat, sway);
        }
      }
    }
  };

  /** A stand in its own frame: x along it, z away from the pitch (front at z = 0), y up. */
  const stand = function* (len: number, tiers: Tier[], place: { x: number; z: number; ry: number }, opts: { team?: (x: number) => number; roof?: boolean; /** How high the roof stands over the last row (m), and how deep its truss is. */ over?: number; truss?: number; ribbon?: boolean; tunnelAt?: number; limbs?: (x: number) => boolean }) {
    const S = new T.Group();
    S.position.set(place.x, 0, place.z); S.rotation.y = place.ry;
    // front wall with padding
    const wallH = play ? PLAY_VIEW.wall : 1.1;
    const wall = new T.Mesh(keep(new T.BoxGeometry(len, wallH, 0.4)), padding);
    wall.position.set(0, wallH / 2, -0.2); wall.castShadow = cast; wall.receiveShadow = true; S.add(wall);
    if (play) {
      const cap = new T.Mesh(keep(new T.BoxGeometry(len, PLAY_VIEW.cap, 0.46)), concrete);
      cap.position.set(0, wallH + PLAY_VIEW.cap / 2, -0.2); cap.receiveShadow = true; S.add(cap);
    }
    let topY = 0, backZ = 0;
    for (let ti = 0; ti < tiers.length; ti++) {
      const t = tiers[ti];
      const shape = new T.Shape();
      shape.moveTo(t.z0, t.y0 - (ti ? 2.6 : t.y0));
      shape.lineTo(t.z0, t.y0);
      for (let i = 0; i < t.rows; i++) {
        shape.lineTo(t.z0 + i * t.depth, t.y0 + (i + 1) * t.rise);
        shape.lineTo(t.z0 + (i + 1) * t.depth, t.y0 + (i + 1) * t.rise);
      }
      const zEnd = t.z0 + t.rows * t.depth, yEnd = t.y0 + t.rows * t.rise;
      shape.lineTo(zEnd, t.y0 - (ti ? 2.6 : t.y0));
      shape.lineTo(t.z0, t.y0 - (ti ? 2.6 : t.y0));
      const geo = keep(new T.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false, steps: 1 }));
      geo.translate(0, 0, -len / 2);
      geo.rotateY(-Math.PI / 2);
      const m = new T.Mesh(geo, concrete);
      m.castShadow = cast; m.receiveShadow = true;
      S.add(m);
      // glass rail on the tier's front (play view: the wall does it below, a solid parapet above)
      if (!play) {
        const rail = new T.Mesh(keep(new T.BoxGeometry(len, 1.0, 0.04)), glass);
        rail.position.set(0, t.y0 + 0.5 + (ti ? 0 : 0.7), t.z0 - 0.05); S.add(rail);
      } else if (ti) {
        const rail = new T.Mesh(keep(new T.BoxGeometry(len, 0.55, 0.12)), darkConcrete);
        rail.position.set(0, t.y0 + 0.27, t.z0 - 0.05); S.add(rail);
      }
      // crowd, row by row, with aisles every 14 m (and a gap for the tunnel)
      const aisle = 1.3, block = 14;
      if (play) for (let i = 0; i < t.rows; i++) { yield; fanRow(len, t, i, ti === 0 && tiers.length > 1, aisle, block, opts); }
      else for (let i = 0; i < t.rows; i++) {
        const zf = t.z0 + i * t.depth + t.depth * 0.55;
        const y0 = t.y0 + (i + 1) * t.rise - 0.04, y1 = y0 + 1.2;
        const v0 = 0.02 + r() * 0.72, v1 = v0 + 0.21;
        // the upper rows under the overhang and roof sit in shade
        const shade = 0.82 + 0.18 * (1 - i / t.rows) * (ti === 0 && tiers.length > 1 ? 0.7 : 1);
        for (let x = -len / 2 + 0.6; x < len / 2 - 0.6; x += block) {
          const xa = x, xb = Math.min(len / 2 - 0.6, x + block - aisle);
          if (opts.tunnelAt !== undefined && ti === 0 && i < 6 && Math.abs((xa + xb) / 2 - opts.tunnelAt) < 6) continue;
          if (xb - xa < 1) continue;
          const team = opts.team ? opts.team((xa + xb) / 2) : 0;
          const uo = r() * 4;
          const p = (x: number, y: number) => new T.Vector3(x, y, zf);
          // facing the pitch (−z): wind so the front face looks at −z
          pushQuad(p(xb, y0), p(xa, y0), p(xa, y1), p(xb, y1), uo + xb / 15, uo + xa / 15, v0, v1, team, shade);
        }
      }
      // place this stand's crowd into world space later (S matrix): record S
      topY = yEnd; backZ = zEnd;
      // ribbon board on the upper tier's front
      if (ti === 1 && opts.ribbon) {
        const rb = ledBoard(len, 1.3, -0.006);
        rb.position.set(0, t.y0 - 1.0, t.z0 - 0.15); rb.rotation.y = Math.PI;
        S.add(rb);
      }
    }
    yield;
    // back wall
    const over = opts.over ?? 6.5, bh = topY + (big && opts.roof === false ? 1.1 : over - 0.5);
    const bw = new T.Mesh(keep(new T.BoxGeometry(len, bh, 0.5)), darkConcrete);
    bw.position.set(0, bh / 2, backZ + 0.3); bw.castShadow = cast; S.add(bw);
    if (opts.roof !== false) {
      const front = 3.5, roofY = topY + over;
      const depth = backZ + 1 - front;
      const roof = new T.Mesh(keep(new T.BoxGeometry(len + 1, 0.45, depth)), roofMat);
      roof.material = roofMat;
      if (!paints) roofMap.repeat.set(len / 8, depth / 32); // (one picture for all the roofs: the first stadium's say)
      roof.position.set(0, roofY, front + depth / 2);
      roof.rotation.x = -0.06;
      roof.castShadow = cast; roof.receiveShadow = true;
      S.add(roof);
      // the truss along the leading edge: top and bottom chords, diagonals
      const tH = opts.truss ?? 2.6, ty = roofY + 0.1 - front * Math.sin(0.06);
      const chord = (y: number, z: number) => { const c = new T.Mesh(keep(new T.BoxGeometry(len + 1, 0.22, 0.22)), steel); c.position.set(0, y, z); S.add(c); };
      chord(ty, front); chord(ty - tH, front + 0.8); chord(ty - tH, front - 0.6);
      for (let x = -len / 2; x <= len / 2 + 1e-6; x += 3) {
        const diag = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => {
          const a = new T.Vector3(x0, y0, z0), b = new T.Vector3(x1, y1, z1);
          trussBars.push({ a, b, s: S });
        };
        diag(x, ty, front, x + 1.5, ty - tH, front + 0.8);
        diag(x + 1.5, ty - tH, front + 0.8, x + 3, ty, front);
        diag(x, ty, front, x + 1.5, ty - tH, front - 0.6);
        // a lamp every 6 m under the leading edge
        if (Math.round((x + len / 2) / 3) % 2 === 0) lampPos.push({ x, y: ty - tH - 0.35, z: front, tx: x * 0.6, tz: -18, s: S } as any);
      }
      // columns at the back
      for (let x = -len / 2; x <= len / 2 + 1e-6; x += len / 4) {
        const c = new T.Mesh(keep(new T.BoxGeometry(0.6, roofY, 0.6)), darkConcrete);
        c.position.set(x, roofY / 2, backZ + 1); S.add(c);
      }
    }
    // tunnel: a dark mouth in the front wall with a white canopy
    if (opts.tunnelAt !== undefined) {
      const mouth = new T.Mesh(keep(new T.BoxGeometry(4.2, 2.8, 3)), once("mouth", () => keep(new T.MeshStandardMaterial({ color: "#0b0d10", roughness: 1 }))));
      mouth.position.set(opts.tunnelAt, 1.4, 1.2); S.add(mouth);
      const canopy = new T.Mesh(keep(new T.CylinderGeometry(2.4, 2.4, 6, 18, 1, true, 0, Math.PI)), once("canopy", () => keep(new T.MeshStandardMaterial({ color: "#f4f5f7", roughness: 0.6, side: T.DoubleSide }))));
      canopy.rotation.z = Math.PI / 2; canopy.rotation.y = Math.PI / 2;
      canopy.position.set(opts.tunnelAt, 0.4, -3); canopy.castShadow = cast; S.add(canopy);
    }
    G.add(S);
    return S;
  };

  // Behind each goal: two tiers. Along the sides: two tiers. The camera's end (S) is lower.
  const two: Tier[] = [{ z0: 0.4, y0: 1.1, rows: 20, depth: 0.82, rise: 0.4 }, { z0: 14.5, y0: 12.2, rows: 17, depth: 0.86, rise: 0.56 }];
  const gapEnd = 4.9, gapSide = 6.0;
  /** Every other size than the bowl: one full tier all round, or a few steps with one little stand on halfway. */
  const tiers: Tier[] = big === "mid" ? [{ z0: 0.4, y0: 1.1, rows: 21, depth: 0.82, rise: 0.45 }] : big === "small" ? [{ z0: 0.4, y0: 0.7, rows: 6, depth: 0.8, rise: 0.32 }] : two;
  const small = big === "small", low = big === "mid" ? { over: 4.6, truss: 1.7 } : {};
  const stands: { S: any; first: number; last: number }[] = [];
  /** Every stand of this ground, in the order they are built. */
  const plan: Parameters<typeof stand>[] = [];
  if (!skip.has("N")) { plan.push([2 * W + 2 * gapSide, tiers, { x: 0, z: -gapEnd, ry: Math.PI }, { ...low, roof: !small, ribbon: true, limbs: () => true }]); }
  if (!skip.has("S")) { plan.push([2 * W + 2 * gapSide, tiers, { x: 0, z: L + gapEnd, ry: 0 }, { ...low, roof: !small, ribbon: true, team: () => 1 }]); }
  if (!skip.has("W") && small) {
    // the main stand on halfway, and the same steps either side of it
    const at = { x: -W - gapSide, ry: -Math.PI / 2 }, wing = (L + 2 * gapEnd - 42) / 2;
    plan.push([40, [{ z0: 0.4, y0: 1.2, rows: 9, depth: 0.82, rise: 0.42 }], { ...at, z: L / 2 }, { over: 3.4, truss: 1.1, tunnelAt: 0, limbs: () => false }]);
    for (const k of [-1, 1]) { plan.push([wing, tiers, { ...at, z: L / 2 + k * (21 + wing / 2) }, { roof: false, limbs: () => hi && k < 0 }]); }
  } else if (!skip.has("W")) { plan.push([L + 2 * gapEnd, tiers, { x: -W - gapSide, z: L / 2, ry: -Math.PI / 2 }, { ...low, ribbon: true, tunnelAt: 0, limbs: (x) => hi && x < 30 - L / 2 }]); }
  if (!skip.has("E")) { plan.push([L + 2 * gapEnd, tiers, { x: W + gapSide, z: L / 2, ry: Math.PI / 2 }, { ...low, roof: !small, ribbon: true, team: (x) => (x > L / 2 - 14 ? 1 : 0), limbs: (x) => hi && x > L / 2 - 30 }]); }
  // corners: one tier, turned 45°, closing the bowl
  const one: Tier[] = [{ z0: 0.4, y0: 1.4, rows: big === "mid" ? 15 : 22, depth: 0.82, rise: 0.44 }];
  if (!small) for (const [cx, cz, ry] of [[-W - gapSide, -gapEnd, -Math.PI * 0.75], [W + gapSide, -gapEnd, Math.PI * 0.75], [-W - gapSide, L + gapEnd, -Math.PI * 0.25], [W + gapSide, L + gapEnd, Math.PI * 0.25]] as const) {
    plan.push([18, one, { x: cx + Math.sin(ry) * 4, z: cz + Math.cos(ry) * 4, ry }, { roof: false, team: () => (cz > L / 2 ? 1 : 0), limbs: () => hi && cz < L / 2 }]);
  }
  for (const one of plan) {
    const first = crowdP.length / 3, steps = stand(...one);
    let S: any = null;
    for (;;) { const s = steps.next(); if (s.done) { S = s.value; break; } yield; }
    stands.push({ S, first, last: crowdP.length / 3 });
  }

  // the crowd: every stand's quads into world space, one mesh
  G.updateMatrixWorld(true);
  const v = new T.Vector3();
  for (const s of stands) {
    yield;
    for (let i = s.first; i < s.last; i++) {
      if (i % 20000 === 19999) yield;
      v.set(crowdP[i * 3], crowdP[i * 3 + 1], crowdP[i * 3 + 2]).applyMatrix4(s.S.matrixWorld);
      crowdP[i * 3] = v.x; crowdP[i * 3 + 1] = v.y; crowdP[i * 3 + 2] = v.z;
    }
  }
  const cg = keep(new T.BufferGeometry());
  yield;
  cg.setAttribute("position", new T.Float32BufferAttribute(crowdP, 3));
  yield;
  cg.setAttribute("uv", new T.Float32BufferAttribute(crowdUV, 2));
  yield;
  cg.setAttribute("aTeam", new T.Float32BufferAttribute(crowdTeam, 1));
  yield;
  cg.setAttribute("aShade", new T.Float32BufferAttribute(crowdShade, 1));
  if (play) cg.setAttribute("aWave", new T.Float32BufferAttribute(crowdWave, 3));
  yield;
  cg.setIndex(crowdIdx);
  yield;
  if (!paints || !play) cg.computeVertexNormals(); // (the match's crowd has its own light: nothing reads them)
  yield;
  const crowd = new T.Mesh(cg, crowdMat);
  crowd.receiveShadow = true;
  crowd.name = "h-crowd";
  G.add(crowd);

  // the trusses, one instanced draw
  if (trussBars.length) {
    const bar = keep(new T.CylinderGeometry(0.07, 0.07, 1, 5));
    bar.translate(0, 0.5, 0);
    const im = new T.InstancedMesh(bar, steel, trussBars.length);
    const up = new T.Vector3(0, 1, 0), q = new T.Quaternion(), sc = new T.Vector3();
    trussBars.forEach((b, i) => {
      const a = b.a.clone().applyMatrix4(b.s.matrixWorld), c = b.b.clone().applyMatrix4(b.s.matrixWorld);
      const d = c.clone().sub(a);
      q.setFromUnitVectors(up, d.clone().normalize());
      sc.set(1, d.length(), 1);
      tmpM.compose(a, q, sc);
      im.setMatrixAt(i, tmpM);
    });
    im.castShadow = cast;
    G.add(im);
  }

  // roof lamps (one instanced draw) and their light shafts (night)
  const lampGeo = keep(new T.BoxGeometry(1.5, 0.5, 0.9));
  const lamps = new T.InstancedMesh(lampGeo, lampMat, Math.max(1, lampPos.length));
  const shaftGeo = keep(new T.ConeGeometry(1, 1, 18, 1, true));
  shaftGeo.translate(0, -0.5, 0);
  const shaftTex = once("shaftTex", () => {
    const c = document.createElement("canvas"); c.width = 4; c.height = 64;
    const g = c.getContext("2d")!; const gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.35, "rgba(255,255,255,0.25)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
    const t = keep(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; return t;
  });
  const shaftMat = once("shaftMat", () => keep(new T.MeshBasicMaterial({ map: shaftTex, color: "#cfdcff", transparent: true, opacity: 0.04, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })));
  const shafts = new T.InstancedMesh(shaftGeo, shaftMat, Math.max(1, lampPos.length));
  {
    const q = new T.Quaternion(), sc = new T.Vector3(1, 1, 1), p = new T.Vector3(), t = new T.Vector3(), dn = new T.Vector3(0, -1, 0);
    lampPos.forEach((lp: any, i) => {
      p.set(lp.x, lp.y, lp.z).applyMatrix4(lp.s.matrixWorld);
      t.set(lp.x * 0.7, 0, lp.z - 26).applyMatrix4(lp.s.matrixWorld);
      t.y = 0;
      const d = t.clone().sub(p);
      q.setFromUnitVectors(new T.Vector3(0, 0, 1), d.clone().setY(0).normalize());
      tmpM.compose(p, q, sc);
      lamps.setMatrixAt(i, tmpM);
      // the shaft: a long thin cone from the lamp towards the pitch
      const len = d.length() * 0.6;
      // the cone's tip is at the lamp and it opens down its own −y: aim −y along d
      q.setFromUnitVectors(dn, d.clone().normalize());
      sc.set(4.5, len, 4.5);
      tmpM.compose(p, q, sc);
      shafts.setMatrixAt(i, tmpM);
      sc.set(1, 1, 1);
    });
  }
  lamps.count = shafts.count = lampPos.length;
  // night: a soft glare round every lamp (one draw of points), what the eye and a TV camera see
  const glareTex = once("glareTex", () => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d")!; const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.12, "rgba(235,242,255,0.85)"); gr.addColorStop(0.4, "rgba(200,220,255,0.18)"); gr.addColorStop(1, "rgba(200,220,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = keep(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; return t;
  });
  const gp: number[] = [];
  {
    const p = new T.Vector3();
    for (const lp of lampPos as any[]) { p.set(lp.x, lp.y - 0.3, lp.z - 0.4).applyMatrix4(lp.s.matrixWorld); gp.push(p.x, p.y, p.z); }
  }
  if (small) for (const x of [-W - 11.5, W + 11.5]) for (const z of [-11, L + 11]) for (const d of [-2, 2]) gp.push(x + d, 25, z);
  const glareGeo = keep(new T.BufferGeometry());
  glareGeo.setAttribute("position", new T.Float32BufferAttribute(gp, 3));
  const glare = new T.Points(glareGeo, once("glareMat", () => keep(new T.PointsMaterial({ map: glareTex, size: 7, sizeAttenuation: true, color: new T.Color(3, 3, 3), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }))));
  glare.visible = false; glare.renderOrder = 5;
  G.add(glare);
  shafts.visible = false;
  shafts.renderOrder = 4;
  G.add(lamps, shafts);

  yield;
  // corner masts (seen from the training pitch and the drills)
  const mastLamps: any[] = [];
  for (const [x, z] of [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([a, b]) => { const out = small ? 11.5 : 24, end = small ? 11 : 20; return [a * (W + out), b ? L + end : -end]; })) {
    const h = small ? 23 : 44;
    const mast = new T.Mesh(keep(new T.CylinderGeometry(0.45, 0.9, h, 8)), steel);
    mast.position.set(x, h / 2, z); mast.castShadow = false; G.add(mast);
    const head = new T.Group();
    head.add(new T.Mesh(keep(new T.BoxGeometry(8, 4.8, 0.5)), darkConcrete));
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
      const l = new T.Mesh(keep(new T.BoxGeometry(1.3, 1.2, 0.2)), lampMat);
      l.position.set(-2.9 + i * 1.45, -1.4 + j * 1.4, 0.35); head.add(l);
    }
    head.position.set(x, h + 2, z); head.lookAt(0, 0, L / 2);
    G.add(head);
    mastLamps.push(head);
  }

  // dugouts on the west touchline, either side of halfway
  const perspex = once("perspex", () => keep(new T.MeshStandardMaterial({ color: "#d8e6ef", roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.35, depthWrite: false, side: T.DoubleSide })));
  const seatMat = once("seatMat", () => keep(new T.MeshStandardMaterial({ color: colours.home, roughness: 0.5 })));
  for (const dz of [-9, 9]) {
    const g = new T.Group();
    const shell = new T.Mesh(keep(new T.CylinderGeometry(1.4, 1.4, 7, 16, 1, true, 0, Math.PI)), perspex);
    shell.rotation.z = Math.PI / 2; shell.position.y = 0.2; g.add(shell);
    const back = new T.Mesh(keep(new T.BoxGeometry(7, 1.6, 0.12)), darkConcrete); back.position.set(0, 0.8, 0.0); back.rotation.y = 0; g.add(back);
    const seats = new T.Mesh(keep(new T.BoxGeometry(6.6, 0.5, 0.6)), seatMat); seats.position.set(0, 0.45, -0.35); g.add(seats);
    g.rotation.y = Math.PI / 2;
    g.position.set(-W - 2.6, 0, L / 2 + dz);
    G.add(g);
  }

  // ── goals with a real net ──
  // bright white whatever the shade (Harry, 13 Oct 2026: "brighten/sharpen the goal and the ball alot"): the frame
  // lights itself a good deal, and the net a little, so the goal reads crisp against the dark goal end
  const postMat = once("postMat", () => keep(new T.MeshStandardMaterial({ color: "#ffffff", roughness: 0.28, metalness: 0.05, emissive: new T.Color("#ffffff"), emissiveIntensity: 0.55 })));
  const netTex = once("netTex", () => canvasTex(play ? playNetCanvas() : netCanvas()));
  const netMat = once("netMat", () => keep(new T.MeshStandardMaterial({ map: netTex, color: "#ffffff", roughness: 0.8, alphaTest: 0.02, side: T.DoubleSide, transparent: true, depthWrite: false, emissive: new T.Color("#ffffff"), emissiveMap: netTex, emissiveIntensity: play ? PLAY_VIEW.netGlow : 0.3 })));
  // one draw a piece, not two: each is a single flat sheet, so its back and its front are never one behind the other
  // (two also made three look up the net's shader eight times a frame; 25 Dec 2026)
  netMat.forceSinglePass = true; // (the same again for a second stadium: no change)
  // (play view: the see-through part is the picture's own alpha; a second reading as a mask would thin the veil)
  if (!play) netMat.alphaMap = netTex;
  // 3D quality look New, round 3 (Harry: the Medium net "shimmers"): a mesh cell under ~8 px aliases into
  // bands at Medium's 1.5 pixel ratio + FXAA + sharpen. Far off, the net fades to its own average (a flat,
  // see-through white) by how many cells a pixel spans: no extra texture read, two derivatives.
  if (play) netTex.anisotropy = 8;
  if (netFade(tier) && !play && !paints) {
    netTex.anisotropy = 1;
    netMat.onBeforeCompile = (sh: any) => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <alphamap_fragment>", `#include <alphamap_fragment>
{ float cellsPerPx = max(length(fwidth(vMapUv)), 1e-4);
  float far = ${NET_FADE_MAX.toFixed(2)} * smoothstep(${NET_FADE[0].toFixed(3)}, ${NET_FADE[1].toFixed(3)}, cellsPerPx);
  diffuseColor = mix(diffuseColor, vec4(vec3(1.0), ${NET_FAR_ALPHA.toFixed(3)}), far); }`);
    };
    netMat.customProgramCacheKey = () => "h-net-fade";
  }
  type Net = { geo: any; base: Float32Array; hit: { x: number; y: number; amp: number; v: number } ; end: number };
  const nets: Net[] = [];
  for (const end of [0, 1]) {
    const g = new T.Group();
    g.name = "h-goal";
    // (play view: thicker on the outside only: `out` keeps the inner edges, so the mouth, where they always were)
    const R = play ? PLAY_VIEW.post : 0.06, HW = GOAL_W / 2, out = R - 0.06, CELL = play ? PLAY_VIEW.cell : 0.14;
    for (const sx of [-1, 1]) {
      const post = new T.Mesh(keep(new T.CylinderGeometry(R, R, GOAL_H + out + R, 16)), postMat);
      post.position.set(sx * (HW + out), (GOAL_H + out + R) / 2, 0); post.castShadow = true; g.add(post);
      // back stanchion
      const st = new T.Mesh(keep(new T.CylinderGeometry(0.025, 0.025, GOAL_H * 0.9, 6)), postMat);
      st.position.set(sx * HW, GOAL_H * 0.45, -NET_D); g.add(st);
      const sb = new T.Mesh(keep(new T.CylinderGeometry(0.025, 0.025, NET_D, 6)), postMat);
      sb.rotation.x = Math.PI / 2; sb.position.set(sx * HW, GOAL_H * 0.9, -NET_D / 2); g.add(sb);
    }
    const bar = new T.Mesh(keep(new T.CylinderGeometry(R, R, GOAL_W + 2 * (R + out), 16)), postMat);
    bar.rotation.z = Math.PI / 2; bar.position.set(0, GOAL_H + out, 0); bar.castShadow = true; g.add(bar);
    // the net: back (subdivided, it bulges), roof and two sides
    const back = keep(new T.PlaneGeometry(GOAL_W, GOAL_H * 0.9, 28, 10));
    back.translate(0, GOAL_H * 0.45, -NET_D);
    const nb = new T.Mesh(back, netMat); g.add(nb);
    const uvs = back.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) * GOAL_W / CELL, uvs.getY(i) * GOAL_H * 0.9 / CELL);
    const top = keep(new T.PlaneGeometry(GOAL_W, NET_D));
    const tu = top.attributes.uv; for (let i = 0; i < tu.count; i++) tu.setXY(i, tu.getX(i) * GOAL_W / CELL, tu.getY(i) * NET_D / CELL);
    top.rotateX(-Math.PI / 2 + Math.atan2(GOAL_H * 0.1, NET_D)); top.translate(0, GOAL_H * 0.95, -NET_D / 2);
    g.add(new T.Mesh(top, netMat));
    for (const sx of [-1, 1]) {
      const sg = keep(new T.BufferGeometry());
      const pts = [sx * HW, 0, 0, sx * HW, GOAL_H, 0, sx * HW, GOAL_H * 0.9, -NET_D, sx * HW, 0, -NET_D];
      sg.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
      sg.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 0, GOAL_H / CELL, NET_D / CELL, GOAL_H * 0.9 / CELL, NET_D / CELL, 0], 2));
      sg.setIndex([0, 1, 2, 0, 2, 3]); sg.computeVertexNormals();
      g.add(new T.Mesh(sg, netMat));
    }
    if (end) { g.rotation.y = Math.PI; g.position.z = L; }
    // the match's one fixed goal scale (style3d/match2dCam.ts MATCH_SCALES), about the middle of its line
    if (arenaGoalScale !== 1) g.scale.setScalar(arenaGoalScale);
    // a goal that changes size while it is played (play3d/tricks.ts, one test page): kept out of the merge below
    if (o.looseGoal && !end) { g.name = "h-goal-near"; g.traverse((x: any) => { x.userData.dynamic = true; }); }
    G.add(g);
    nets.push({ geo: back, base: Float32Array.from(back.attributes.position.array), hit: { x: 0, y: 1, amp: 0, v: 0 }, end });
  }
  netTex.repeat.set(1, 1);

  yield;
  // ── corner flags ──
  const flagMat = once("flagMat", () => keep(new T.MeshStandardMaterial({ color: "#f5d90a", roughness: 0.7, side: T.DoubleSide })));
  const poleMat = once("poleMat", () => keep(new T.MeshStandardMaterial({ color: "#f5f5f0", roughness: 0.4 })));
  const flags: { geo: any; base: Float32Array; ph: number }[] = [];
  for (const z of [0, L]) for (const sx of [-1, 1]) {
    const pole = new T.Mesh(keep(new T.CylinderGeometry(0.02, 0.02, 1.5, 6)), poleMat);
    pole.position.set(sx * W, 0.75, z); pole.castShadow = true; G.add(pole);
    const fg = keep(new T.PlaneGeometry(0.45, 0.32, 6, 2)); fg.translate(0.225, 0, 0);
    const flag = new T.Mesh(fg, flagMat); flag.position.set(sx * W, 1.33, z); flag.castShadow = true; G.add(flag);
    flags.push({ geo: fg, base: Float32Array.from(fg.attributes.position.array), ph: r() * 6 });
  }

  // One draw per material for everything that never moves (9 Oct 2026, lag): the
  // stands, roofs, walls, dugouts, posts and boards were ~190 separate draws a
  // frame (measured on the real game 3D). The nets and corner flags move, and
  // see-through things keep their own draw so they still sort.
  if (o.merge) {
    const moving = new Set<any>([...nets.map((n) => n.geo), ...flags.map((f) => f.geo)]);
    const still = (m: any) => !moving.has(m.geometry) && !m.material?.transparent;
    if (!paints) mergeStaticByMaterial(T, o.merge, G, { filter: still });
    else { // one paint a step, the screens that hang on a box before the boxes: a merged box takes what hangs on it away
      const all = new Set<any>(ledMats); G.traverse((x: any) => { if (x.isMesh && !Array.isArray(x.material)) all.add(x.material); });
      for (const one of Array.from(all)) { yield; mergeStaticByMaterial(T, o.merge, G, { filter: (m: any) => m.material === one && still(m) }); }
    }
    G.traverse((x: any) => { if (typeof x.name === "string" && x.name.startsWith("merged:")) keep(x.geometry); });
  }

  const homes = small ? street(T, W, L, paints && pots.get("homes")) : null;
  if (homes) G.add(homes.mesh);
  const lay: Lay = { G, disp, nets, flags, shafts, glare, homes };
  if (paints) return lay;
  pots.set("homes", homes);
  /** Both stadiums, while there are two; `up` is the one that is there. */
  const both: Lay[] = [lay];
  let up = lay;
  const group = new T.Group(); group.name = "h-arena"; group.add(G);
  let time = 0, cheer = 0, night = false, hour: TimeOfDay = "day";
  crowdLight();
  const arena: Arena = {
    group,
    cheer(v) { cheer = Math.max(cheer, v); },
    setNight(on, tod) {
      night = on;
      lampMat.color.copy(on || (play && tod === "golden") ? lampOn : lampOff); // an evening match is played under them
      for (const l of both) { l.shafts.visible = on && hi; l.glare.visible = on; }
      hour = tod ?? (on ? "night" : "day");
      crowdLight();
      homes?.light(hour);
      if (big) for (const m of [concrete, darkConcrete, padding]) { m.emissive.copy(m.color); m.emissiveIntensity = BIG_GLOW[hour] * (big === "big" ? 1 : 0.35); }
      for (const m of ledMats) m.color.setScalar(big ? BIG_BOARDS[hour] : on ? 1.5 : 1.05);
    },
    setVivid(on) { cu.uVivid.value = on ? 1 : 0; crowdLight(); },
    setColours(c) {
      clubs(c);
      seatMat.color.set(c.home);
    },
    update(dt, ball) {
      time += dt;
      cheer = Math.max(0, cheer - dt * 0.18);
      cu.uTime.value = time; cu.uCheer.value = cheer; cu.uBob.value = 1 + cheer * 3;
      for (const m of ledMats) { m.map.offset.x = (m.map.offset.x + dt * m.userData.speed) % 1; }
      // flags flutter
      for (const fl of up.flags) {
        const pa = fl.geo.attributes.position;
        for (let i = 0; i < pa.count; i++) {
          const bx = fl.base[i * 3], by = fl.base[i * 3 + 1];
          pa.setZ(i, Math.sin(time * 6 + bx * 14 + fl.ph) * 0.06 * (bx / 0.45));
          pa.setY(i, by - (bx / 0.45) * 0.03);
        }
        pa.needsUpdate = true;
      }
      // the nets: a ball inside the goal pushes the back net out where it hits
      for (const n of up.nets) {
        if (ball) {
          const zl = n.end ? L - ball.y : ball.y; // metres in front of this goal line (negative = in the net)
          const inGoal = zl < -0.2 && zl > -NET_D - 0.6 && Math.abs(ball.x) < GOAL_W / 2 + 0.2 && ball.z < GOAL_H;
          const speed = Math.hypot(ball.vx, ball.vy);
          if (inGoal && zl < -NET_D + 0.5 && speed > 1.5) {
            const hx = n.end ? -ball.x : ball.x;
            n.hit.x = hx; n.hit.y = Math.max(0.2, ball.z);
            n.hit.v = Math.max(n.hit.v, Math.min(0.9, speed * 0.05));
          }
        }
        // spring: velocity into amplitude, then back
        n.hit.amp += n.hit.v * dt * 6;
        n.hit.v -= (n.hit.amp * 16 + n.hit.v * 3) * dt;
        if (Math.abs(n.hit.amp) < 1e-4 && Math.abs(n.hit.v) < 1e-4) continue;
        const pa = n.geo.attributes.position;
        for (let i = 0; i < pa.count; i++) {
          const bx = n.base[i * 3], by = n.base[i * 3 + 1], bz = n.base[i * 3 + 2];
          const d2 = (bx - n.hit.x) ** 2 + (by - n.hit.y) ** 2;
          const edge = Math.min(1, (GOAL_W / 2 - Math.abs(bx)) / 0.8) * Math.min(1, by / 0.4) * Math.min(1, (GOAL_H * 0.9 - by) / 0.4);
          pa.setZ(i, bz - n.hit.amp * Math.exp(-d2 / 1.1) * Math.max(0, edge));
        }
        pa.needsUpdate = true;
      }
      void night;
    },
    *wide(ground) {
      if (both.length > 1) return;
      const steps = arenaSteps(T, tier, maps, { ...o, ground }, pots);
      let w!: Lay;
      for (;;) { const s = steps.next(); if (s.done) { w = s.value as Lay; break; } yield; }
      w.G.visible = false; w.shafts.visible = shafts.visible; w.glare.visible = glare.visible;
      both.push(w); group.add(w.G);
    },
    showWide(on) { up = (on && both[1]) || lay; for (const l of both) l.G.visible = l === up; },
    dispose() {
      group.traverse((ob: any) => { if (ob.isInstancedMesh) ob.dispose?.(); });
      for (const l of both) for (const d of l.disp) d.dispose?.();
      for (const l of both) l.homes?.dispose();
    },
  };
  return arena;
}
