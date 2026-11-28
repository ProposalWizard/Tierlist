/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * KEY ITEMS IN 3D (job S, 28 Nov 2026): each key item's own little model for the pocket (lib/star/life/keyItems.ts
 * KeyLook), code-built (no downloads, nothing on the size budget), turning slowly on a dark velvet tray under one
 * sky light and one sun (the light rule: no new realtime lights). Real sizes (RUL-3D-006: a key is 9 cm, the bag
 * 60 cm, the watch 5 cm); the camera moves to frame each, the model never scales.
 *
 *  - brass-key: the old club room key, its bow, shaft and bit, the string and the cardboard tag;
 *  - ball-bag: the kit man's net bag, ten old balls inside, the drawstring knotted;
 *  - pocket-watch: the legend's watch, its case open, the hands stopped at twenty-three minutes, the chain.
 *
 * `startKeyItem3D(container, look)` runs it on the one shared renderer (three3d/perf.ts) and returns a dispose.
 * `?film` stills: window.__frameStep is not needed (it turns at a fixed speed from t = 0; `still: true` holds it).
 */
import type { KeyLook } from "../life/keyItems";
import { acquireRenderer } from "../three3d/perf";
import { TIER_PROFILES, quality3dTier } from "../three3d/quality";

/** How far the camera stands back for each (the model never scales). */
const FRAME: Record<KeyLook, { dist: number; y: number; look: number }> = {
  "brass-key": { dist: 0.17, y: 0.15, look: 0.0 },
  "ball-bag": { dist: 1.45, y: 0.95, look: 0.3 },
  "pocket-watch": { dist: 0.1, y: 0.11, look: 0.0 },
};

function tagCanvas(lines: string[]): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = 256; c.height = 160;
  const g = c.getContext("2d")!;
  g.fillStyle = "#c9a879"; g.fillRect(0, 0, 256, 160);
  g.fillStyle = "rgba(0,0,0,.08)"; for (let i = 0; i < 60; i++) g.fillRect(Math.random() * 256, Math.random() * 160, 2, 2);
  g.fillStyle = "#2a2017"; g.font = "700 26px 'Courier New', monospace"; g.textAlign = "center";
  lines.forEach((l, i) => g.fillText(l, 128, 62 + i * 34));
  g.beginPath(); g.arc(30, 80, 9, 0, Math.PI * 2); g.fillStyle = "#3a2d20"; g.fill();
  return c;
}
function dialCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f4eedf"; g.beginPath(); g.arc(128, 128, 126, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#2a2017"; g.font = "600 28px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
  const R = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  R.forEach((t, i) => { const a = (i / 12) * Math.PI * 2; g.fillText(t, 128 + Math.sin(a) * 98, 128 - Math.cos(a) * 98); });
  for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; g.fillRect(128 + Math.sin(a) * 118 - 1, 128 - Math.cos(a) * 118 - 1, 2, i % 5 ? 3 : 7); }
  // stopped: the minute hand on twenty-three, the hour hand just past three
  const hand = (a: number, len: number, w: number) => { g.save(); g.translate(128, 128); g.rotate(a); g.fillRect(-w / 2, -len, w, len + 12); g.restore(); };
  hand((23 / 60) * Math.PI * 2, 96, 5); hand(((3 + 23 / 60) / 12) * Math.PI * 2, 62, 8);
  g.beginPath(); g.arc(128, 128, 8, 0, Math.PI * 2); g.fill();
  return c;
}
function netCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = 128; c.height = 128;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 128, 128); g.strokeStyle = "#f2f0ea"; g.lineWidth = 5;
  for (let i = -128; i < 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke(); }
  return c;
}

