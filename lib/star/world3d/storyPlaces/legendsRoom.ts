/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE ROOMS THE KEY ITEMS OPEN, the 3D (job S, 28 Nov 2026). Plans in ./plan.ts (OLD_ROOM, LOUNGE); called from
 * ./build.ts with its painters and helpers, so they share job N's look and light rule: everything code-built in
 * vertex colours and joined into a few draws, pictures drawn on canvases here, one sky light and one sun, glow
 * planes for lamps (never a new realtime light).
 *
 *  - THE OLD CLUB ROOM (the brass key, lib/star/life/keyItems.ts). A strip of old corridor and, through its door,
 *    the room they locked when the old lads retired: the honours board over the fireplace, the long table, the
 *    trophy cabinet, the team photographs, two armchairs under dust sheets. Before the key (the career does not
 *    have "old-club-room" yet) the door is shut and the room is dark; `show("key")` puts the key in the lock,
 *    `show("unlock")` swings the door in and brings the lamps up. Once it is yours the door stands open and the
 *    sheets are off.
 *  - THE LEGENDS' LOUNGE (the stopped watch). The matchday lounge where the old players sit: the long window on
 *    the pitch, the bar, three round tables, framed old shirts. `show("your-chair")` puts the brass plate with
 *    your name on the chair by the window (there already once it is yours).
 *
 * First versions (Harry, 28 Nov: "they might not be perfect but then we can pass over and perfect them").
 * Invented words only: no real people, no real brands.
 */
import { seatObject, standObject } from "../smartObject";
import { shadeOf } from "../gymPlace";
import { OLD_ROOM, LOUNGE } from "./plan";
import { cv, rnd, outsideCanvas, signCanvasOf } from "./canvases";

const FONT = "Georgia, 'Times New Roman', serif";

/** The honours board: dark wood, gold letters, the club's name and its years (invented, plain words). */
function honoursCanvas(club: string): HTMLCanvasElement {
  const [c, g] = cv(768, 456);
  g.fillStyle = "#3b2416"; g.fillRect(0, 0, 768, 456);
  const r = rnd(5);
  for (let i = 0; i < 300; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,.08)" : "rgba(255,220,170,.04)"; g.fillRect(r() * 768, r() * 456, 30 + r() * 120, 1 + r() * 2); }
  g.strokeStyle = "#c9a24a"; g.lineWidth = 6; g.strokeRect(14, 14, 740, 428); g.lineWidth = 2; g.strokeRect(26, 26, 716, 404);
  g.fillStyle = "#e2bf62"; g.textAlign = "center";
  g.font = `700 40px ${FONT}`; g.fillText(club.toUpperCase().slice(0, 28), 384, 78);
  g.font = `italic 600 24px ${FONT}`; g.fillText("Honours", 384, 112);
  const rows = [["1921", "Founded on Station Road"], ["1934", "Champions, Third Division"], ["1952", "Cup winners"], ["1961", "Promoted"], ["1968", "Champions"], ["1974", "Cup winners"], ["1979", "Last game at the old ground"]];
  g.font = `600 23px ${FONT}`;
  rows.forEach(([y, t], i) => { g.textAlign = "right"; g.fillText(y, 250, 158 + i * 38); g.textAlign = "left"; g.fillText(t, 282, 158 + i * 38); });
  return c;
}

