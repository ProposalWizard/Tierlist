/**
 * THE CROWD BEHIND THE GOAL, as the match's own camera sees it (25 Dec 2026: "make each one a person: a round head
 * above shoulders, gaps between them, staggered rows ... they should say crowd").
 *
 * The old crowd is a photo, laid on the stand in slices 1.2 m high from anywhere in it. From the high TV camera that
 * was a crowd; from behind the ball it is chopped heads and chests, rows of bricks. This one is drawn for the size it
 * is seen at (a head is 6 to 10 pixels): one strip of the picture is one row of people, whole. The stand hides
 * everybody below the shoulders of the row in front, so heads and shoulders are what a row is.
 *
 * Painted clothes are GREY: the crowd's shader (arena.ts CROWD_PLAY) gives every person a shirt from the club's two
 * colours, or a dark or light coat, by where he sits. The very light grey (scarf stripes, the bobble on a hat) takes the
 * club's other colour. Skin and hair keep the colour painted here. An arm in the air or a scarf held up is a small strip
 * of its own (limbsFor): it stands out over the row behind without a see-through picture, which phones draw slowly.
 *
 * Pure: a list of shapes and places, no canvas and no three.js, so tests/star/playCrowd.mts can count the people.
 */

export const PLAY_CROWD = {
  /** People side by side in a strip, and strips in the picture. */
  people: 22, strips: 8,
  /** Room a person takes along the row, and the height of a strip, metres. */
  manW: 0.62, stripH: 1.2,
  /** The picture's size for one person, px (the strip is as high as its metres ask at the same scale). */
  manPx: 56,
  /** The share of people with an arm up, and with a scarf held up in both hands. */
  arm: 0.055, scarf: 0.022,
};
/** Skins, light to dark, a crowd's own mix (a little browner than life: the stadium's light on a stand turns a bright skin pink). */
export const CROWD_SKINS = ["#d9a884", "#c99068", "#b57b50", "#976040", "#744628", "#54301c"] as const;
/** Hair: warm on purpose, a plain grey would be taken for clothes. */
const HAIR = ["#17100b", "#24160d", "#3b2413", "#5a3a1c", "#8d6a34", "#a58c60"] as const;
/** Between the people. */
export const CROWD_GAP = "#15161c";

export interface CrowdPerson {
  /** His place in the picture: column and strip. */
  col: number; strip: number;
  /** His middle, from the left of his own place, share of it; how far his head is above or below the row's line, m. */
  at: number; lift: number;
  skin: number; hair: number;
  /** On his head: nothing but hair, long hair, bald, a woolly hat in the club's colour. */
  head: "hair" | "long" | "bald" | "hat";
  scarf: boolean; beard: boolean;
  /** Shoulders, m across. */
  wide: number;
}
/** x and y in px of the picture, y down. `e` an ellipse, `p` a closed shape. */
export type CrowdShape = { k: "e"; x: number; y: number; rx: number; ry: number; c: string } | { k: "p"; pts: number[]; c: string };

const rnd = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

export function crowdPeople(seed = 11): CrowdPerson[] {
  const r = rnd(seed), out: CrowdPerson[] = [];
  const skins = [0.24, 0.46, 0.63, 0.77, 0.89, 1];
  for (let strip = 0; strip < PLAY_CROWD.strips; strip++) for (let col = 0; col < PLAY_CROWD.people; col++) {
    const s = r(), skin = skins.findIndex((v) => s <= v), h = r();
    const head = h < 0.64 ? "hair" : h < 0.82 ? "long" : h < 0.88 ? "bald" : "hat";
    out.push({
      col, strip, at: 0.5 + (r() - 0.5) * 0.18, lift: (r() - 0.5) * 0.085,
      skin, hair: skin > 2 ? Math.floor(r() * 2) : Math.floor(r() * HAIR.length), head,
      scarf: r() < 0.2, beard: head !== "long" && r() < 0.22, wide: 0.49 + r() * 0.07,
    });
  }
  return out;
}

export const crowdSize = () => {
  const px = PLAY_CROWD.manPx / PLAY_CROWD.manW;
  return { w: PLAY_CROWD.people * PLAY_CROWD.manPx, h: PLAY_CROWD.strips * Math.round(PLAY_CROWD.stripH * px), strip: Math.round(PLAY_CROWD.stripH * px), px };
};
/** Heights inside a strip, m from its foot: the middle of a head, the top of the shoulders. */
export const CROWD_AT = { head: 0.995, headR: 0.118, neck: 0.87, shoulder: 0.8 };

const mix = (a: string, b: string, u: number) => {
  const p = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  return "#" + [1, 3, 5].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * u).toString(16).padStart(2, "0")).join("");
};
const grey = (v: number) => mix("#000000", "#ffffff", v);

