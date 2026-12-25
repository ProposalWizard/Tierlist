/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * PROPS — the things people hold, modelled in code in the style kit's
 * materials (so they take look A's bands and lines like the set does).
 *
 * Every prop is a group whose ORIGIN is its grip: a one-handed prop sits in
 * the hand with its local +y along the handle's axis; the pen's origin is its
 * nib. Two-handed props name a handle for each hand ("L", "R"). The contract
 * is a surface the pen writes on: `surface(px, py)` is a point on the paper
 * (contract pixels) in the prop's own frame, `setInk(u)` draws the signature
 * that far.
 */
import type { PropKind, PropSpec } from "./types";
import type { StyleKit } from "../style3d/kit";
import type { Signature } from "./signature";
import { signatureAt } from "./signature";
import { rng, hashStr } from "./math";
import { realBallCanvas } from "../three3d/realBall";
import * as transitionPlan from "../transitions/plan";
import { trophyGeo, trophyGrip, TROPHY_HEIGHT } from "../home3d/trophyGeo";
import type { PropGrip } from "../people/grip";
import { buildStoryProp } from "./storyProps";

/** How tall each of our trophies is held (metres): a cup about half a metre, the Golden Ball and the globe a little less. */
const HELD_HEIGHT: Record<string, number> = { cup: 0.5, jug: 0.55, ball: 0.4, globe: 0.4, boot: 0.3, plaque: 0.36, star: 0.45 };

const require_plan = () => transitionPlan;

export interface PropObj {
  spec: PropSpec;
  group: any;
  /** Hand shape that holds it. */
  grip: "pen" | "grip" | "flat" | "pinch";
  /** How one hand holds it (its size there): only when its kind has no line in people/grip.ts PROP_GRIPS. */
  hold?: PropGrip;
  /** Named points in the prop's own frame (two-handed props: "L", "R"). */
  handles: Record<string, [number, number, number]>;
  /** The contract: a paper point (px, py) in the prop's frame. */
  surface?: (px: number, py: number, lift?: number) => [number, number, number];
  paths?: Record<string, Signature>;
  /** The contract: how much of the signature is inked (0..1), and the stamp. */
  setInk?: (u: number, stamped?: boolean) => void;
  /** Animate (a flag waving, a bottle's spray) from t. */
  update?: (t: number) => void;
  /** A prop built from a file (your car): resolves once its pieces are in its group. The director waits for it. */
  ready?: Promise<void>;
  dispose(): void;
}

/** What a prop built from a file needs (your car: the scene's loader, a key its parts are shared under, Low's light copy). */
export interface PropEnv { loader: unknown; key: string; low: boolean }

const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

export interface PropText { club: string; player: string; surname: string; manager: string; number: number; rows: [string, string][]; shirt: string; trim: string }

export function buildProp(T: any, kit: StyleKit, spec: PropSpec, txt: PropText, sig?: Signature, env?: PropEnv): PropObj {
  // the story mode's own things (storyProps.ts); a kind both have (a phone, a scarf) is the story's only with a `state`
  const story = buildStoryProp(T, kit, spec, txt, sig);
  if (story) return story;
  const g = new T.Group();
  g.name = `prop:${spec.id}`;
  const disp: any[] = [];
  const mat = (c: string, o: any = {}) => { const m = kit.mat(c, o); disp.push(m); return m; };
  const mesh = (geo: any, m: any, x = 0, y = 0, z = 0) => { const me = new T.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; g.add(me); disp.push(geo); return me; };
  const tex = (c: HTMLCanvasElement) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; disp.push(t); return t; };
  // B5b: half metal, so they read gold and silver with no room picture to reflect (at 0.9 metal and no
  // environment map the trophy drew black in every cut scene: the bench's "Trophy lift")
  const gold = () => mat("#e0b23a", { metal: 0.5, rough: 0.3, emissive: "#4a3200", emissiveIntensity: 0.3 });
  const silver = () => mat("#d6dbe2", { metal: 0.45, rough: 0.28, emissive: "#3c4148", emissiveIntensity: 0.3 });
  const base: PropObj = { spec, group: g, grip: "grip", handles: {}, dispose() { for (const d of disp) d.dispose?.(); } };
  const k = spec.kind as PropKind;
  const shirt = spec.color ?? txt.shirt, trim = spec.color2 ?? txt.trim;

  if (k === "pen") {
    // the live signing's pen: lacquer barrel, brass grip, nib; origin at the nib, +y up the barrel
    const lac = mat("#0b0d12", { rough: 0.18, metal: 0.4 }), brass = mat("#c8942f", { metal: 0.85, rough: 0.28 });
    mesh(new T.CylinderGeometry(0.0052, 0.0046, 0.118, 16), lac, 0, 0.073, 0);
    mesh(new T.CylinderGeometry(0.0046, 0.0036, 0.02, 16), brass, 0, 0.0155, 0);
    const nib = mesh(new T.ConeGeometry(0.0034, 0.008, 12), brass, 0, 0.004, 0); nib.rotation.x = Math.PI;
    mesh(new T.CylinderGeometry(0.0055, 0.0055, 0.006, 16), brass, 0, 0.1, 0);
    mesh(new T.BoxGeometry(0.0018, 0.04, 0.003), brass, 0, 0.105, 0.0058);
    g.scale.setScalar(1.35 * (spec.scale ?? 1));
    return { ...base, grip: "pen", handles: { grip: [0, 0, 0], tip: [0, 0, 0] } };
  }

  if (k === "contract") {
    const CW = 640, CH = 886, PW = 0.26, PH = 0.36;
    const c = canvas(CW, CH);
    const t = tex(c);
    const SIG = { x: 330, y: 692, w: 260, h: 70 };
    const draw = (ink: number, stamped: boolean) => drawContract(c, txt, sig, ink, stamped, SIG);
    draw(0, false);
    // a leather folder under the paper
    const folder = mesh(new T.BoxGeometry(PW + 0.05, 0.006, PH + 0.04), mat("#2a1a12", { rough: 0.5 }), 0, -0.003, 0);
    folder.castShadow = false;
    const paper = new T.Mesh(new T.PlaneGeometry(PW, PH), mat("#ffffff", { map: t, rough: 0.85 }));
    paper.rotation.x = -Math.PI / 2; paper.position.y = 0.0012; paper.receiveShadow = true; g.add(paper); disp.push(paper.geometry);
    let lastInk = -1, lastSt = false;
    return {
      ...base, grip: "flat",
      // hold: where the flat hand's WRIST goes: a palm's thickness above the paper (B5b: at 4 mm the hand sank through it)
      handles: { grip: [0, 0, 0], hold: [-0.09, 0.024, 0.06] },
      surface: (px, py, lift = 0) => [(px / CW - 0.5) * PW, 0.0012 + lift, (py / CH - 0.5) * PH],
      paths: sig ? { signature: sig } : {},
      setInk(u, st = false) {
        const q = Math.round(u * 120) / 120;
        if (q === lastInk && st === lastSt) return;
        lastInk = q; lastSt = st;
        draw(q, st); t.needsUpdate = true;
      },
    };
  }

  if (k === "shirt") {
    // a flat shirt, its BACK to +z (the name and number to the camera when held up)
    const W = 0.56, H = 0.7;
    const c = canvas(512, 640);
    drawShirt(c, shirt, trim, spec.number ?? txt.number, (spec.label ?? txt.surname).toUpperCase());
    const s = new T.Shape();
    const p = (x: number, y: number) => [(x - 0.5) * W, (0.5 - y) * H] as [number, number];
    const pts: [number, number][] = [[0.33, 0], [0.42, 0.05], [0.58, 0.05], [0.67, 0], [0.98, 0.12], [1.0, 0.32], [0.81, 0.33], [0.79, 1], [0.21, 1], [0.19, 0.33], [0.0, 0.32], [0.02, 0.12]];
    pts.forEach(([x, y], i) => { const [a, b] = p(x, y); if (i) s.lineTo(a, b); else s.moveTo(a, b); });
    s.closePath();
    const geo = new T.ShapeGeometry(s, 4);
    // UVs from position
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / W + 0.5, pos.getY(i) / H + 0.5);
    const front = new T.Mesh(geo, mat("#ffffff", { map: tex(c), side: T.DoubleSide, rough: 0.8 }));
    front.castShadow = true; g.add(front); disp.push(geo);
    // a gentle hang: the bottom sways back (bend by vertex)
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); pos.setZ(i, -Math.max(0, -y) * 0.08 + Math.cos(pos.getX(i) * 6) * 0.006); }
    pos.needsUpdate = true; geo.computeVertexNormals();
    return { ...base, grip: "pinch", handles: { L: [W * 0.29, H * 0.42, 0], R: [-W * 0.29, H * 0.42, 0], grip: [0, H * 0.42, 0] } };
  }

  if ((k === "trophy-cup" || k === "trophy-league" || k === "award-statue") && spec.design) {
    // One of Knowitball's own trophies (home3d/trophyGeo.ts, the trophy cabinet's shapes), held at a real
    // trophy's size: the origin between the hands (its handles, or its foot), standing on +y.
    const d = spec.design;
    const S = (HELD_HEIGHT[d] ?? 0.5) / TROPHY_HEIGHT[d] * (spec.scale ?? 1);
    const grip = trophyGrip(d);
    // (silver a shade deeper than the older cup's: in the menu's warm key the old one read as white plaster)
    const m = spec.metal === "gold" ? gold() : mat("#aab2bd", { metal: 0.6, rough: 0.24, emissive: "#262b31", emissiveIntensity: 0.25 });
    for (const geo of trophyGeo(T, d)) {
      geo.applyMatrix4(new T.Matrix4().makeScale(S, S, S));
      geo.translate(0, -grip.y * S, 0);
      mesh(geo, m, 0, 0, 0);
    }
    return { ...base, grip: "grip", handles: { L: [grip.x * S, 0, 0], R: [-grip.x * S, 0, 0], grip: [0, 0, 0] } };
  }

  if (k === "trophy-cup" || k === "trophy-league" || k === "award-statue") {
    // origin between the hands; the cup stands on +y
    if (k === "award-statue") {
      const m = gold();
      mesh(new T.CylinderGeometry(0.05, 0.06, 0.08, 24), mat("#1b1b1f", { rough: 0.3 }), 0, -0.02, 0);
      mesh(new T.CylinderGeometry(0.018, 0.03, 0.12, 16), m, 0, 0.08, 0);
      mesh(new T.SphereGeometry(0.075, 24, 16), m, 0, 0.21, 0);
      // (spec.scale: the main menu's Golden Ball, held at the real one's size; the hold reads the scale)
      if (spec.scale) g.scale.setScalar(spec.scale);
      return { ...base, grip: "grip", handles: { L: [0.05, -0.02, 0], R: [-0.05, -0.02, 0], grip: [0, 0, 0] } };
    }
    // (color "gold": the game's opening, the app icon's gold cup)
    const m = spec.color === "gold" ? gold() : silver();
    const accent = gold();
    const prof = k === "trophy-cup"
      ? [[0.001, -0.17], [0.075, -0.17], [0.075, -0.14], [0.05, -0.12], [0.03, -0.06], [0.03, 0.0], [0.06, 0.04], [0.12, 0.12], [0.15, 0.24], [0.155, 0.31], [0.14, 0.33], [0.001, 0.33]]
      : [[0.001, -0.2], [0.11, -0.2], [0.11, -0.13], [0.07, -0.1], [0.05, 0.02], [0.08, 0.12], [0.09, 0.24], [0.06, 0.3], [0.001, 0.3]];
    const lathe = new T.LatheGeometry(prof.map(([x, y]) => new T.Vector2(x, y)), 36);
    mesh(lathe, m, 0, 0, 0);
    if (k === "trophy-cup") {
      for (const s of [-1, 1]) {
        const h = new T.Mesh(new T.TorusGeometry(0.075, 0.012, 10, 24, Math.PI * 1.25), m);
        // the handles at the bowl's waist, about half way up (B5b: from the rim, 34 cm over the base, no arm could lift the cup clear of a head)
        h.position.set(s * 0.16, 0.1, 0); h.rotation.z = s > 0 ? -Math.PI * 0.62 : Math.PI * 0.38;
        h.castShadow = true; g.add(h); disp.push(h.geometry);
      }
      mesh(new T.CylinderGeometry(0.157, 0.157, 0.02, 36), accent, 0, 0.3, 0);
      mesh(new T.CylinderGeometry(0.078, 0.078, 0.025, 36), accent, 0, -0.135, 0);
      // ribbons in the club's colours
      for (const [s, col] of [[-1, shirt], [1, trim]] as const) {
        const r = new T.Mesh(new T.BoxGeometry(0.03, 0.22, 0.004), mat(col, { side: T.DoubleSide }));
        r.position.set(s * 0.21, -0.07, 0.02); r.rotation.z = s * 0.15; g.add(r); disp.push(r.geometry);
      }
      return { ...base, grip: "grip", handles: { L: [0.235, 0.1, 0], R: [-0.235, 0.1, 0], grip: [0, 0, 0] } };
    }
    // league: a crown on top
    const crown = gold();
    mesh(new T.CylinderGeometry(0.075, 0.06, 0.07, 24, 1, true), crown, 0, 0.34, 0);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; mesh(new T.ConeGeometry(0.014, 0.05, 6), crown, Math.sin(a) * 0.07, 0.4, Math.cos(a) * 0.07); }
    mesh(new T.SphereGeometry(0.02, 12, 8), crown, 0, 0.3, 0);
    return { ...base, grip: "grip", handles: { L: [0.1, -0.08, 0], R: [-0.1, -0.08, 0], grip: [0, 0, 0] } };
  }

  if (k === "mic" || k === "mic-stand") {
    const black = mat("#141414", { rough: 0.4, metal: 0.3 });
    if (k === "mic") {
      mesh(new T.CylinderGeometry(0.016, 0.012, 0.18, 14), black, 0, 0.05, 0);
      mesh(new T.SphereGeometry(0.027, 16, 12), mat("#3a3a3a", { rough: 0.6, metal: 0.5 }), 0, 0.16, 0);
      const fc = canvas(128, 64); const fg = fc.getContext("2d")!;
      fg.fillStyle = shirt; fg.fillRect(0, 0, 128, 64); fg.fillStyle = trim; fg.fillRect(0, 44, 128, 20);
      mesh(new T.BoxGeometry(0.055, 0.045, 0.055), mat("#ffffff", { map: tex(fc) }), 0, 0.12, 0);
      return { ...base, grip: "grip", handles: { grip: [0, 0, 0], tip: [0, 0.16, 0] } };
    }
    mesh(new T.CylinderGeometry(0.04, 0.05, 0.015, 18), black, 0, 0.007, 0);
    const neck = mesh(new T.CylinderGeometry(0.004, 0.004, 0.24, 8), black, 0, 0.12, 0.03); neck.rotation.x = -0.35;
    mesh(new T.SphereGeometry(0.02, 12, 8), black, 0, 0.23, 0.07);
    return { ...base, handles: { grip: [0, 0, 0] } };
  }

  if (k === "phone") {
    mesh(new T.BoxGeometry(0.072, 0.15, 0.008), mat("#111214", { rough: 0.25, metal: 0.4 }), 0, 0.06, 0);
    mesh(new T.PlaneGeometry(0.066, 0.142), new T.MeshBasicMaterial({ color: "#7aa7e0" }), 0, 0.06, 0.0045);
    return { ...base, grip: "grip", handles: { grip: [0, 0, 0] } };
  }

  if (k === "scarf") {
    const c = canvas(512, 64); const sg = c.getContext("2d")!;
    for (let i = 0; i < 16; i++) { sg.fillStyle = i % 2 ? trim : shirt; sg.fillRect(i * 32, 0, 32, 64); }
    sg.fillStyle = trim; sg.font = "900 34px system-ui"; sg.textAlign = "center"; sg.fillStyle = "rgba(255,255,255,0.9)";
    const L = 1.3;
    const geo = new T.PlaneGeometry(L, 0.17, 24, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i); pos.setY(i, pos.getY(i) - (1 - (2 * x / L) ** 2) * 0.12); }
    geo.computeVertexNormals();
    const me = new T.Mesh(geo, mat("#ffffff", { map: tex(c), side: T.DoubleSide })); me.castShadow = true; g.add(me); disp.push(geo);
    return { ...base, grip: "grip", handles: { L: [L * 0.46, 0, 0], R: [-L * 0.46, 0, 0], grip: [0, 0, 0] } };
  }

  if (k === "ball") {
    // the real ball: 12 black pentagons, 20 white hexagons (three3d/realBall.ts), in the scene's art style
    const s = mesh(new T.SphereGeometry(0.11, 32, 24), mat("#ffffff", { rough: 0.45, map: tex(realBallCanvas()) }), 0, 0, 0); void s;
    g.scale.setScalar(spec.scale ?? 1);
    return { ...base, grip: "grip", handles: { grip: [0, 0, 0] } };
  }

  if (k === "champagne") {
    const glass = mat("#174d2a", { rough: 0.15, metal: 0.2 });
    const prof = [[0.001, -0.05], [0.04, -0.05], [0.042, 0.12], [0.03, 0.17], [0.014, 0.21], [0.014, 0.27], [0.001, 0.27]];
    mesh(new T.LatheGeometry(prof.map(([x, y]) => new T.Vector2(x, y)), 20), glass);
    mesh(new T.CylinderGeometry(0.0155, 0.02, 0.07, 16), gold(), 0, 0.24, 0);
    mesh(new T.CylinderGeometry(0.0425, 0.0425, 0.06, 20), mat("#f3ead2"), 0, 0.06, 0);
    return { ...base, grip: "grip", handles: { grip: [0, 0, 0], tip: [0, 0.28, 0] } };
  }

  if (k === "camera") {
    mesh(new T.BoxGeometry(0.14, 0.1, 0.08), mat("#18191c", { rough: 0.5 }), 0, 0.03, 0);
    const lens = mesh(new T.CylinderGeometry(0.035, 0.04, 0.12, 16), mat("#0e0e10", { rough: 0.3 }), 0, 0.02, 0.09); lens.rotation.x = Math.PI / 2;
    return { ...base, grip: "grip", handles: { grip: [0, 0, 0], L: [0.07, 0, 0], R: [-0.07, 0, 0] } };
  }

  if (k === "medal") {
    mesh(new T.CylinderGeometry(0.035, 0.035, 0.006, 24), gold(), 0, 0, 0).rotation.x = Math.PI / 2;
    mesh(new T.BoxGeometry(0.025, 0.25, 0.003), mat(shirt), 0, 0.13, -0.01);
    return { ...base, handles: { grip: [0, 0, 0] } };
  }

  if (k === "flag" || k === "corner-flag") {
    const pole = k === "flag" ? 1.6 : 1.5;
    mesh(new T.CylinderGeometry(0.012, 0.012, pole, 8), mat("#f4f4f4"), 0, pole / 2, 0);
    const geo = new T.PlaneGeometry(k === "flag" ? 0.9 : 0.42, k === "flag" ? 0.6 : 0.32, 12, 4);
    const cloth = new T.Mesh(geo, mat(k === "flag" ? shirt : "#e63946", { side: T.DoubleSide }));
    const w = k === "flag" ? 0.9 : 0.42;
    cloth.position.set(w / 2, pole - (k === "flag" ? 0.3 : 0.16), 0); g.add(cloth); disp.push(geo);
    const p0 = Float32Array.from(geo.attributes.position.array as Float32Array);
    return {
      ...base, grip: "grip", handles: { grip: [0, 0.6, 0] },
      update(t) {
        const pa = geo.attributes.position;
        for (let i = 0; i < pa.count; i++) { const x = p0[i * 3] + w / 2; pa.setZ(i, Math.sin(x * 7 - t * 6) * 0.05 * x / w); }
        pa.needsUpdate = true;
      },
    };
  }

  // ── the transition clips (lib/star/transitions/plan.ts) ──
  if (k === "car" || k === "car-door") {
    // your real car, and its driver's door on its hinge (carProp.ts): one load shared by the two; its true paint baked in (paintLight)
    const id = (spec.label ?? "hatch") as import("../drive3d/cars").DriveCarId;
    const { CAR_FIT, doorHandle } = require_plan();
    const f = CAR_FIT[id] ?? CAR_FIT.hatch;
    const L = f.door.z0 - f.door.z1;
    const handles: Record<string, [number, number, number]> = k === "car-door"
      ? { grip: [0, 0, 0], handle: doorHandle(f) as [number, number, number], inner: [0.12, f.height * 0.55, -L + 0.3], edge: [0.2, f.height * 0.6, -L + 0.06] }
      : { grip: [0, 0, 0] };
    const ready = env
      ? import("./carProp").then(({ carParts, paintLight }) => carParts(T, env.loader, id, env.low, env.key).then((parts) => { paintLight(T, parts); g.add(k === "car" ? parts.body : parts.door); }))
      : Promise.resolve();
    return { ...base, handles, ready, dispose() { base.dispose(); g.traverse((o: any) => { if (o.isMesh && o.geometry && o.name !== "keep") o.geometry.dispose?.(); }); } };
  }
  if (k === "house-door") {
    // your house's front door (plan.ts FRONT_DOORS by tier): origin the hinge on the wall's inside face, the door along +x
    const { FRONT_DOORS, frontHandle, DOOR_T } = require_plan();
    const d = FRONT_DOORS[(spec.label ?? "starter") as keyof typeof FRONT_DOORS] ?? FRONT_DOORS.starter;
    const paint = mat(d.door, { rough: 0.55 }), frame = mat(d.frame, { rough: 0.5 }), metal = mat("#c9a14a", { metal: 0.7, rough: 0.3 });
    const w = d.width - 0.02, h = d.height - 0.02;
    mesh(new T.BoxGeometry(w, h, DOOR_T), paint, w / 2 + 0.01, h / 2 + 0.005, -DOOR_T / 2);
    // four raised panels on the outside, and a glass light at the top on the bigger houses
    for (const [px, py] of [[0.27, 0.27], [0.73, 0.27], [0.27, 0.7], [0.73, 0.7]]) mesh(new T.BoxGeometry(w * 0.36, h * 0.3, 0.012), frame, w * px + 0.01, h * py, -DOOR_T - 0.006);
    const hd = frontHandle(d);
    mesh(new T.BoxGeometry(0.13, 0.025, 0.03), metal, hd[0] - 0.03, hd[1], hd[2] + 0.035);
    mesh(new T.CylinderGeometry(0.012, 0.012, 0.05, 10), metal, hd[0] + 0.03, hd[1], hd[2] + 0.06).rotation.x = Math.PI / 2;
    // a letterbox
    mesh(new T.BoxGeometry(0.26, 0.05, 0.01), metal, w / 2, 0.95 * h * 0.55, -DOOR_T - 0.008);
    return { ...base, handles: { grip: [0, 0, 0], handle: hd as [number, number, number] } };
  }

  if (k === "chair") {
    // the office chair (the live signing's): its origin under the seat's back edge, facing +z
    const leather = mat("#231a16", { rough: 0.45 }), steel = mat("#222222", { metal: 0.6, rough: 0.4 });
    mesh(new T.BoxGeometry(0.52, 0.09, 0.5), leather, 0, 0.515, -0.23);
    const back = mesh(new T.BoxGeometry(0.52, 0.68, 0.1), leather, 0, 0.93, -0.52); back.rotation.x = -0.1;
    for (const s of [-1, 1]) mesh(new T.BoxGeometry(0.05, 0.04, 0.4), leather, s * 0.29, 0.72, -0.25);
    mesh(new T.BoxGeometry(0.06, 0.44, 0.06), steel, 0, 0.25, -0.23);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const l = mesh(new T.BoxGeometry(0.03, 0.025, 0.3), steel, Math.sin(a) * 0.15, 0.04, -0.23 + Math.cos(a) * 0.15); l.rotation.y = a; }
    return { ...base, handles: { grip: [0, 0.9, -0.5] } };
  }
  if (k === "clipboard") {
    mesh(new T.BoxGeometry(0.23, 0.31, 0.01), mat("#7a5230"), 0, 0.12, 0);
    mesh(new T.PlaneGeometry(0.2, 0.26), mat("#f7f3ea"), 0, 0.11, 0.0055);
    return { ...base, grip: "grip", handles: { grip: [0, 0, 0] } };
  }
  if (k === "water-bottle") {
    mesh(new T.CylinderGeometry(0.035, 0.035, 0.2, 16), mat(shirt), 0, 0.06, 0);
    mesh(new T.CylinderGeometry(0.015, 0.025, 0.04, 12), mat("#f4f4f4"), 0, 0.18, 0);
    return { ...base, grip: "grip", handles: { grip: [0, 0, 0] } };
  }
  if (k === "boots") {
    for (const s of [-1, 1]) mesh(new T.BoxGeometry(0.09, 0.08, 0.27), mat(spec.color ?? "#e8e8e8", { rough: 0.35 }), s * 0.06, 0.04, 0);
    return { ...base, handles: { grip: [0, 0.08, 0] } };
  }
  if (k === "bag") {
    // carried at the side: its length along the grip's own z, so it hangs along the leg, not across it
    mesh(new T.BoxGeometry(0.24, 0.26, 0.5), mat(spec.color ?? "#1f2433", { rough: 0.6 }), 0, -0.2, 0);
    return { ...base, grip: "grip", handles: { grip: [0, 0, 0] } };
  }
  if (k === "armband") {
    const r = new T.Mesh(new T.TorusGeometry(0.055, 0.02, 8, 18), mat("#fbbf24")); g.add(r); disp.push(r.geometry);
    return { ...base, handles: { grip: [0, 0, 0] } };
  }
  // ── story props (job I, 28 Nov 2026) ──
  // (the parked car is your real car now: the "car" prop above, from the transition clips)
  if (k === "bus") {
    // the open-top bus: its origin on the ground at its middle, the front to +z, the top deck's floor at 2.25 m
    // (presets/locations.ts BUS), a rail round it and the club's name down both sides
    const L = 10.4, W = 2.5, D = 2.25, paint = mat(spec.color ?? txt.shirt, { rough: 0.4 }), dark = mat("#1c1e22", { rough: 0.6 }), glass = mat("#9fb8c8", { rough: 0.15 });
    mesh(new T.BoxGeometry(W, D - 0.35, L), paint, 0, 0.35 + (D - 0.35) / 2 - 0.05, 0);
    mesh(new T.BoxGeometry(W + 0.02, 0.7, L - 1.2), glass, 0, 1.45, -0.2);
    mesh(new T.BoxGeometry(W - 0.1, 0.06, L - 0.2), mat("#3a3d42"), 0, D - 0.03, 0);
    const rail = mat("#f2f2ee", { metal: 0.4, rough: 0.3 });
    for (const sd of [-1, 1]) { mesh(new T.BoxGeometry(0.05, 0.05, L - 0.3), rail, sd * (W / 2 - 0.08), D + 0.95, 0); mesh(new T.BoxGeometry(0.06, 0.95, L - 0.3), paint, sd * (W / 2 - 0.05), D + 0.47, 0).scale.y = 0.6; }
    mesh(new T.BoxGeometry(W - 0.16, 0.05, 0.05), rail, 0, D + 0.95, L / 2 - 0.15);
    mesh(new T.BoxGeometry(W - 0.16, 0.05, 0.05), rail, 0, D + 0.95, -L / 2 + 0.15);
    for (const [x, z] of [[-1.15, 3.4], [1.15, 3.4], [-1.15, -3.2], [1.15, -3.2]] as const) { const w = mesh(new T.CylinderGeometry(0.5, 0.5, 0.3, 18), dark, x, 0.5, z); w.rotation.z = Math.PI / 2; }
    const nc = canvas(1024, 96); { const c2 = nc.getContext("2d")!; c2.fillStyle = txt.trim; c2.fillRect(0, 0, 1024, 96); c2.fillStyle = txt.shirt; c2.font = "900 64px system-ui"; c2.textAlign = "center"; c2.fillText(`${txt.club.toUpperCase().slice(0, 18)} · CHAMPIONS`, 512, 70); }
    for (const sd of [-1, 1]) { const pl = new T.Mesh(new T.PlaneGeometry(L - 1.4, 0.55), mat("#ffffff", { map: tex(nc) })); pl.position.set(sd * (W / 2 + 0.012), 0.8, 0); pl.rotation.y = sd * Math.PI / 2; g.add(pl); disp.push(pl.geometry); }
    return { ...base, handles: { grip: [0, D, 0] } };
  }
  if (k === "statue") {
    // the plinth and your statue in bronze: a still figure, an arm raised (a statue, so no face or fingers drawn),
    // its origin on the ground at the plinth's middle, facing +z
    const stone = mat("#b9b3a6", { rough: 0.95 }), bronze = mat("#8a6a3a", { metal: 0.55, rough: 0.35, emissive: "#2a1a08", emissiveIntensity: 0.25 });
    mesh(new T.BoxGeometry(1.3, 1.3, 1.3), stone, 0, 0.65, 0);
    mesh(new T.BoxGeometry(1.45, 0.08, 1.45), stone, 0, 1.3, 0);
    const pc = canvas(512, 128); { const c2 = pc.getContext("2d")!; c2.fillStyle = "#8a6a3a"; c2.fillRect(0, 0, 512, 128); c2.fillStyle = "#f2e2b8"; c2.font = "900 54px Georgia"; c2.textAlign = "center"; c2.fillText(txt.player.toUpperCase().slice(0, 16), 256, 64); c2.font = "28px Georgia"; c2.fillText(`No. ${txt.number}`, 256, 106); }
    const plaque = new T.Mesh(new T.PlaneGeometry(0.8, 0.2), mat("#ffffff", { map: tex(pc) })); plaque.position.set(0, 0.85, 0.652); g.add(plaque); disp.push(plaque.geometry);
    const Y0 = 1.34;
    for (const sd of [-1, 1]) { const leg = mesh(new T.CapsuleGeometry(0.1, 0.72, 4, 8), bronze, sd * 0.13, Y0 + 0.46, sd * 0.04); leg.rotation.x = sd * 0.08; }
    mesh(new T.CapsuleGeometry(0.2, 0.5, 4, 10), bronze, 0, Y0 + 1.15, 0);
    mesh(new T.SphereGeometry(0.15, 14, 10), bronze, 0, Y0 + 1.66, 0.02);
    const up = mesh(new T.CapsuleGeometry(0.065, 0.6, 4, 8), bronze, 0.3, Y0 + 1.72, 0.02); up.rotation.z = -0.35;
    const down = mesh(new T.CapsuleGeometry(0.065, 0.56, 4, 8), bronze, -0.3, Y0 + 1.1, 0.04); down.rotation.z = -0.18;
    mesh(new T.SphereGeometry(0.11, 12, 10), bronze, 0.18, Y0 + 0.11, 0.25);
    return { ...base, handles: { grip: [0, 2.2, 0], top: [0, Y0 + 1.9, 0] } };
  }
  if (k === "sheet") {
    // a cloth over the statue (a tall cone with a sag), its origin on the plinth's top
    const cloth = mat(spec.color ?? txt.shirt, { rough: 0.9, side: T.DoubleSide });
    mesh(new T.ConeGeometry(0.62, 2.1, 18, 1, true), cloth, 0, 1.05, 0);
    mesh(new T.SphereGeometry(0.2, 12, 8), cloth, 0, 2.05, 0);
    return { ...base, handles: { grip: [0.5, 1.2, 0.3] } };
  }
  if (k === "frame") {
    // a framed shirt, the shirt's back (name and number) to +z; two hands hold it at the sides
    const W = 0.62, H = 0.78;
    const c = canvas(512, 640);
    const c2 = c.getContext("2d")!; c2.fillStyle = "#f3efe6"; c2.fillRect(0, 0, 512, 640);
    const sc = canvas(512, 640); drawShirt(sc, shirt, trim, spec.number ?? txt.number, (spec.label ?? txt.surname).toUpperCase());
    c2.save(); c2.beginPath(); c2.moveTo(150, 60); c2.lineTo(362, 60); c2.lineTo(470, 160); c2.lineTo(410, 220); c2.lineTo(392, 200); c2.lineTo(392, 590); c2.lineTo(120, 590); c2.lineTo(120, 200); c2.lineTo(102, 220); c2.lineTo(42, 160); c2.closePath(); c2.clip(); c2.drawImage(sc, 0, 0); c2.restore();
    mesh(new T.BoxGeometry(W + 0.06, H + 0.06, 0.04), mat("#2b2016", { rough: 0.4 }), 0, 0, -0.02);
    const pic = new T.Mesh(new T.PlaneGeometry(W, H), mat("#ffffff", { map: tex(c), rough: 0.6 })); pic.position.z = 0.002; g.add(pic); disp.push(pic.geometry);
    return { ...base, grip: "grip", handles: { L: [W / 2 + 0.02, 0, 0], R: [-W / 2 - 0.02, 0, 0], grip: [0, 0, 0] } };
  }
  if (k === "mug") {
    mesh(new T.CylinderGeometry(0.042, 0.036, 0.1, 16), mat(spec.color ?? "#f2efe8"), 0, 0.05, 0);
    const h = new T.Mesh(new T.TorusGeometry(0.026, 0.008, 6, 12), mat(spec.color ?? "#f2efe8")); h.position.set(0.045, 0.05, 0); g.add(h); disp.push(h.geometry);
    return { ...base, grip: "grip", handles: { grip: [0, 0.05, 0] } };
  }
  if (k === "watch") {
    // a pocket watch: a gold case on a short chain, its face to +z
    const cs = mesh(new T.CylinderGeometry(0.026, 0.026, 0.01, 24), gold(), 0, 0, 0); cs.rotation.x = Math.PI / 2;
    const fc = new T.Mesh(new T.CircleGeometry(0.021, 24), mat("#f6f1e2")); fc.position.z = 0.0055; g.add(fc); disp.push(fc.geometry);
    mesh(new T.BoxGeometry(0.003, 0.07, 0.003), gold(), 0, 0.06, 0);
    return { ...base, handles: { grip: [0, 0, 0] } };
  }
  // anything else: a small box so a missing prop is visible, not invisible
  mesh(new T.BoxGeometry(0.1, 0.1, 0.1), mat("#ff00ff"));
  return base;
}