/** An old team photograph: sepia, two rows of men in the old kit, a white mount, the year under it. */
function teamPhotoCanvas(seed: number, year: string): HTMLCanvasElement {
  const [c, g] = cv(320, 240);
  const r = rnd(seed);
  g.fillStyle = "#f1eadb"; g.fillRect(0, 0, 320, 240);
  g.fillStyle = "#9c8463"; g.fillRect(18, 16, 284, 178);
  const sky = g.createLinearGradient(0, 16, 0, 120); sky.addColorStop(0, "#c8b593"); sky.addColorStop(1, "#a8916d");
  g.fillStyle = sky; g.fillRect(18, 16, 284, 104);
  g.fillStyle = "#7f6a4c"; g.fillRect(18, 120, 284, 74);
  const man = (x: number, y: number, s: number) => {
    g.fillStyle = "#3d3022"; g.beginPath(); g.arc(x, y, 7 * s, 0, Math.PI * 2); g.fill();
    g.fillStyle = r() < 0.5 ? "#4a3a2a" : "#5a4834"; g.fillRect(x - 10 * s, y + 7 * s, 20 * s, 26 * s);
    g.fillStyle = "#d9ccb3"; g.fillRect(x - 9 * s, y + 33 * s, 18 * s, 12 * s);
  };
  for (let i = 0; i < 6; i++) man(48 + i * 45, 62, 1);
  for (let i = 0; i < 5; i++) man(70 + i * 45, 104, 1.05);
  g.fillStyle = "#5a4834"; g.beginPath(); g.arc(160, 178, 9, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#4a3a2a"; g.font = `italic 700 20px ${FONT}`; g.textAlign = "center"; g.fillText(year, 160, 222);
  g.fillStyle = "rgba(90,60,20,.14)"; g.fillRect(0, 0, 320, 240);
  return c;
}

/** An old shirt in a frame: the club colour, a collar with laces, the number on a white patch. */
function framedShirtCanvas(shirt: string, trim: string, n: number): HTMLCanvasElement {
  const [c, g] = cv(256, 320);
  g.fillStyle = "#1d1a17"; g.fillRect(0, 0, 256, 320);
  g.fillStyle = "#efe9dc"; g.fillRect(14, 14, 228, 292);
  g.fillStyle = shirt;
  g.beginPath(); g.moveTo(70, 70); g.lineTo(100, 58); g.lineTo(156, 58); g.lineTo(186, 70); g.lineTo(226, 118); g.lineTo(200, 140); g.lineTo(184, 124); g.lineTo(184, 262); g.lineTo(72, 262); g.lineTo(72, 124); g.lineTo(56, 140); g.lineTo(30, 118); g.closePath(); g.fill();
  g.fillStyle = trim; g.fillRect(104, 56, 48, 14);
  g.strokeStyle = trim; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(120, 74 + i * 7); g.lineTo(136, 74 + i * 7); g.stroke(); }
  g.fillStyle = "#f4f1ea"; g.fillRect(104, 120, 48, 56);
  g.fillStyle = "#16181c"; g.font = `900 44px system-ui, sans-serif`; g.textAlign = "center"; g.fillText(String(n), 128, 165);
  return c;
}

/** The door's face: old varnished wood in four panels, the brass plate, "CLUB ROOM". */
function oldDoorCanvas(): HTMLCanvasElement {
  const [c, g] = cv(256, 512);
  g.fillStyle = "#5b3a22"; g.fillRect(0, 0, 256, 512);
  const r = rnd(9);
  for (let i = 0; i < 200; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,.07)" : "rgba(255,210,160,.05)"; g.fillRect(r() * 256, r() * 512, 1 + r() * 2, 30 + r() * 90); }
  g.strokeStyle = "rgba(0,0,0,.45)"; g.lineWidth = 5;
  for (const [x, y, w, h] of [[26, 30, 92, 190], [138, 30, 92, 190], [26, 260, 92, 220], [138, 260, 92, 220]]) g.strokeRect(x, y, w, h);
  g.fillStyle = "#c9a24a"; g.fillRect(70, 226, 116, 30);
  g.fillStyle = "#3b2416"; g.font = `700 17px ${FONT}`; g.textAlign = "center"; g.fillText("CLUB ROOM", 128, 247);
  return c;
}

/** The stopped clock on the mantel. */
function clockCanvas(): HTMLCanvasElement {
  const [c, g] = cv(128, 128);
  g.fillStyle = "#f2ead6"; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#3b2416"; g.lineWidth = 5; g.stroke();
  g.fillStyle = "#3b2416"; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillRect(64 + Math.sin(a) * 48 - 2, 64 - Math.cos(a) * 48 - 4, 4, 8); }
  g.strokeStyle = "#1d1a17"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.sin(-0.6) * 28, 64 - Math.cos(-0.6) * 28); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.sin(2.4) * 42, 64 - Math.cos(2.4) * 42); g.stroke();
  return c;
}

/** The brass plate for your chair in the lounge. */
function chairPlateCanvas(name: string): HTMLCanvasElement {
  const [c, g] = cv(256, 64);
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "#e4c56e"); gr.addColorStop(1, "#a9822f");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 64);
  g.fillStyle = "#3b2416"; g.font = `700 24px ${FONT}`; g.textAlign = "center"; g.fillText(name.toUpperCase().slice(0, 18), 128, 42);
  return c;
}

/** What ./build.ts hands over: its painters and helpers (the same look as every story place). */
export interface RoomKit {
  THREE: any; env: any; time: string; W2: number; D2: number; H: number;
  P: any; S: any; L: any; Gl: any;
  room: (o: { floor: "carpet" | "boards" | "oak" | "stone" | "marble"; floorColour?: string; floorRough?: number; paint: string; ceil?: string; lights?: [number, number][]; lightW?: number }) => void;
  pic: (c: any, w: number, h: number, x: number, y: number, z: number, ry?: number, o?: { lit?: boolean; alpha?: boolean; rough?: number }) => any;
  soft: (w: number, h: number, d: number, c: string, x: number, y: number, z: number, r?: number, rx?: number, ry?: number, rz?: number) => void;
  glow: (x: number, z: number, w: number, d: number) => void;
  mesh: (g: any, m: any, o?: { cast?: boolean; receive?: boolean }) => any;
  tex: (c: HTMLCanvasElement, rep?: [number, number]) => any;
  objects: any[]; plants: [number, number, any, number][];
  shows: Record<string, () => void>; updates: ((dt: number) => void)[];
  hemi: any; sun: any; Lt: { hemi: number; sunI: number };
}