/** The whole picture, back to front. */
export function crowdShapes(people = crowdPeople()): CrowdShape[] {
  const { w, h, strip: sh, px } = crowdSize(), A = CROWD_AT;
  const out: CrowdShape[] = [{ k: "p", pts: [0, 0, w, 0, w, h, 0, h], c: CROWD_GAP }];
  // between the heads: the chests of the row behind, in the shade of this one, darker towards the shoulders
  for (let k = 0; k < PLAY_CROWD.strips; k++) for (const [m, v] of [[0.86, 0.24], [0.93, 0.31], [1.0, 0.37]] as const) {
    const foot = h - k * sh; out.push({ k: "p", pts: [0, foot - sh, w, foot - sh, w, foot - m * px, 0, foot - m * px], c: grey(v) });
  }
  for (const p of people) {
    // strip 0 is at the foot of the picture (the texture's v goes up)
    const foot = h - p.strip * sh, cx = (p.col + p.at) * PLAY_CROWD.manPx;
    const X = (m: number) => cx + m * px, Y = (m: number) => foot - m * px;
    const e = (x: number, y: number, rx: number, ry: number, c: string) => out.push({ k: "e", x: X(x), y: Y(y), rx: rx * px, ry: ry * px, c });
    const poly = (pts: number[][], c: string) => out.push({ k: "p", pts: pts.flatMap(([x, y]) => [X(x), Y(y)]), c });
    const s = p.wide / 2, up = p.lift, skin = CROWD_SKINS[p.skin], dark = mix(skin, "#1a0d08", 0.38), hair = HAIR[p.hair];
    const sy = A.shoulder + up * 0.6;
    // the body: darker towards the row in front, his right side in shade
    poly([[-s, 0], [-s, sy - 0.06], [-s * 0.82, sy + 0.005], [-0.07, sy + 0.05], [0.07, sy + 0.05], [s * 0.82, sy + 0.005], [s, sy - 0.06], [s, 0]], grey(0.7));
    poly([[s * 0.3, 0], [s * 0.36, sy + 0.03], [s * 0.82, sy + 0.005], [s, sy - 0.06], [s, 0]], grey(0.55));
    poly([[-s, 0], [-s, sy - 0.2], [s, sy - 0.2], [s, 0]], grey(0.38));
    poly([[-s, 0], [-s, sy - 0.33], [s, sy - 0.33], [s, 0]], grey(0.2));
    if (p.head === "long") e(0, A.head + up - 0.045, A.headR * 1.32, 0.155, hair);
    // the neck, then the head
    poly([[-0.045, sy + 0.02], [-0.045, A.neck + up + 0.05], [0.045, A.neck + up + 0.05], [0.045, sy + 0.02]], dark);
    e(0, A.head + up, A.headR, A.headR * 1.2, skin);
    e(A.headR * 0.45, A.head + up - 0.01, A.headR * 0.55, A.headR * 1.0, mix(skin, dark, 0.45));
    if (p.beard) e(0, A.head + up - 0.075, A.headR * 0.78, 0.052, hair);
    // eyes and a mouth: nothing from behind the ball, a face when the celebration goes up to the stand
    const ink = mix(skin, "#140805", 0.72), look = (p.at - 0.5) * 0.2;
    for (const x of [-0.042, 0.042]) e(x + look, A.head + up + 0.008, 0.014, 0.017, ink);
    e(look, A.head + up - 0.064, p.beard ? 0.03 : 0.034, p.lift > 0.02 ? 0.02 : 0.008, p.beard ? mix(skin, "#5a1a14", 0.4) : ink);
    if (p.head === "hat") {
      poly([[-A.headR * 1.08, A.head + up + 0.025], [-A.headR * 0.95, A.head + up + 0.1], [-A.headR * 0.45, A.head + up + 0.15], [A.headR * 0.45, A.head + up + 0.15], [A.headR * 0.95, A.head + up + 0.1], [A.headR * 1.08, A.head + up + 0.025]], grey(0.62));
      poly([[-A.headR * 1.12, A.head + up + 0.02], [-A.headR * 1.12, A.head + up + 0.045], [A.headR * 1.12, A.head + up + 0.045], [A.headR * 1.12, A.head + up + 0.02]], grey(0.96));
    } else if (p.head !== "bald") {
      poly([[-A.headR * 1.04, A.head + up + 0.012], [-A.headR * 0.98, A.head + up + 0.085], [-A.headR * 0.5, A.head + up + 0.137], [A.headR * 0.5, A.head + up + 0.137], [A.headR * 0.98, A.head + up + 0.085], [A.headR * 1.04, A.head + up + 0.012], [A.headR * 0.6, A.head + up + 0.062], [-A.headR * 0.6, A.head + up + 0.062]], hair);
    }
    if (p.scarf) for (let i = 0; i < 5; i++) {
      const a = -0.13 + i * 0.052;
      poly([[a, sy + 0.075], [a, sy + 0.005], [a + 0.052, sy + 0.005], [a + 0.052, sy + 0.075]], grey(i % 2 ? 0.96 : 0.6));
    }
  }
  return out;
}