/** The contract, drawn from the career; the signature as far as the pen has got. */
function drawContract(c: HTMLCanvasElement, t: PropText, sig: Signature | undefined, ink: number, stamped: boolean, SIG: { x: number; y: number; w: number; h: number }) {
  const CW = c.width, CH = c.height;
  const g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, 0, CH); bg.addColorStop(0, "#fbf8f0"); bg.addColorStop(1, "#efe7d4");
  g.fillStyle = bg; g.fillRect(0, 0, CW, CH);
  g.strokeStyle = "rgba(160,120,40,.55)"; g.lineWidth = 6; g.strokeRect(14, 14, CW - 28, CH - 28);
  g.fillStyle = t.shirt; g.fillRect(14, 14, CW - 28, 18); g.fillStyle = t.trim; g.fillRect(14, 32, CW - 28, 6);
  g.textAlign = "center"; g.fillStyle = "#8a6a23"; g.font = "bold 22px Georgia, serif"; g.fillText("PROFESSIONAL CONTRACT", CW / 2, 84);
  g.fillStyle = "#1b140a";
  let size = 56; g.font = `900 ${size}px Georgia, serif`;
  while (g.measureText(t.club).width > CW - 80 && size > 26) { size -= 2; g.font = `900 ${size}px Georgia, serif`; }
  g.fillText(t.club, CW / 2, 150);
  g.font = "italic 22px Georgia, serif"; g.fillStyle = "#4b3b20"; g.fillText(`between the club and ${t.player}`, CW / 2, 188);
  g.textAlign = "left";
  let y = 250;
  for (const [label, value] of t.rows) {
    g.fillStyle = "#6b5630"; g.font = "bold 22px Georgia, serif"; g.fillText(label.toUpperCase(), 60, y);
    g.fillStyle = "#1b140a"; g.font = "900 34px Georgia, serif"; g.textAlign = "right"; g.fillText(value, CW - 60, y + 2); g.textAlign = "left";
    g.strokeStyle = "rgba(59,47,28,.25)"; g.lineWidth = 2; g.beginPath(); g.moveTo(60, y + 16); g.lineTo(CW - 60, y + 16); g.stroke();
    y += 62;
  }
  g.strokeStyle = "rgba(59,47,28,.8)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(50, 770); g.lineTo(290, 770); g.moveTo(330, 770); g.lineTo(590, 770); g.stroke();
  g.fillStyle = "#5b4a2c"; g.font = "bold 18px Georgia, serif";
  g.fillText(`FOR ${t.club.toUpperCase()}`.slice(0, 24), 50, 796); g.fillText(t.player.toUpperCase().slice(0, 24), 330, 796);
  // the club's signature (already there): a quick scrawl
  const R = rng(hashStr(t.manager));
  g.strokeStyle = "#1e3a8a"; g.lineWidth = 4; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath();
  for (let i = 0; i <= 40; i++) { const k = i / 40; const x = 60 + k * 200, yy = 745 - Math.sin(k * 22 + R.next()) * 12 * (1 - k * 0.6) - (i < 6 ? (6 - i) * 4 : 0); if (i) g.lineTo(x, yy); else g.moveTo(x, yy); }
  g.stroke();
  if (sig && ink > 0) {
    // ink along the strokes up to `ink` of the TIME (signatureAt), so the line ends at the nib
    const at = signatureAt(sig, ink);
    let left = at.ink * sig.total;
    g.strokeStyle = "#0b1020"; g.lineWidth = 4.5;
    for (const s of sig.strokes) {
      if (left <= 0) break;
      g.beginPath();
      for (let i = 0; i < s.length; i++) {
        const px = SIG.x + (s[i][0] / 300) * SIG.w, py = SIG.y + (s[i][1] / 60) * SIG.h;
        if (i === 0) { g.moveTo(px, py); continue; }
        const d = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
        if (d > left) { const f = left / d; g.lineTo(SIG.x + ((s[i - 1][0] + (s[i][0] - s[i - 1][0]) * f) / 300) * SIG.w, SIG.y + ((s[i - 1][1] + (s[i][1] - s[i - 1][1]) * f) / 60) * SIG.h); left = 0; break; }
        g.lineTo(px, py); left -= d;
      }
      g.stroke();
    }
  } else {
    g.fillStyle = "#b45309"; g.font = "bold 20px system-ui, sans-serif"; g.fillText("✕ sign here", SIG.x + 6, 755);
  }
  if (stamped) {
    g.save(); g.translate(CW / 2 + 70, 560); g.rotate(-0.16);
    g.strokeStyle = "rgba(190,24,40,.85)"; g.lineWidth = 9; g.strokeRect(-150, -48, 300, 96);
    g.fillStyle = "rgba(190,24,40,.85)"; g.textAlign = "center"; g.font = "900 64px system-ui, sans-serif"; g.fillText("SIGNED", 0, 24);
    g.restore();
  }
}

