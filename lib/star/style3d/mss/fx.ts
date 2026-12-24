/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * MSS EFFECTS (Mikey, 3 Dec 2026): a swerve trail, and a goal moment.
 *
 * Seen in the Mini Soccer Star clips he sent: a faint white line behind a
 * shot (the curve is easy to read), and on a goal the posts glow, a big word
 * sits on the net ("Curve Goals", "Imparável!") and confetti bursts.
 *
 * LOOKS ONLY. This reads the frame the 2D match hands over (EngineFrame) and
 * draws into the 3D view's own scene. It never simulates, never writes back,
 * and builds nothing while both switches in ./flags are off. Pitch metres →
 * three: X = x − CX, Y = z (up), Z = y (out from the goal line).
 */
import type { EngineFrame } from "../../engineFrame";
import { CX, GOAL_H, GOAL_W, HALF_LEN } from "../../pitch";
import { mssFlags } from "./flags";
import { shotWord, type PathPoint } from "./shotKind";
import { FlightShape } from "./flightShape";

const TRAIL_POOL = 110;
/** How far back along the path the trail reaches (s). */
const TRAIL_SECONDS = 1.2;
/** Slower than this (m/s) the ball draws no trail: a pass along the grass doesn't need one. */
const TRAIL_MIN_SPEED = 7;
/** The path kept for the word (s). */
const HISTORY_SECONDS = 1.6;
/** The goal moment's length (s). */
export const GOAL_MOMENT_S = 2.4;
const CONFETTI = 70;
const WORD_COLOURS = ["#ffe14a", "#ff8a1f"];
const CONFETTI_COLOURS = ["#ff5a5f", "#ffd23f", "#3ddc84", "#4cc9f0", "#ffffff"];

export interface MssFx {
  update(f: EngineFrame, dt: number): void;
  /** Seconds into the goal moment (-1 when none). */
  goalAge(): number;
  dispose(): void;
}