/**
 * A club's colour as a crowd wears it (linear, 0 to 1): a bright one calmed and a dark one lifted, so a white end does
 * not outshine the goal and a navy one is not a hole.
 */
export function shirtOf([r, g, b]: [number, number, number]): [number, number, number] {
  const m = (r + g + b) / 3, c = [r, g, b].map((v) => v * 0.92 + m * 0.096), k = Math.pow(0.5 / Math.max(...c, 0.1), 0.55);
  const l = (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) * k, up = k * Math.min(1.35, Math.sqrt(0.2 / Math.max(l, 0.02)));
  return [c[0] * up, c[1] * up, c[2] * up];
}
/**
 * The light on them, by the time of day: floor + gain * paint ^ toe (linear). They are not lit by the stadium's lamps:
 * the picture's grade (post.ts) stretches the darks so hard that a lit stand came out as black holes and white dots.
 * These are what comes out of that grade as a calm, dark stand full of people, day, golden hour and night.
 * `skin` (power, gain) is for faces and hair only: by day the grade turned every darker face into a black hole.
 */
export const CROWD_LIGHT: Record<"day" | "golden" | "night", { floor: [number, number, number]; gain: [number, number, number]; toe: number; skin: [number, number] }> = {
  day: { floor: [0.045, 0.04, 0.04], gain: [0.4, 0.4, 0.4], toe: 1, skin: [0.7, 0.87] },
  golden: { floor: [0, 0, 0], gain: [0.16, 0.147, 0.127], toe: 0.36, skin: [1, 1] },
  night: { floor: [0, 0, 0], gain: [0.112, 0.11, 0.112], toe: 0.34, skin: [1, 1] },
};
const N = PLAY_CROWD.people.toFixed(1), K = PLAY_CROWD.strips.toFixed(1), H = PLAY_CROWD.stripH.toFixed(2);
/**
 * The shader's own lines. aShade is the row's shade; under zero it is something held up (minus the shade), and under
 * minus one it wears the club's other colour. aWave: how much it sways, the row's beat, his own beat.
 */
export const CROWD_PLAY = {
  vertHead: /* glsl */ `
attribute float aTeam;
attribute float aShade;
attribute vec3 aWave;
uniform float uTime, uCheer;
varying float vTeam;
varying float vShade;`,
  vert: /* glsl */ `
vTeam = aTeam; vShade = aShade;
transformed += vec3(normal.z, 0.0, -normal.x) * (sin(uTime * 3.1 + aWave.z) * aWave.x * (0.16 + 0.2 * uCheer));
transformed.y += uCheer * 0.05 * (1.0 + sin(uTime * 8.0 + aWave.y));`,
  fragHead: /* glsl */ `
varying float vTeam;
varying float vShade;
uniform float uTime, uCheer, uMipBias, uToe, uVivid, uCalm;
uniform vec3 uHome, uHome2, uAway, uAway2, uFloor, uGain;
uniform vec2 uSkin;
uniform float uCoats;
float ch(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.743); }`,
  map: /* glsl */ `
{
  vec2 at = vMapUv * vec2(${N}, ${K});
  vec2 man = floor(at);
  float hs = ch(man + vec2(vTeam * 13.0, 0.0));
  // on his toes: each to his own beat, higher after a goal (what is held up keeps still in the picture, it sways instead)
  float hop = sin(uTime * (2.6 + 3.0 * hs) + hs * 6.283) * (0.011 + 0.03 * uCheer) / ${H} * step(0.0, vShade);
  at.y = clamp(at.y - hop, man.y + 0.008, man.y + 0.992);
  vec3 tc = texture2D(map, at / vec2(${N}, ${K}), uMipBias).rgb;
  float mx = max(tc.r, max(tc.g, tc.b)), mn = min(tc.r, min(tc.g, tc.b));
  float cloth = 1.0 - smoothstep(0.1, 0.3, (mx - mn) / max(mx, 1e-3));
  float other = max(smoothstep(0.72, 0.88, tc.g), step(1.001, -vShade));
  vec3 one = vTeam > 0.5 ? uAway : uHome, two = vTeam > 0.5 ? uAway2 : uHome2;
  vec3 kit = hs < 0.64 ? one : hs < 0.84 ? two : hs < 0.94 ? vec3(0.045, 0.05, 0.075) : vec3(0.2, 0.18, 0.15);
  // the Big match look: one in eight came in a coat of his own, and they are not all black
  if (uCoats > 0.0 && hs >= 0.84) { float h2 = fract(hs * 97.3); kit = h2 < 0.2 ? vec3(0.42, 0.07, 0.05) : h2 < 0.38 ? vec3(0.5, 0.32, 0.06) : h2 < 0.55 ? vec3(0.07, 0.25, 0.27) : h2 < 0.75 ? vec3(0.42, 0.37, 0.29) : vec3(0.08, 0.1, 0.16); }
  kit = mix(kit, hs < 0.64 ? two : one, other);
  // the dark between the heads is the row behind, in the shade of this one: the club's own colour
  kit = mix(one, kit, max(other, smoothstep(0.12, 0.2, tc.g)));
  float shade = vShade < -1.001 ? -vShade - 1.0 : abs(vShade);
  vec3 c = mix(pow(tc * 0.75, vec3(uSkin.x)) * uSkin.y, kit * tc.g * 1.7, cloth) * shade;
  // a ball is on its way to you (engineView.ts): the club's own colour, quieter, the faces only just there, so the ball stands out
  c = mix(c, one * 0.3 * shade, 0.72 * uCalm);
  float cl = dot(c, vec3(0.299, 0.587, 0.114));
  c = max(mix(vec3(cl), c, 1.0 + 0.25 * uVivid), vec3(1e-4));
  diffuseColor.rgb = uFloor + uGain * pow(c, vec3(uToe));
}`,
};