/** The lamps a room can dim: own meshes (not the merged lit painter), so the light can come up. */
function lamps(k: RoomKit, at: [number, number][], y: number, on: boolean) {
  const { THREE } = k;
  const bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(on ? "#ffe2a6" : "#3a3328"), toneMapped: false });
  const parts: any[] = [];
  for (const [x, z] of at) {
    k.S.cyl(0.006, 0.006, k.H - y - 0.25, "#2a2622", x, (k.H + y + 0.25) / 2, z, 0, 0, 0, 5);
    k.P.cyl(0.07, 0.26, 0.22, "#2f4a36", x, y + 0.16, z, 0, 0, 0, 18);
    const g = new THREE.SphereGeometry(0.07, 10, 7); g.translate(x, y + 0.04, z); parts.push(g);
  }
  const { mergeGeometries } = k.env;
  const bulbs = k.mesh(mergeGeometries(parts), bulbM, { receive: false });
  for (const g of parts) g.dispose();
  // the pools of light on the floor: their own glow mesh so they can fade in
  const gl: any[] = [];
  for (const [x, z] of at) { const g = new THREE.PlaneGeometry(3.2, 2.6); g.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2)); g.applyMatrix4(new THREE.Matrix4().makeTranslation(x, 0.007, z)); gl.push(g); }
  const glowM = new THREE.MeshBasicMaterial({ map: k.tex(glowCanvasLike(k)), color: new THREE.Color("#ffd9a0").multiplyScalar(0.22), transparent: true, opacity: on ? 1 : 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const pools = k.mesh(mergeGeometries(gl), glowM, { receive: false });
  pools.renderOrder = 2;
  for (const g of gl) g.dispose();
  return { bulbM, glowM, bulbs, pools };
}
function glowCanvasLike(_k: RoomKit): HTMLCanvasElement {
  const [c, g] = cv(128, 128);
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return c;
}

/** Wood panelling to dado height along a wall run (x0..x1 at z, or z0..z1 at x). */
function panelRun(k: RoomKit, a: number, b: number, fixed: number, along: "x" | "z", face: 1 | -1) {
  const h = 1.15, wood = "#5a3b24", rail = "#3f2817";
  const len = b - a, mid = (a + b) / 2;
  const off = fixed + face * 0.03;
  if (along === "x") { k.P.box(len, h, 0.04, wood, mid, h / 2, off); k.P.box(len, 0.06, 0.07, rail, mid, h + 0.02, off); }
  else { k.P.box(0.04, h, len, wood, off, h / 2, mid); k.P.box(0.07, 0.06, len, rail, off, h + 0.02, mid); }
  // the raised panels
  const n = Math.max(1, Math.round(len / 0.9));
  for (let i = 0; i < n; i++) {
    const c = a + (i + 0.5) * (len / n);
    if (along === "x") k.P.box(len / n - 0.14, h - 0.3, 0.02, shadeOf(wood, 1.12), c, h / 2, off + face * 0.025);
    else k.P.box(0.02, h - 0.3, len / n - 0.14, shadeOf(wood, 1.12), off + face * 0.025, h / 2, c);
  }
}

export function buildLegendsRoom(id: "old-club-room" | "legends-lounge", k: RoomKit): void {
  if (id === "old-club-room") oldClubRoom(k);
  else lounge(k);
}

// ═══════════════════════════════════════════════════════════════════════════
function oldClubRoom(k: RoomKit) {
  const { THREE, env, W2, D2, H, P, S, Gl, pic, soft, objects, shows, updates } = k;
  const O = OLD_ROOM;
  const open = env.has.has("old-club-room");
  const wz = O.wallZ, d = O.door;
  k.room({ floor: "oak", floorRough: 0.55, paint: "#3f5546", ceil: "#e6dfcf", lights: [] });

  // ── the wall between the corridor and the room, and the corridor's side of it ──
  const wallM = new THREE.MeshStandardMaterial({ color: "#3f5546", roughness: 0.9 });
  const corM = new THREE.MeshStandardMaterial({ color: "#d9d0bc", roughness: 0.9 });
  for (const [x0, x1] of [[-W2, d.x - d.w2], [d.x + d.w2, W2]] as [number, number][]) {
    const w = x1 - x0, x = (x0 + x1) / 2;
    const a = k.mesh(new THREE.PlaneGeometry(w, H), wallM); a.position.set(x, H / 2, wz - 0.05); a.rotation.y = Math.PI;
    const b = k.mesh(new THREE.PlaneGeometry(w, H), corM); b.position.set(x, H / 2, wz + 0.05);
    P.box(w, H, 0.08, "#5d554a", x, H / 2, wz);
  }
  P.box(d.w2 * 2 + 0.02, H - d.h, 0.1, "#5d554a", d.x, d.h + (H - d.h) / 2, wz);
  for (const s of [-1, 1]) P.box(0.09, d.h + 0.06, 0.16, "#2f2117", d.x + s * (d.w2 + 0.045), (d.h + 0.06) / 2, wz);
  P.box(d.w2 * 2 + 0.2, 0.08, 0.16, "#2f2117", d.x, d.h + 0.04, wz);
  // the corridor: a strip light (always on), a radiator, the old notice board, a worn runner on the floor
  k.L.box(1.4, 0.03, 0.18, "#f3efe2", 0, H - 0.02, (wz + D2) / 2);
  k.glow(0, (wz + D2) / 2, 3.4, 1.6);
  S.box(1.2, 0.6, 0.08, "#d6d2c8", -2.4, 0.5, wz + 0.1);
  pic(signCanvasOf("NOTICES", ["Away travel: coach 7am", "Lost: one flask", "Old room: keys at reception"], { band: env.kit.shirt }), 0.8, 0.6, 2.4, 1.6, wz + 0.06);
  P.box(1.0, 0.006, D2 - wz - 0.2, "#6e2a2a", 0, 0.003, (wz + D2) / 2);

  // ── the door: hung on its left post, opening into the room ──
  const hinge = new THREE.Group(); hinge.position.set(d.x - d.w2, 0, wz - 0.01); env.scene.add(hinge);
  const doorM = new THREE.MeshStandardMaterial({ map: k.tex(oldDoorCanvas()), roughness: 0.6 });
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(d.w2 * 2 - 0.02, d.h - 0.02, 0.05), doorM);
  leaf.position.set(d.w2, d.h / 2, 0); leaf.castShadow = true; hinge.add(leaf);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 7), new THREE.MeshStandardMaterial({ color: "#c9a24a", metalness: 0.85, roughness: 0.3 }));
  knob.position.set(d.w2 * 2 - 0.12, 1.0, 0.05); hinge.add(knob);
  // the key in the lock (shown by the moment)
  const keyG = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: "#c69a3c", metalness: 0.9, roughness: 0.32 });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 14), brass); bow.position.set(0, 0, 0.075);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 6), brass); shaft.rotation.x = Math.PI / 2; shaft.position.set(0, 0, 0.04);
  keyG.add(bow, shaft); keyG.position.set(d.w2 * 2 - 0.12, 0.9, 0.03); keyG.visible = false; hinge.add(keyG);
  let doorWant = open ? 1.75 : 0, doorNow = doorWant;
  hinge.rotation.y = doorNow;

  // ── the honours board over the fireplace (north) ──
  pic(honoursCanvas(env.club), 2.3, 1.36, 0, 2.08, -D2 + 0.02, 0, { rough: 0.6 });
  objects.push(standObject({ id: "honours", kind: "spot", label: "The honours board", front: [0, -3.2], face: [0, -D2], verb: "Read it", lines: ["Every year the club won something, in gold paint. The last line is 1979."], pickR: 1.0, pickH: 2.8, who: "you" }));
  // the fireplace: the surround, the mantel, the grate, the logs, the stopped clock and two small cups on the mantel
  const [hx0, hx1, hz0, hz1] = O.hearth;
  P.box(hx1 - hx0, 0.06, hz1 - hz0 + 0.1, "#6a625a", 0, 0.03, (hz0 + hz1) / 2);
  for (const s of [-1, 1]) P.box(0.22, 1.12, 0.2, "#7a6a58", s * 0.68, 0.56, -D2 + 0.1);
  P.box(1.7, 0.08, 0.32, "#5a3b24", 0, 1.16, -D2 + 0.16);
  P.box(1.14, 0.84, 0.06, "#1b1714", 0, 0.45, -D2 + 0.03);
  for (const [x, rz] of [[-0.18, 0.2], [0.12, -0.25], [0, 0.05]]) P.cyl(0.05, 0.05, 0.42, "#4a3324", x, 0.12, -D2 + 0.22, 0, rz, Math.PI / 2, 8);
  const fire = k.mesh(new THREE.PlaneGeometry(0.7, 0.32), new THREE.MeshBasicMaterial({ color: "#ff8a3a", transparent: true, opacity: open ? 0.85 : 0, toneMapped: false, depthWrite: false }), { receive: false });
  fire.position.set(0, 0.22, -D2 + 0.2);
  pic(clockCanvas(), 0.26, 0.26, 0, 1.36, -D2 + 0.09, 0, { rough: 0.5 });
  P.box(0.32, 0.32, 0.08, "#3b2416", 0, 1.36, -D2 + 0.05);
  for (const s of [-1, 1]) { S.cyl(0.035, 0.05, 0.12, "#c9a440", s * 0.55, 1.26, -D2 + 0.16, 0, 0, 0, 12); S.cyl(0.06, 0.02, 0.06, "#c9a440", s * 0.55, 1.35, -D2 + 0.16, 0, 0, 0, 12); }

  // ── panelling round the room (not the corridor) ──
  panelRun(k, -W2, -0.85, -D2, "x", 1); panelRun(k, 0.85, W2, -D2, "x", 1);
  panelRun(k, -D2, wz, -W2, "z", 1); panelRun(k, -D2, wz, W2, "z", -1);

  // ── the long oak table, eight chairs, the minute book, an old laced ball, glasses ──
  const [tx0, tx1, tz0, tz1] = O.table, tx = (tx0 + tx1) / 2, tz = (tz0 + tz1) / 2;
  soft(tx1 - tx0, 0.07, tz1 - tz0, "#6b4528", tx, O.tableTop, tz, 0.02);
  for (const [x, z] of [[tx0 + 0.1, tz0 + 0.1], [tx1 - 0.1, tz0 + 0.1], [tx0 + 0.1, tz1 - 0.1], [tx1 - 0.1, tz1 - 0.1]]) P.cyl(0.05, 0.04, O.tableTop - 0.03, "#4a2f1b", x, (O.tableTop - 0.03) / 2, z, 0, 0, 0, 10);
  for (let i = 0; i < 4; i++) for (const [side, z] of [[-1, O.chairsZ[0]], [1, O.chairsZ[1]]] as [number, number][]) {
    const x = tx0 + 0.34 + i * ((tx1 - tx0 - 0.68) / 3);
    P.box(0.44, 0.05, 0.42, "#5a3b24", x, 0.47, z);
    soft(0.4, 0.05, 0.38, "#6e2a2a", x, 0.505, z, 0.02);
    for (const [lx, lz] of [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]]) P.box(0.035, 0.46, 0.035, "#3f2817", x + lx, 0.23, z + lz);
    const bz = z + (side < 0 ? -0.2 : 0.2);
    P.box(0.42, 0.55, 0.04, "#5a3b24", x, 0.78, bz);
  }
  P.box(0.34, 0.05, 0.25, "#2a3b5a", tx - 0.6, O.tableTop + 0.06, tz + 0.05, 0, 0.2); P.box(0.3, 0.012, 0.22, "#efe7d3", tx - 0.6, O.tableTop + 0.09, tz + 0.05, 0, 0.2);
  P.ball(0.11, "#8a5a32", tx + 0.25, O.tableTop + 0.15, tz - 0.05, 12);
  P.box(0.012, 0.012, 0.14, "#d8c7a0", tx + 0.25, O.tableTop + 0.255, tz - 0.05);
  for (let i = 0; i < 3; i++) Gl.cyl(0.035, 0.03, 0.1, "#e8f2f6", tx + 0.7 + i * 0.13, O.tableTop + 0.09, tz + 0.1);
  objects.push(standObject({ id: "minute-book", kind: "spot", label: "The minute book", front: [tx - 0.6, tz1 + 0.75], face: [tx - 0.6, tz], verb: "Open it", lines: ["The club's minutes, in fountain pen. The last meeting: 'Room to be locked. Key to the senior pro.'"], pickR: 0.5, pickH: 1.2, who: "you" }));

  // ── the trophy cabinet (west): the wood frame, glass, three shelves of old cups and a pennant row above ──
  const [cx0, cx1, cz0, cz1] = O.cabinet, cz = (cz0 + cz1) / 2;
  P.box(cx1 - cx0, 2.0, cz1 - cz0, "#4a2f1b", (cx0 + cx1) / 2, 1.0, cz);
  P.box(0.02, 1.8, cz1 - cz0 - 0.16, "#2a1d14", cx1 - 0.04, 1.04, cz);
  for (const y of [0.45, 0.95, 1.45]) P.box(cx1 - cx0 - 0.08, 0.025, cz1 - cz0 - 0.16, "#6b4528", (cx0 + cx1) / 2, y, cz);
  const cups: [number, number, string, number][] = [[0.47, -2.4, "#c9a440", 1.2], [0.47, -1.6, "#c4c8cc", 1], [0.47, -0.8, "#c9a440", 0.9], [0.97, -2.3, "#c4c8cc", 0.8], [0.97, -1.5, "#c9a440", 1.1], [0.97, -0.6, "#c4c8cc", 0.9], [1.47, -1.9, "#c9a440", 1.3], [1.47, -1.0, "#c4c8cc", 0.8]];
  for (const [y, z, col, s] of cups) {
    const x = (cx0 + cx1) / 2 + 0.05;
    S.cyl(0.05 * s, 0.07 * s, 0.05 * s, col, x, y + 0.03 * s, z, 0, 0, 0, 12);
    S.cyl(0.02 * s, 0.02 * s, 0.1 * s, col, x, y + 0.1 * s, z, 0, 0, 0, 8);
    S.cyl(0.09 * s, 0.04 * s, 0.16 * s, col, x, y + 0.23 * s, z, 0, 0, 0, 14);
    for (const dz of [-1, 1]) S.ring(0.035 * s, 0.008 * s, col, x, y + 0.24 * s, z + dz * 0.1 * s, 0, 0, 0);
  }
  Gl.box(0.01, 1.8, cz1 - cz0 - 0.16, "#dcecf2", cx1 + 0.005, 1.04, cz);
  for (let i = 0; i < 5; i++) { const z = cz0 + 0.3 + i * 0.6, c = i % 2 ? env.kit.shirt : env.kit.trim; P.geo(new THREE.ConeGeometry(0.13, 0.5, 3), c, -W2 + 0.02, 2.4, z, 0, 0, Math.PI / 2); }
  objects.push(standObject({ id: "cabinet", kind: "spot", label: "The trophy cabinet", front: [-2.75, -1.4], face: [-W2, -1.4], verb: "Look", lines: ["Old cups behind glass, the silver gone dark. A space on the bottom shelf, dusted round."], pickR: 0.8, pickH: 2.1, who: "you" }));
  // a framed old shirt on the west wall by the door end
  pic(framedShirtCanvas(env.kit.shirt, env.kit.trim, 9), 0.6, 0.75, -W2 + 0.02, 1.75, 1.4, Math.PI / 2, { rough: 0.5 });

  // ── the photographs and the sideboard (east) ──
  const [sx0, sx1, sz0, sz1] = O.sideboard, sz = (sz0 + sz1) / 2;
  P.box(sx1 - sx0, 0.85, sz1 - sz0, "#4a2f1b", (sx0 + sx1) / 2, 0.425, sz);
  for (let i = 0; i < 3; i++) P.box(0.02, 0.7, (sz1 - sz0) / 3 - 0.06, "#5a3b24", sx0 - 0.005, 0.43, sz0 + (i + 0.5) * ((sz1 - sz0) / 3));
  Gl.cyl(0.06, 0.08, 0.26, "#c88a4a", (sx0 + sx1) / 2, 0.98, sz - 0.4, 0, 0, 0, 12);
  S.box(0.5, 0.02, 0.32, "#c4c8cc", (sx0 + sx1) / 2, 0.86, sz + 0.3);
  const years = ["1934", "1952", "1961", "1968", "1974", "1979"];
  years.forEach((y, i) => {
    const z = -3.3 + i * 0.95, yy = i % 2 ? 1.55 : 1.95;
    P.box(0.04, 0.48, 0.62, "#1d1a17", W2 - 0.03, yy, z);
    pic(teamPhotoCanvas(20 + i, y), 0.56, 0.42, W2 - 0.055, yy, z, -Math.PI / 2, { rough: 0.6 });
  });
  objects.push(standObject({ id: "photos", kind: "spot", label: "The team photographs", front: [2.6, -1.3], face: [W2, -1.3], verb: "Look at them", lines: ["Six teams in sepia. He's on four of them, front row, arms folded."], pickR: 1.4, pickH: 2.4, who: "you" }));

  // ── the armchairs by the fire, under dust sheets until the room is yours ──
  O.arm.forEach(([x, z], i) => {
    const facing = i === 0 ? Math.PI / 2 - 0.5 : -Math.PI / 2 + 0.5;
    const bx = -Math.sin(facing) * 0.3, bz = -Math.cos(facing) * 0.3;
    soft(0.78, 0.42, 0.78, "#5a2a1c", x, 0.21, z, 0.06, 0, facing);
    soft(0.66, 0.12, 0.6, "#6a3322", x + Math.sin(facing) * 0.04, 0.46, z + Math.cos(facing) * 0.04, 0.05, 0, facing);
    soft(0.8, 0.62, 0.18, "#5a2a1c", x + bx, 0.72, z + bz, 0.07, 0, facing);
    for (const s of [-1, 1]) { const rx = Math.cos(facing) * 0.34 * s, rz = -Math.sin(facing) * 0.34 * s; soft(0.14, 0.3, 0.7, "#5a2a1c", x + rx, 0.55, z + rz, 0.06, 0, facing); }
    if (!open) soft(0.92, 1.08, 0.92, "#e9e4d8", x, 0.54, z, 0.18, 0, facing);
    else objects.push(seatObject({ id: `arm-${i}`, label: "Armchair", at: [x, z], facing, seats: 1, y: 0.5, front: 0.2, lines: ["His chair. Or it was."] }));
  });

  // ── the lamps: two over the table, one by the board; off until the key ──
  const lm = lamps(k, [[-0.7, tz], [0.7, tz], [0, -3.1]], 2.05, open);
  // the light: dark before the key, up as the door swings in
  let lightNow = open ? 1 : 0, lightWant = lightNow;
  const setLight = (v: number) => {
    k.hemi.intensity = k.Lt.hemi * (0.22 + 0.78 * v);
    k.sun.intensity = k.Lt.sunI * (0.25 + 0.75 * v);
    lm.glowM.opacity = v;
    lm.bulbM.color.set("#3a3328").lerp(new THREE.Color("#ffe2a6"), v);
    (fire.material as any).opacity = 0.85 * v;
  };
  setLight(lightNow);
  shows.key = () => { keyG.visible = true; };
  shows.unlock = () => { keyG.visible = true; doorWant = 1.75; lightWant = 1; };
  updates.push((dt) => {
    if (doorNow !== doorWant) { doorNow += Math.sign(doorWant - doorNow) * Math.min(Math.abs(doorWant - doorNow), dt * 1.1); hinge.rotation.y = doorNow; }
    if (lightNow !== lightWant && doorNow > 0.5) { lightNow = Math.min(lightWant, lightNow + dt * 0.7); setLight(lightNow); }
  });
  objects.push(standObject({ id: "club-room-door", kind: "door", label: "The club room door", front: [0.3, 3.3], face: [0, wz], verb: open ? "Go in" : "Try the handle", lines: open ? ["The old club room. Yours to walk into."] : ["Locked. The brass plate says CLUB ROOM."], pickR: 0.6, pickH: 2.2, who: "you" }));
  void D2;
}