/** A shirt's back: the club colours, trim on the collar and cuffs, the name and number. */
function drawShirt(c: HTMLCanvasElement, shirt: string, trim: string, num: number, name: string) {
  const g = c.getContext("2d")!;
  const W = c.width, H = c.height;
  g.fillStyle = shirt; g.fillRect(0, 0, W, H);
  // folds
  const gr = g.createLinearGradient(0, 0, W, 0);
  gr.addColorStop(0, "rgba(0,0,0,0.18)"); gr.addColorStop(0.25, "rgba(255,255,255,0.06)"); gr.addColorStop(0.5, "rgba(0,0,0,0)"); gr.addColorStop(0.78, "rgba(255,255,255,0.05)"); gr.addColorStop(1, "rgba(0,0,0,0.2)");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = trim; g.fillRect(W * 0.38, 0, W * 0.24, H * 0.05);
  g.fillRect(0, H * 0.28, W * 0.2, H * 0.04); g.fillRect(W * 0.8, H * 0.28, W * 0.2, H * 0.04);
  g.textAlign = "center"; g.fillStyle = trim;
  let fs = 52; g.font = `900 ${fs}px system-ui, sans-serif`;
  while (g.measureText(name).width > W * 0.56 && fs > 22) { fs -= 2; g.font = `900 ${fs}px system-ui, sans-serif`; }
  g.fillText(name, W / 2, H * 0.24);
  g.font = "900 230px system-ui, sans-serif"; g.lineWidth = 8; g.strokeStyle = "rgba(0,0,0,0.25)";
  g.strokeText(String(num), W / 2, H * 0.62); g.fillText(String(num), W / 2, H * 0.62);
}