/** Build one key item's model into a group (its foot at y = 0). Pure three.js, no renderer: the pocket and the stills share it. */
export function buildKeyItem(THREE: any, look: KeyLook): any {
  const g = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: "#c69a3c", metalness: 0.92, roughness: 0.3 });
  if (look === "brass-key") {
    const k = new THREE.Group();
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0045, 10, 28), brass); bow.position.x = -0.038;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 16), brass); collar.rotation.z = Math.PI / 2; collar.position.x = -0.019;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.062, 12), brass); shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.013;
    const bit = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.003), brass); bit.position.set(0.036, -0.008, 0);
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.006, 0.0034), new THREE.MeshStandardMaterial({ color: "#1b1712" })); notch.position.set(0.034, -0.012, 0);
    k.add(bow, collar, shaft, bit, notch);
    k.rotation.x = Math.PI / 2; k.position.y = 0.006;
    g.add(k);
    // the string and the cardboard tag
    const str = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0009, 5, 24, Math.PI * 1.3), new THREE.MeshStandardMaterial({ color: "#d9cfb6", roughness: 0.95 }));
    str.rotation.x = Math.PI / 2; str.position.set(-0.064, 0.0015, 0.006); g.add(str);
    const tagM = new THREE.MeshStandardMaterial({ map: canvasTex(THREE, tagCanvas(["OLD CLUB ROOM", "WHEN THEY", "LET YOU"])), roughness: 0.95 });
    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.0012, 0.031), [null, null, tagM, null, null, null].map((m) => m ?? new THREE.MeshStandardMaterial({ color: "#b8956a" })));
    tag.position.set(-0.098, 0.0012, 0.016); tag.rotation.y = 0.35; g.add(tag);
  } else if (look === "ball-bag") {
    const ballM = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });
    const cols = ["#f2f0ea", "#e9e3d6", "#d8cfbf", "#f2f0ea", "#cfc4ae"];
    const at = [[0, 0.11, 0], [0.2, 0.11, 0.05], [-0.19, 0.11, 0.06], [0.05, 0.11, 0.2], [-0.05, 0.11, -0.19], [0.17, 0.11, -0.14], [-0.15, 0.11, -0.12], [0.03, 0.32, 0.03], [0.12, 0.31, -0.08], [-0.1, 0.31, 0.08]];
    at.forEach(([x, y, z], i) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 12), ballM(cols[i % cols.length])); b.position.set(x, y, z); g.add(b); });
    // dark panels on the balls (an old match ball's look), as small caps
    const panel = new THREE.MeshStandardMaterial({ color: "#2a2b2e", roughness: 0.7 });
    at.forEach(([x, y, z], i) => { const p = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), panel); const a = i * 1.7; p.position.set(x + Math.cos(a) * 0.09, y + 0.05, z + Math.sin(a) * 0.09); p.scale.set(1, 0.35, 1); p.lookAt(x, y, z); g.add(p); });
    // the net over them: a see-through sack, pulled in at the neck
    const pts = [[0.0, 0.0], [0.27, 0.03], [0.33, 0.18], [0.3, 0.36], [0.19, 0.5], [0.05, 0.6], [0.03, 0.7]].map(([r, y]) => new THREE.Vector2(r, y));
    const netT = canvasTex(THREE, netCanvas()); netT.wrapS = netT.wrapT = THREE.RepeatWrapping; netT.repeat.set(10, 6);
    const net = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), new THREE.MeshStandardMaterial({ map: netT, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9 }));
    g.add(net);
    const cord = new THREE.MeshStandardMaterial({ color: "#2b4a8a", roughness: 0.85 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 16), cord); ring.rotation.x = Math.PI / 2; ring.position.y = 0.62; g.add(ring);
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.007, 6, 18, Math.PI), cord); tail.position.set(0.08, 0.66, 0); tail.rotation.z = -0.9; g.add(tail);
  } else {
    // the watch lying open on the tray: the case, the glass, the dial at twenty-three minutes, the crown, the chain
    const w = new THREE.Group();
    const caseM = brass;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 40), caseM); w.add(body);
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.0215, 40), new THREE.MeshStandardMaterial({ map: canvasTex(THREE, dialCanvas()), roughness: 0.5 }));
    dial.rotation.x = -Math.PI / 2; dial.position.y = 0.0042; w.add(dial);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.0225, 24, 8, 0, Math.PI * 2, 0, 0.45), new THREE.MeshStandardMaterial({ color: "#eaf4f8", transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.2, depthWrite: false }));
    glass.position.y = -0.016; w.add(glass);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0235, 0.0018, 8, 40), caseM); rim.rotation.x = Math.PI / 2; rim.position.y = 0.0045; w.add(rim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.005, 14), caseM); crown.rotation.z = Math.PI / 2; crown.position.set(0.0275, 0, 0); w.add(crown);
    const bowR = new THREE.Mesh(new THREE.TorusGeometry(0.0055, 0.0011, 6, 16), caseM); bowR.position.set(0.033, 0, 0); bowR.rotation.x = Math.PI / 2; w.add(bowR);
    // the open lid, stood up behind
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.0025, 40), caseM); lid.position.set(-0.026, 0.02, 0); lid.rotation.z = Math.PI / 2 - 0.25; w.add(lid);
    w.position.y = 0.004; g.add(w);
    for (let i = 0; i < 12; i++) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.0022, 0.0006, 5, 10), caseM); l.position.set(0.04 + i * 0.0036, 0.001, Math.sin(i * 0.5) * 0.006); l.rotation.set(Math.PI / 2, 0, i % 2 ? Math.PI / 2 : 0); g.add(l); }
  }
  g.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // the key and its tag are long: their middle on the tray's middle
  if (look === "brass-key") g.children.forEach((c: any) => { c.position.x += 0.04; });
  return g;
}