/** Draw the picture on a canvas of crowdSize(). */
export function paintCrowd(g: CanvasRenderingContext2D, shapes = crowdShapes()): void {
  for (const s of shapes) {
    g.fillStyle = s.c; g.beginPath();
    if (s.k === "e") g.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2);
    else { g.moveTo(s.pts[0], s.pts[1]); for (let i = 2; i < s.pts.length; i += 2) g.lineTo(s.pts[i], s.pts[i + 1]); g.closePath(); }
    g.fill();
  }
}

/** A flat strip over the row: its corners in metres from his own middle and from the foot of his strip, and where in the picture its colour is. `light`: the club's other colour. */
export interface CrowdLimb { x0: number; y0: number; x1: number; y1: number; half: number; u0: number; u1: number; v0: number; v1: number; light?: boolean }
/**
 * What a person holds up over the heads of his row: null for nearly everybody. `h` is his own number, 0 to 1.
 * The colours come from his own body in the picture, so a sleeve is his shirt and a hand his skin.
 */
export function limbsFor(p: CrowdPerson, h: number): CrowdLimb[] | null {
  const P = PLAY_CROWD, A = CROWD_AT;
  if (h >= P.arm + P.scarf) return null;
  const { strip: sh, h: H, px } = crowdSize(), up = p.lift, s = p.wide / 2;
  const u = (m: number) => (p.col + p.at + m / P.manW) / P.people, v = (m: number) => (p.strip * sh + m * px) / H;
  const flat = (x0: number, y0: number, x1: number, y1: number, half: number, um: number, vm: number, light = false): CrowdLimb => ({ x0, y0, x1, y1, half, u0: u(um - 0.012), u1: u(um + 0.012), v0: v(vm - 0.012), v1: v(vm + 0.012), light });
  const shirt = [-s * 0.5, A.shoulder - 0.08] as const, hand = [-A.headR * 0.4, A.head + up - 0.02] as const;
  const arm = (side: number, hx: number, hy: number): CrowdLimb[] => {
    const sx = side * (s - 0.04), sy = A.shoulder + up * 0.6 - 0.02, k = 0.66, mx = sx + (hx - sx) * k, my = sy + (hy - sy) * k;
    return [flat(sx, sy, mx, my, 0.038, ...shirt), flat(mx, my, hx, hy, 0.036, ...hand)];
  };
  const top = A.head + 0.36;
  if (h < P.arm) { const side = h < P.arm / 2 ? 1 : -1; return arm(side, side * (s + 0.03), top + up); }
  // a scarf: both arms up and a band of five stripes between the hands
  const y = top - 0.03 + up, w = s + 0.12, out = [...arm(1, w - 0.05, y), ...arm(-1, -w + 0.05, y)];
  for (let i = 0; i < 5; i++) { const a = -w + (i * 2 * w) / 5; out.push(flat(a, y, a + (2 * w) / 5, y, 0.055, ...shirt, i % 2 === 1)); }
  return out;
}