const wordTexture = (THREE: any, text: string) => {
  const c = document.createElement("canvas"); c.width = 640; c.height = 200;
  const g = c.getContext("2d")!;
  g.font = "900 120px Impact, 'Arial Black', system-ui, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.lineJoin = "round";
  g.lineWidth = 22; g.strokeStyle = "#7a2a00"; g.strokeText(text, 320, 106);
  const grad = g.createLinearGradient(0, 40, 0, 170);
  grad.addColorStop(0, WORD_COLOURS[0]); grad.addColorStop(1, WORD_COLOURS[1]);
  g.fillStyle = grad; g.fillText(text, 320, 106);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

const softTexture = (THREE: any) => {
  const c = document.createElement("canvas"); c.width = c.height = 32;
  const g = c.getContext("2d")!;
  const rg = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  rg.addColorStop(0, "rgba(255,255,255,1)"); rg.addColorStop(0.55, "rgba(255,255,255,0.7)"); rg.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = rg; g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

export function createMssFx(THREE: any, root: any, camera?: any): MssFx {
  const soft = softTexture(THREE);
  const owned: { dispose(): void }[] = [soft];

  // ── the trail: a chain of soft white dots along the ball's own recent path ──
  const trail: any[] = [];
  const trailMat = new THREE.SpriteMaterial({ map: soft, color: "#ffffff", transparent: true, depthWrite: false, opacity: 0.6 });
  owned.push(trailMat);
  for (let i = 0; i < TRAIL_POOL; i++) {
    const s = new THREE.Sprite(trailMat.clone()); s.visible = false; s.renderOrder = 6; root.add(s); trail.push(s); owned.push(s.material);
  }
  const hist: PathPoint[] = [];
  const histShape = new FlightShape();

  // ── the goal moment ──
  const group = new THREE.Group(); group.visible = false; root.add(group);
  const glowMat = new THREE.MeshBasicMaterial({ color: "#d9ff3d", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  owned.push(glowMat);
  const mkBox = (w: number, h: number, d: number, x: number, y: number) => {
    const geo = new THREE.BoxGeometry(w, h, d); owned.push(geo);
    const m = new THREE.Mesh(geo, glowMat); m.position.set(x, y, 0); m.renderOrder = 7; group.add(m); return m;
  };
  mkBox(0.42, GOAL_H, 0.42, -GOAL_W / 2, GOAL_H / 2);
  mkBox(0.42, GOAL_H, 0.42, GOAL_W / 2, GOAL_H / 2);
  mkBox(GOAL_W + 0.42, 0.42, 0.42, 0, GOAL_H);
  let word: any = null;
  let wordText = "";
  const conf: { s: any; vx: number; vy: number; vz: number }[] = [];
  for (let i = 0; i < CONFETTI; i++) {
    const m = new THREE.SpriteMaterial({ color: CONFETTI_COLOURS[i % CONFETTI_COLOURS.length], transparent: true, depthWrite: false });
    const s = new THREE.Sprite(m); s.scale.setScalar(0.16); s.visible = false; s.renderOrder = 8; group.add(s);
    conf.push({ s, vx: 0, vy: 0, vz: 0 }); owned.push(m);
  }
  let momentT = -1;
  let wasGoal = false;
  let goalZ = 0;
  let nowT = 0;

  const startMoment = (f: EngineFrame) => {
    const b = f.ball;
    goalZ = b && b.y >= HALF_LEN ? 2 * HALF_LEN : 0;
    // the word: from the ball's own path in the last second before the goal
    const path = hist.filter((p) => p.t >= nowT - 1.2);
    const text = shotWord(path, f.kind);
    if (word) { group.remove(word); word.material.map?.dispose(); word.material.dispose(); word = null; }
    wordText = text;
    const mat = new THREE.SpriteMaterial({ map: wordTexture(THREE, text), transparent: true, depthTest: false, depthWrite: false });
    word = new THREE.Sprite(mat); word.renderOrder = 9; group.add(word);
    const gx = b ? Math.max(-2.6, Math.min(2.6, b.x - CX)) : 0;
    group.position.set(0, 0, goalZ);
    word.position.set(gx * 0.4, GOAL_H + 1.0, 0);
    for (const c of conf) {
      c.s.position.set((Math.random() - 0.5) * GOAL_W, GOAL_H + 0.3, (Math.random() - 0.5) * 0.8);
      c.vx = (Math.random() - 0.5) * 5; c.vy = 3.5 + Math.random() * 4.5; c.vz = (Math.random() - 0.5) * 3;
      c.s.visible = true;
    }
    momentT = 0;
    group.visible = true;
  };

  // ── weather: rain streaks or snow, in a box that follows the camera ──
  const WX = 46, WY = 26, WZ = 46;
  const rainN = 1100, snowN = 600;
  const rainGeo = new THREE.BufferGeometry(), rainPos = new Float32Array(rainN * 6);
  const rainBase: number[] = [];
  for (let i = 0; i < rainN; i++) rainBase.push((Math.random() - 0.5) * WX, Math.random() * WY, (Math.random() - 0.5) * WZ);
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: "#e6f0ff", transparent: true, opacity: 0.7, depthWrite: false });
  const rain = new THREE.LineSegments(rainGeo, rainMat); rain.visible = false; rain.frustumCulled = false; rain.renderOrder = 6; root.add(rain);
  const snowGeo = new THREE.BufferGeometry(), snowPos = new Float32Array(snowN * 3);
  const snowBase: number[] = [];
  for (let i = 0; i < snowN; i++) snowBase.push((Math.random() - 0.5) * WX, Math.random() * WY, (Math.random() - 0.5) * WZ);
  snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({ map: soft, color: "#ffffff", size: 0.32, transparent: true, opacity: 0.9, depthWrite: false, sizeAttenuation: true });
  const snow = new THREE.Points(snowGeo, snowMat); snow.visible = false; snow.frustumCulled = false; snow.renderOrder = 6; root.add(snow);
  owned.push(rainGeo, rainMat, snowGeo, snowMat);
  let wxT = 0;
  const stepWeather = (kind: string, dt: number) => {
    rain.visible = kind === "rain"; snow.visible = kind === "snow";
    if (kind === "clear" || !camera) return;
    wxT += dt;
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
    if (kind === "rain") {
      for (let i = 0; i < rainN; i++) {
        let y = rainBase[i * 3 + 1] - 24 * dt; if (y < 0) y += WY; rainBase[i * 3 + 1] = y;
        const x = cx + rainBase[i * 3], z = cz + rainBase[i * 3 + 2], yy = Math.max(0, cy - WY / 2 + y);
        rainPos[i * 6] = x; rainPos[i * 6 + 1] = yy; rainPos[i * 6 + 2] = z;
        rainPos[i * 6 + 3] = x + 0.12; rainPos[i * 6 + 4] = yy - 0.7; rainPos[i * 6 + 5] = z;
      }
      rainGeo.attributes.position.needsUpdate = true;
    } else {
      for (let i = 0; i < snowN; i++) {
        let y = snowBase[i * 3 + 1] - 1.6 * dt; if (y < 0) y += WY; snowBase[i * 3 + 1] = y;
        snowPos[i * 3] = cx + snowBase[i * 3] + Math.sin(wxT * 0.7 + i) * 0.5;
        snowPos[i * 3 + 1] = Math.max(0.05, cy - WY / 2 + y);
        snowPos[i * 3 + 2] = cz + snowBase[i * 3 + 2] + Math.cos(wxT * 0.5 + i * 1.3) * 0.4;
      }
      snowGeo.attributes.position.needsUpdate = true;
    }
  };

  const placeTrail = (f: EngineFrame) => {
    const b = f.ball;
    const sp = b ? Math.hypot(b.vx, b.vy, b.vz) : 0;
    const on = !!b && b.live && sp >= TRAIL_MIN_SPEED;
    if (!on || hist.length < 2) { for (const s of trail) s.visible = false; return; }
    let j = hist.length - 1;
    for (let k = 0; k < TRAIL_POOL; k++) {
      const want = nowT - (k / TRAIL_POOL) * TRAIL_SECONDS;
      while (j > 0 && hist[j].t > want) j--;
      const p0 = hist[j], p1 = hist[Math.min(hist.length - 1, j + 1)], s = trail[k];
      if (nowT - p0.t > TRAIL_SECONDS + 0.2) { s.visible = false; continue; }
      // between the two recorded points either side of that moment, so a slow frame rate still draws a smooth line
      const span = p1.t - p0.t, u = span > 1e-6 ? Math.max(0, Math.min(1, (want - p0.t) / span)) : 0;
      const px = p0.x + (p1.x - p0.x) * u, py = p0.y + (p1.y - p0.y) * u, pz = p0.z + (p1.z - p0.z) * u;
      const fade = 1 - k / TRAIL_POOL;
      s.visible = true;
      s.position.set(px - CX, Math.max(0, pz) + 0.11, py);
      s.scale.setScalar(0.32 * (0.5 + 0.5 * fade));
      s.material.opacity = 0.8 * fade;
    }
  };

  return {
    goalAge: () => momentT,
    update(f, dt) {
      const flags = mssFlags();
      nowT = f.t;
      stepWeather(flags.weather, dt);
      const b = f.ball;
      if (b && b.live) {
        const d = flags.flightShape ? histShape.shape(b, f.phase) ?? b : b; // the trail follows the drawn ball
        hist.push({ x: d.x, y: d.y, z: d.z, t: f.t });
        while (hist.length > 2 && f.t - hist[0].t > HISTORY_SECONDS) hist.shift();
      } else if (!b) hist.length = 0;
      if (flags.trail) placeTrail(f); else for (const s of trail) s.visible = false;

      const goal = !!f.goalSide;
      if (flags.goal && goal && !wasGoal) startMoment(f);
      wasGoal = goal;
      if (!flags.goal && momentT >= 0) { momentT = -1; group.visible = false; }
      if (momentT >= 0) {
        momentT += dt;
        const t = momentT, k = Math.min(1, t / GOAL_MOMENT_S);
        glowMat.opacity = Math.max(0, (0.5 + 0.4 * Math.sin(t * 14)) * (1 - k));
        if (word) {
          const pop = t < 0.35 ? 1.2 * Math.sin((t / 0.35) * Math.PI * 0.5) : 1.2 - 0.2 * Math.min(1, (t - 0.35) / 0.25);
          const sc = Math.max(0.01, pop);
          word.scale.set(3.9 * sc, 1.22 * sc, 1);
          word.material.opacity = k > 0.8 ? Math.max(0, 1 - (k - 0.8) / 0.2) : 1;
        }
        for (const c of conf) {
          c.vy -= 9 * dt;
          c.s.position.x += c.vx * dt; c.s.position.y += c.vy * dt; c.s.position.z += c.vz * dt;
          if (c.s.position.y < 0.05) { c.s.position.y = 0.05; c.vy = 0; c.vx *= 0.8; c.vz *= 0.8; }
          c.s.material.opacity = Math.max(0, 1 - Math.max(0, k - 0.6) / 0.4);
        }
        if (t >= GOAL_MOMENT_S) { momentT = -1; group.visible = false; }
      }
    },
    dispose() {
      for (const s of trail) root.remove(s);
      root.remove(group);
      if (word) { word.material.map?.dispose(); word.material.dispose(); }
      for (const o of owned) o.dispose();
      void wordText;
    },
  };
}