function canvasTex(THREE: any, c: HTMLCanvasElement) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

/** Run a key item on the shared renderer in `container`: it turns slowly on a velvet tray. Returns dispose. */
export async function startKeyItem3D(container: HTMLElement, look: KeyLook, o: { still?: boolean } = {}): Promise<() => void> {
  const THREE: any = await import("three");
  const prof = TIER_PROFILES[quality3dTier()];
  const { renderer, release, isOwner } = acquireRenderer(THREE, container, prof);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = prof.shadows;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0c0e12");
  const { RoomEnvironment }: any = await import("three/examples/jsm/environments/RoomEnvironment.js");
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  scene.add(new THREE.HemisphereLight("#fff2dc", "#2a2420", 0.9));
  const sun = new THREE.DirectionalLight("#ffe7c4", 1.6);
  const F = FRAME[look];
  sun.position.set(-F.dist * 1.2, F.dist * 3, F.dist * 1.6); sun.castShadow = prof.shadows;
  Object.assign(sun.shadow.camera, { left: -F.dist, right: F.dist, top: F.dist, bottom: -F.dist, near: 0.01, far: F.dist * 8 });
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0004;
  scene.add(sun);
  // the velvet tray
  const tray = new THREE.Mesh(new THREE.CircleGeometry(F.dist * 1.6, 48), new THREE.MeshStandardMaterial({ color: "#3a1f2a", roughness: 0.98 }));
  tray.rotation.x = -Math.PI / 2; tray.receiveShadow = true; scene.add(tray);
  const item = buildKeyItem(THREE, look); scene.add(item);
  const cam = new THREE.PerspectiveCamera(36, 1, F.dist * 0.05, F.dist * 20);
  cam.position.set(0, F.y, F.dist); cam.lookAt(0, F.look, 0);
  const resize = () => { const w = container.clientWidth || 1, h = container.clientHeight || 1; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  resize();
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null; ro?.observe(container);
  let t = 0, last = performance.now();
  item.rotation.y = 0.6;
  renderer.setAnimationLoop(() => {
    const now = performance.now(); const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!o.still) { t += dt; item.rotation.y = 0.6 + t * 0.45; }
    renderer.render(scene, cam);
    frames++;
  });
  let frames = 0;
  // stills: how many frames it has drawn
  if (typeof window !== "undefined") (window as any).__keyItem3d = { frames: () => frames };
  // only stop the loop while it is still ours (a second copy may have the one shared renderer now)
  return () => { ro?.disconnect(); if (isOwner()) renderer.setAnimationLoop(null); pmrem.dispose(); release(scene); };
}
