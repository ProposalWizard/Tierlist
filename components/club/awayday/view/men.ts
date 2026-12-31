/** Everybody on their feet: your five, theirs, the two keepers, the stewards. The club's own people, dressed for the day. */
import * as THREE from "three";
import type { Player } from "@/lib/club/view-api";
import type { Ground } from "@/lib/club/awayday/ground";
import type { GetIn } from "@/lib/club/awayday/getin";
import { stretch, WIND, type Keeper, type Man, type Match } from "@/lib/club/awayday/match";
import { MINE, type Footballer } from "@/lib/club/awayday/teams";
import { Act, People, type Cast } from "../../view/people";
import type { ClubSet } from "../../view/set";
import type { Shared } from "../../view/skin";
import { OURS, THEIR } from "./place";
import { U } from "./shape";

export const RED = ["#cf2f2b", "#fff3da"] as const;
const KIND: Record<string, Player> = { Striker: "nine", Winger: "winger", Playmaker: "captain", Stopper: "centrehalf", Keeper: "keeper" }, idOf = (f: Footballer) => { const i = MINE.indexOf(f); return i >= 0 ? i + 1 : 20 + Number(f.id.slice(1)); };
type Side = "mine" | "theirs" | "myKeeper" | "theirKeeper" | "steward";
export class Men {
  readonly group = new THREE.Group(); private p: Record<Side, People>; private kit: Record<Side, [THREE.Color, THREE.Color]>; private m = new THREE.Matrix4(); private o = new THREE.Object3D(); readonly spots = new THREE.Group(); private rings: THREE.InstancedMesh; readonly ball: THREE.Mesh; private shade: THREE.Mesh; private roll = new THREE.Quaternion(); private last = new THREE.Vector3(); /** each man's own bounce when something happens to him */ private hop = new Map<number, number>();
  constructor(g: Ground, set: ClubSet, u: Shared, mat: THREE.Material) {
    const geo = set.models.get("person.1")!, make = (n: number) => { const q = new People(geo.geo, geo.far, u, n); this.group.add(q.group); return q; }, c = (a: string, b: string): [THREE.Color, THREE.Color] => [new THREE.Color(a), new THREE.Color(b)];
    this.p = { mine: make(8), theirs: make(8), myKeeper: make(2), theirKeeper: make(2), steward: make(8) }; this.kit = { mine: c(...RED), theirs: c(...g.kit), myKeeper: c("#37c978", "#12352a"), theirKeeper: c("#e86fb0", "#3a1f3a"), steward: c("#e8ff2e", "#1d2530") };
    this.rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.62 * U, 0.8 * U, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false }), 12); this.rings.frustumCulled = false; this.rings.count = 0; this.rings.renderOrder = 3; this.rings.setColorAt(0, new THREE.Color()); this.group.add(this.rings);
    const b = set.models.get("thing.ball")!; this.ball = new THREE.Mesh(b.geo.clone().center(), mat); this.ball.castShadow = false; this.ball.visible = false; this.group.add(this.ball); this.shade = new THREE.Mesh(new THREE.CircleGeometry(0.24 * U, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#0c1a10", transparent: true, opacity: 0.45, depthWrite: false })); this.shade.renderOrder = 2; this.group.add(this.shade);
  }
  jump(id: number) { this.hop.set(id, 0); }
  private put(side: Side, l: Cast[]) { this.p[side].cast(l, ...this.kit[side]); }
  private ring(l: { x: number; z: number; col: string; k?: number }[]) { const o = this.o, c = new THREE.Color(); l.forEach((r, i) => { o.position.set(r.x * U, 0.1, r.z * U); o.rotation.set(0, 0, 0); o.scale.setScalar(r.k ?? 1); o.updateMatrix(); this.rings.setMatrixAt(i, o.matrix); this.rings.setColorAt(i, c.set(r.col)); }); this.rings.count = l.length; this.rings.instanceMatrix.needsUpdate = true; if (this.rings.instanceColor) this.rings.instanceColor.needsUpdate = true; }
  /** On the way in. */
  getin(s: GetIn, time: number) {
    const mine: Cast[] = [], keep: Cast[] = []; for (const m of s.men) { if (m.state === "in") continue; const act = m.state === "sat" ? Act.Sit : m.state === "led" ? Act.Off : m.moving ? Act.Jog : Act.Stand; const f = MINE[m.i], q: Cast = { id: idOf(f), kind: KIND[f.role], x: m.x * U, z: -m.y * U, ry: Math.PI - m.face, act, ph: m.state === "sat" ? -6 + Math.sin(time * 2) * 0.3 : m.moving ? m.ph * 1.5 : time * 2 + m.i }; (f.keeper ? keep : mine).push(q); }
    this.put("mine", mine); this.put("myKeeper", keep); this.put("theirs", []); this.put("theirKeeper", []); this.put("steward", s.stewards.map((w, i) => ({ id: 60 + i, kind: "sunday" as Player, x: w.x * U, z: -w.y * U, ry: Math.PI - w.face, act: w.moving ? Act.Walk : Act.Stand, ph: w.moving ? w.ph * 1.4 : time * 2 + i })));
    const l = s.lead; this.ring(l ? [{ x: l.x, z: -l.y, col: "#ffffff" }, ...s.men.filter((m) => m.state === "run" && m.lit > 0).map((m) => ({ x: m.x, z: -m.y, col: "#ff3b2f", k: 1.25 }))] : []); this.ball.visible = this.shade.visible = false;
  }
  /** Walking out: yours up the middle, theirs waiting in a line. */
  walk(us: Footballer[], them: Footballer[], t: number) {
    const mine: Cast[] = [], keep: Cast[] = []; us.forEach((f, i) => { const y = 56 + t * 4.6 - i * 1.2, x = (i % 2 ? 0.62 : -0.62), far = Math.max(0, y - 54) / 6, q: Cast = { id: idOf(f), kind: KIND[f.role], x: (x + (i - (us.length - 1) / 2) * 1.5 * Math.min(1, far)) * U, z: -Math.min(y, 62.5 + (i % 2) * 0.8) * U, ry: Math.PI, act: y < 62.5 ? Act.Jog : Act.Stand, ph: t * 11 + i }; (f.keeper ? keep : mine).push(q); });
    const row = (f: Footballer, i: number): Cast => ({ id: idOf(f), kind: KIND[f.role], x: (i - 2) * 2.5 * U, z: -72 * U, ry: 0, act: Act.Stand, ph: t * 2 + i }); this.put("mine", mine); this.put("myKeeper", keep); this.put("theirs", them.map(row).filter((_, i) => !them[i].keeper)); this.put("theirKeeper", them.map(row).filter((_, i) => them[i].keeper)); this.put("steward", []); this.ring([]); this.ball.visible = this.shade.visible = false;
  }
  /** from the match's own ground to the world: x, height, z in metres */
  static at(mine: boolean, x: number, y: number): [number, number] { return mine ? [x, -(THEIR - y)] : [x, -(OURS + y)]; }
  match(m: Match, time: number, dt: number, still = false) {
    const mine = m.now.mine, at = (x: number, y: number) => Men.at(mine, x, y), face = (f: number) => (mine ? f : Math.PI - f), after = m.phase === "after", end = m.now.end, goal = end === "goal"; const cast = (q: Man, attacking: boolean): Cast => { const [x, z] = at(q.x, q.y), v = Math.hypot(q.vx, q.vy), glad = after && m.t > 0.2 && (attacking ? goal : !goal), sad = after && m.t > 0.35 && (attacking ? !goal : goal), wind = attacking && m.wind >= 0 && m.atk[m.has] === q, aim = attacking && m.aiming && m.atk[m.has] === q; let act = v > 0.5 ? (v > 2.4 ? Act.Jog : Act.Walk) : Act.Stand, ph = v > 0.5 ? q.ph * 1.45 : time * 2 + q.x; if (wind || aim) { act = Act.Kick; ph = Math.PI * 1.5 * (wind ? Math.min(1, 0.66 + (m.wind / WIND) * 0.4) : 1); } if (q.kick > 0 && q.kick < 0.34) { act = Act.Kick; ph = Math.PI * 1.5 + Math.min(1, q.kick / 0.13) * Math.PI; } if (glad) { act = Act.Cheer; ph = time * 8 + q.x; } if (sad) act = v > 0.5 ? Act.Walk : Act.Off; return { id: idOf(q.who), kind: KIND[q.who.role], x: x * U, z: z * U, ry: face(q.face), act, ph }; };
    const A = m.atk.map((q) => cast(q, true)), D = m.def.map((q) => cast(q, false)), k = m.keeper; this.put(mine ? "mine" : "theirs", A.filter((_, i) => !m.atk[i].who.keeper)); this.put(mine ? "theirs" : "mine", D); this.put("steward", []);
    // a keeper pressed into attack keeps his own shirt
    const extra = A.filter((_, i) => m.atk[i].who.keeper); if (mine) this.put("myKeeper", extra); else this.put("theirKeeper", extra); this.keeper(m, k, mine, time);
    const b = m.ball, [bx, bz] = at(b.x, b.y), p = this.ball.position; p.set(bx * U, b.z * U * 1.35, bz * U); this.ball.scale.setScalar(0.36 * U); this.ball.visible = this.shade.visible = true; const dx = p.x - this.last.x, dz = p.z - this.last.z, d = Math.hypot(dx, dz); if (d > 1e-4 && d < 3) { this.roll.setFromAxisAngle(new THREE.Vector3(dz / d, 0, -dx / d), d / (0.18 * U)); this.ball.quaternion.premultiply(this.roll); } this.last.copy(p); this.shade.position.set(p.x, 0.07, p.z); this.shade.scale.setScalar(1 + Math.max(0, b.z) * 0.35); (this.shade.material as THREE.MeshBasicMaterial).opacity = 0.5 / (1 + Math.max(0, b.z) * 0.5);
    const c = m.has >= 0 ? m.atk[m.has] : null, rings: { x: number; z: number; col: string; k?: number }[] = []; if (m.phase !== "after" && !still) { if (c) { const [x, z] = at(c.x, c.y); rings.push({ x, z, col: mine ? "#e6ff4d" : "#ff5a43", k: 1 }); } if (mine && m.phase === "play" && !m.flying) m.atk.forEach((q, i) => { if (i === m.has) return; const [x, z] = at(q.x, q.y); rings.push({ x, z, col: "#ffffff", k: 1.05 + Math.sin(time * 6 + i) * 0.09 }); }); if (mine && m.flying === "pass" && m.atk[m.to]) { const q = m.atk[m.to], [x, z] = at(q.x, q.y); rings.push({ x, z, col: "#e6ff4d", k: 1.1 }); } } this.ring(rings); void dt;
  }
  private keeper(m: Match, k: Keeper, mine: boolean, time: number) {
    const side: Side = mine ? "theirKeeper" : "myKeeper", regular = k.who.keeper, [x, z] = Men.at(mine, k.x, k.y), ry = mine ? k.turn : Math.PI - k.turn, d = k.dive, end = m.phase === "after" ? m.now.end : null, glad = end !== null && m.t > 0.7 && end !== "goal", set = m.flying === "shot" || m.wind >= 0, act = d ? Act.Cheer : glad ? Act.Cheer : set ? Act.Hammer : Act.Stand; void regular;
    this.put(side, [{ id: idOf(k.who), kind: "keeper", x: x * U, z: z * U, ry, act, ph: d ? 0 : glad ? time * 8 : set ? -0.9 : time * 2 }]); if (!d) return;
    // at full stretch: hands where the rules have them, boots trailing on the same line
    const s = stretch(k), c = Math.cos(k.turn), n = Math.sin(k.turn), sx = mine ? 1 : 1, wx = (l: number) => k.x + c * l * sx, wy = (l: number) => k.y - n * l, lift = Math.min(1, d.t / 0.16), fall = Math.max(0, d.t - 0.42), hz = Math.max(0.32, s.hz - fall * fall * 6), span = Math.hypot(s.hx, s.hz - 0.25) || 1, lean = Math.atan2(s.hx, Math.max(0.1, s.hz - 0.2)) * lift, L = 2.35, ux = Math.sin(lean), uz = Math.cos(lean), foot = Math.max(0.12, hz - L * uz), fx = s.hx - ux * L * Math.min(1, 0.55 + 0.45 * lift) * (span > 0 ? 1 : 1); const [px, pz] = Men.at(mine, wx(fx), wy(fx)), o = this.o; const roll = mine ? -lean : -lean; o.position.set(px * U, foot * U, pz * U); o.rotation.set(0, 0, 0); o.scale.set(1.6 * 1.08, 1.6 * 1.14, 1.6 * 1.08);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), across = new THREE.Vector3(...(() => { const [ax, az] = Men.at(mine, k.x + c, k.y - n); return [ax - x, 0, az - z] as [number, number, number]; })()), axis = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), across).normalize(); o.quaternion.setFromAxisAngle(axis, lean).multiply(q); void roll; o.updateMatrix(); this.m.copy(o.matrix); this.p[side].pose(0, this.m);
  }
  dispose() { Object.values(this.p).forEach((q) => q.dispose()); this.ball.geometry.dispose(); }
}