// ═══════════════════════════════════════════════════════════════════════════
function lounge(k: RoomKit) {
  const { THREE, env, W2, D2, H, P, S, Gl, pic, soft, objects, shows } = k;
  const Lg = LOUNGE;
  const yours = env.has.has("legends-lounge");
  k.room({ floor: "carpet", floorRough: 0.95, paint: "#d4c7ae", ceil: "#ede6d6", lights: [[-2.3, -1.5], [0.6, -2.0], [-0.9, 1.1], [2.6, 0]], lightW: 0.45 });
  // the long window on the pitch (north): the stand opposite under the floodlights, mullions, a sill
  pic(outsideCanvas("pitch-night", env.kit.shirt), W2 * 2 - 0.8, 1.85, 0, 1.6, -D2 + 0.02, 0, { lit: true });
  for (let i = 0; i <= 6; i++) P.box(0.07, 1.95, 0.08, "#2b2a28", -W2 + 0.4 + i * ((W2 * 2 - 0.8) / 6), 1.6, -D2 + 0.05);
  P.box(W2 * 2 - 0.7, 0.07, 0.3, "#5a3b24", 0, 0.66, -D2 + 0.15);
  Gl.box(W2 * 2 - 0.8, 1.85, 0.01, "#d8ecf4", 0, 1.6, -D2 + 0.07);
  // panelling under the window and round the room
  panelRun(k, -W2, W2, -D2, "x", 1); panelRun(k, -D2, D2, -W2, "z", 1);
  // the bar (east): the wood front, the brass rail, the pumps, the shelves of bottles behind, the mirror
  const [bx0, bx1, bz0, bz1] = Lg.bar, bz = (bz0 + bz1) / 2;
  P.box(bx1 - bx0, Lg.barTop - 0.05, bz1 - bz0, "#5a3b24", (bx0 + bx1) / 2, (Lg.barTop - 0.05) / 2, bz);
  soft(bx1 - bx0 + 0.12, 0.06, bz1 - bz0 + 0.1, "#3f2817", (bx0 + bx1) / 2 - 0.04, Lg.barTop, bz, 0.02);
  S.cyl(0.02, 0.02, bz1 - bz0, "#c9a24a", bx0 - 0.12, 0.2, bz, Math.PI / 2, 0, 0, 8);
  for (let i = 0; i < 3; i++) { S.cyl(0.025, 0.025, 0.4, "#c9a24a", bx0 + 0.15, Lg.barTop + 0.2, bz - 0.6 + i * 0.6, 0, 0, 0, 8); P.box(0.05, 0.14, 0.03, i % 2 ? env.kit.shirt : "#1d1a17", bx0 + 0.15, Lg.barTop + 0.46, bz - 0.6 + i * 0.6); }
  for (const y of [1.35, 1.75]) {
    P.box(0.28, 0.03, bz1 - bz0, "#5a3b24", W2 - 0.14, y, bz);
    for (let i = 0; i < 9; i++) Gl.cyl(0.035, 0.04, 0.26, ["#6b8a3a", "#a5532a", "#c8a24a", "#5a2a6a"][i % 4], W2 - 0.14, y + 0.14, bz0 + 0.25 + i * ((bz1 - bz0 - 0.5) / 8), 0, 0, 0, 8);
  }
  // the framed old shirts (west), a team photograph each side
  [-1.8, 0, 1.8].forEach((z, i) => { P.box(0.04, 0.82, 0.66, "#1d1a17", -W2 + 0.03, 1.75, z); pic(framedShirtCanvas(env.kit.shirt, env.kit.trim, [7, 9, 4][i]), 0.6, 0.76, -W2 + 0.055, 1.75, z, Math.PI / 2, { rough: 0.5 }); });
  pic(teamPhotoCanvas(31, "1968"), 0.62, 0.46, -W2 + 0.055, 1.65, -3.0, Math.PI / 2, { rough: 0.6 });
  objects.push(standObject({ id: "shirts", kind: "spot", label: "The old shirts", front: [-3.6, 0], face: [-W2, 0], verb: "Look", lines: ["Three old shirts in frames. Laced collars, heavy cotton, numbers sewn on by hand."], pickR: 1.4, pickH: 2.4, who: "you" }));
  // the three round tables, a leather chair each side, a pot of tea and the biscuits nobody touches
  Lg.tables.forEach(([x, z], i) => {
    P.cyl(Lg.tableR, Lg.tableR, 0.05, "#6b4528", x, 0.74, z, 0, 0, 0, 28); P.cyl(0.05, 0.08, 0.72, "#3f2817", x, 0.36, z, 0, 0, 0, 10); P.cyl(0.28, 0.3, 0.03, "#3f2817", x, 0.015, z, 0, 0, 0, 16);
    P.cyl(0.08, 0.07, 0.14, "#f2efe8", x - 0.12, 0.84, z); P.cyl(0.11, 0.11, 0.015, "#f2efe8", x + 0.15, 0.775, z + 0.08, 0, 0, 0, 16);
    for (let b = 0; b < 4; b++) P.cyl(0.025, 0.025, 0.012, "#c89a5a", x + 0.1 + (b % 2) * 0.06, 0.79, z + 0.04 + Math.floor(b / 2) * 0.06, 0, 0, 0, 10);
    for (const s of [-1, 1]) {
      const ax = x + s * Lg.chairOff, facing = s < 0 ? Math.PI / 2 : -Math.PI / 2;
      soft(0.62, 0.38, 0.62, "#5a2a1c", ax, 0.19, z, 0.06);
      soft(0.5, 0.1, 0.5, "#6a3322", ax, 0.42, z, 0.04);
      soft(0.14, 0.6, 0.64, "#5a2a1c", ax + s * 0.25, 0.68, z, 0.06);
      for (const dz of [-1, 1]) soft(0.56, 0.24, 0.12, "#5a2a1c", ax, 0.52, z + dz * 0.27, 0.05);
      objects.push(seatObject({ id: `chair-${i}-${s < 0 ? "w" : "e"}`, label: "Chair", at: [ax, z], facing, seats: 1, y: 0.47, front: 0.2, lines: ["Sit down. The tea's still warm."] }));
    }
  });
  // your chair by the window: the brass plate with your name (the moment puts it on; there once it is yours)
  const [wx, wz] = Lg.tables[1];
  const plate = pic(chairPlateCanvas(env.you.name), 0.32, 0.08, wx + Lg.chairOff + 0.33, 0.72, wz, Math.PI / 2, { rough: 0.35 });
  plate.visible = yours;
  shows["your-chair"] = () => { plate.visible = true; };
  objects.push(standObject({ id: "your-chair", kind: "spot", label: "Your chair", front: [wx + Lg.chairOff, wz + 0.9], face: [wx + Lg.chairOff, wz], verb: "Look", lines: yours ? [`A brass plate on the arm: ${env.you.name}.`] : ["An empty chair by the window, a programme on it."], pickR: 0.5, pickH: 1.2, who: "you" }));
  // the honours plaque by the door and a coat stand
  pic(signCanvasOf("THE LOUNGE", ["Former players and guests", "Matchdays from one o'clock"], { band: env.kit.shirt }), 0.7, 0.5, -1.4, 1.7, D2 - 0.02, Math.PI);
  S.cyl(0.02, 0.025, 1.8, "#3f2817", -3.9, 0.9, 3.1, 0, 0, 0, 8); soft(0.4, 0.8, 0.2, "#2d3a4b", -3.9, 1.35, 3.12, 0.05);
  k.plants.push([3.9, 3.2, "fiddle", 1.5], [-4.1, -3.3, "palm", 1.2]);
  void H;
}
