/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE CROWD LIGHT PAGE for scripts/crowd3d/shots.mjs (docs/plans/CROWD.md): one crowd scene alone, no Next.js.
 *   ?area=farewell | ovation | ballondor | awards | karting
 *   ?t=<s>                 the scene's moment (debugSeek); karting runs its own clock
 *   ?cam=x,y,z,tx,ty,tz    the camera put there for every frame (a wide view of the same moment)
 *   ?crowd=0               the scene as before the crowd kit (a before still; lib/star/crowd3d/switch.ts)
 *   window.__drawn         the last frame of the real scene: draw calls, triangles, skinned draws
 *   window.__texMem()      the scene's texture memory, estimated from every texture it holds (MB)
 */
import * as THREE from "three";
import { ovationPlan } from "@/lib/star/ovation";
import { nightPlan } from "@/lib/star/ballonDorNight";
import { awardsPlan } from "@/lib/star/awardsNight";
import { previewCareer } from "@/lib/star/retirementPreview";
import { computeSeasonAwardStats, type AwardWinner, type SeasonAwardStats } from "@/lib/star/seasonAwards";
import { makeInitialCareer } from "@/lib/star/careerFlow";
import { NATIONAL_LEAGUE_CLUBS } from "@/lib/star/clubs";
import { kartDrivers } from "@/lib/star/karting/drivers";
import type { BallonDorEntry } from "@/lib/star/ballonDor";
import type { StarPlayer } from "@/lib/star/types";

const q = new URLSearchParams(window.location.search);
const cam = q.get("cam")?.split(",").map(Number) ?? null;
let lastScene: any = null;
{
  Object.defineProperty(THREE.WebGLRenderer.prototype, "render", {
    configurable: true,
    set(real: any) {
      Object.defineProperty(this, "render", { configurable: true, writable: true, value: function (this: any, scene: any, camera: any) {
        const main = scene?.isScene && scene.children.length > 4 && camera?.isPerspectiveCamera;
        if (main && cam && cam.length === 6) { camera.position.set(cam[0], cam[1], cam[2]); camera.lookAt(cam[3], cam[4], cam[5]); camera.updateMatrixWorld(true); }
        let skinned = 0;
        if (main) scene.traverseVisible((o: any) => { if (o.isSkinnedMesh) skinned++; });
        real.call(this, scene, camera);
        if (main) { lastScene = scene; (window as any).__drawn = { calls: this.info.render.calls, triangles: this.info.render.triangles, skinnedMeshes: skinned }; }
      } });
    },
  });
}

/** Every texture the scene's materials hold (own slots and shader uniforms), counted once each. */
(window as any).__texMem = () => {
  if (!lastScene) return null;
  const seen = new Set<any>();
  let bytes = 0;
  const list: string[] = [];
  const add = (t: any) => {
    if (!t?.isTexture) return;
    const key = t.source ?? t;
    if (seen.has(key)) return;
    seen.add(key);
    const img = t.image ?? {};
    const w = img.width ?? t.source?.data?.width ?? 0, h = img.height ?? t.source?.data?.height ?? 0;
    if (!w || !h) return;
    const before = bytes;
    if (t.isCompressedTexture) bytes += w * h * 1 * 1.33;
    else {
      const bpp = t.type === THREE.FloatType ? 16 : t.type === THREE.HalfFloatType ? 8 : 4;
      bytes += w * h * bpp * (t.generateMipmaps && t.minFilter !== THREE.LinearFilter && t.minFilter !== THREE.NearestFilter ? 1.33 : 1);
    }
    list.push(`${t.name || (img.src ?? "").split("/").pop()?.slice(0, 24) || "?"}:${w}x${h}:${((bytes - before) / 1048576).toFixed(1)}`);
  };
  lastScene.traverse((o: any) => {
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of ms) {
      for (const k of Object.keys(m)) add(m[k]);
      if (m.uniforms) for (const u of Object.values(m.uniforms) as any[]) add(u?.value);
      const ud = m.userData?.shader?.uniforms ?? m.userData?.uniforms;
      if (ud) for (const u of Object.values(ud) as any[]) add(u?.value);
    }
  });
  add(lastScene.background); add(lastScene.environment);
  return { MB: +(bytes / 1048576).toFixed(1), textures: seen.size, ...(q.get("texlist") ? { list } : {}) };
};

const YOU = { skin: "#c68642", accessories: [], kit: { shirt: "#d62828", trim: "#ffffff" }, number: 9, hair: "#2b1b10", hairStyle: "short" as const };
const step = (seek: (t: number) => void) => { (window as any).__frameStep = { duration: 40, seek }; };
const NAMES = ["Marco Velasco", "Tomás Ferreira", "Jonas Albrecht", "Luca Moretti", "Kenji Arai", "Adrien Lacroix", "Rui Saldanha", "Emre Kaya", "Diego Ríos", "Sam Okafor"];

async function main() {
  const host = document.getElementById("host")!;
  const area = q.get("area"), t = Number(q.get("t") ?? 0);
  if (area === "farewell") {
    const { createGuardScene } = await import("@/lib/star/farewell3d");
    const h = await createGuardScene(host, { you: YOU as any, ours: { shirt: "#d62828", trim: "#ffffff" }, rivals: { shirt: "#111111", trim: "#d4a017" }, seed: 3 });
    h.debugSeek(t);
    step((s) => h.debugSeek(t || s));
  } else if (area === "ovation") {
    const { createOvationScene } = await import("@/lib/star/ovation3d");
    const p = (id: string, name: string, team: "ours" | "rivals") => ({ id, name, team });
    const plan = ovationPlan([p("a", "Jack", "ours"), p("b", "Leon", "ours")], [p("c", "Marco", "rivals"), p("d", "Theo", "rivals")], p("s", "Kai", "ours"));
    const h = await createOvationScene(host, { you: YOU as any, ours: { shirt: "#d62828", trim: "#ffffff" }, rivals: { shirt: "#111111", trim: "#d4a017" }, plan, seed: 5 });
    h.debugSeek(t);
    step((s) => h.debugSeek(t || s));
  } else if (area === "ballondor") {
    const { createNightScene } = await import("@/lib/star/ballonDor3d");
    const e = (rank: number, name: string, club: string, isPlayer = false): BallonDorEntry => ({ rank, isPlayer, name, club, goals: 30 - rank * 4, assists: 12, rating: 8.1, ratingIsReal: isPlayer, trophies: [], score: 100 - rank } as any);
    const plan = nightPlan([e(1, "Sam Carter", "Arsenal", true), e(2, NAMES[0], "Chelsea"), e(3, NAMES[1], "Everton")], 1, 7);
    let now = t;
    const h = await createNightScene(host, { plan, you: YOU as any, kits: { 1: { shirt: "#d62828", trim: "#ffffff" }, 2: { shirt: "#1f4fb4", trim: "#ffffff" }, 3: { shirt: "#123a8c", trim: "#ffffff" } }, seed: 7, clock: () => now });
    h.debugSeek(t);
    step((s) => { now = t || s; h.debugSeek(now); });
    (window as any).__plan = { reveal: plan.revealAt, end: plan.end };
  } else if (area === "awards") {
    const { createAwardsScene } = await import("@/lib/star/awardsNight3d");
    const base = previewCareer("legend", 1, { upTo: 6 });
    const real = computeSeasonAwardStats(base);
    const me = `${base.player.firstName} ${base.player.lastName}`;
    const you = (value: number): AwardWinner => ({ name: me, club: base.player.club, isYou: true, value });
    const them = (i: number, value: number): AwardWinner => ({ name: NAMES[i % NAMES.length], club: "Everton", isYou: false, value });
    const nominees: SeasonAwardStats["nominees"] = {
      goldenBoot: [you(27), them(0, 23), them(1, 19)], assistKing: [them(2, 15), you(12), them(3, 11)], goldenGlove: [them(4, 17), them(5, 15), them(6, 13)],
      youngPlayerOfSeason: [them(7, 88), you(85), them(8, 80)], playerOfSeason: [you(112), them(0, 104), them(9, 99)],
    };
    const stats: SeasonAwardStats = { ...real, goldenBoot: nominees.goldenBoot![0], assistKing: nominees.assistKing![0], goldenGlove: nominees.goldenGlove![0], youngPlayerOfSeason: nominees.youngPlayerOfSeason![0], playerOfSeason: nominees.playerOfSeason![0], nominees };
    const plan = awardsPlan(stats, 11);
    const kits: Record<string, { shirt: string; trim: string }> = {};
    for (const a of plan.awards) kits[a.winnerId] = a.winner.isYou ? YOU.kit : { shirt: "#1f4fb4", trim: "#ffffff" };
    let now = t;
    const h = await createAwardsScene(host, { plan, you: YOU as any, kits, seed: 11, clock: () => now });
    h.debugSeek(t);
    step((s) => { now = t || s; h.debugSeek(now); });
  } else if (area === "bench") {
    // the kit alone: rows of fans facing the camera, the nearest real, the rest cards (?near=0: cards only; ?atlas=1: the picture)
    const { buildCrowd } = await import("@/lib/star/crowd3d");
    const { TIER_PROFILES, quality3dTier } = await import("@/lib/star/three3d/quality");
    const tier = quality3dTier();
    const renderer = new THREE.WebGLRenderer({ antialias: TIER_PROFILES[tier].antialias });
    renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x1b2230);
    scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x2a2420, 1.2));
    const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-3, 6, 8); scene.add(key);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x3a4250 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
    const sit = q.get("sit") === "1";
    const spots: any[] = [];
    for (let r = 0; r < 8; r++) for (let c = -6; c <= 6; c++) spots.push({ x: c * 0.75 + (r % 2) * 0.3, y: r * 0.45, z: -r * 1.0, yaw: Number(q.get("yaw") ?? 0), pose: sit ? "sit" : "stand", group: c < 0 ? 1 : 0 });
    for (let r = 0; r < 8; r++) { const st = new THREE.Mesh(new THREE.BoxGeometry(12, r * 0.45 + 0.01, 1), new THREE.MeshStandardMaterial({ color: 0x4a5060 })); st.position.set(0, (r * 0.45) / 2, -r); scene.add(st); }
    const crowd = await buildCrowd(THREE, renderer, { seed: 3, tier, spots, groups: [{ shirt: "#d62828", trim: "#ffffff" }, { shirt: "#1f4fb4", trim: "#ffffff" }], dress: q.get("smart") ? "smart" : "fan", focus: [0, 1.6, 6], near: q.get("near") ? Number(q.get("near")) : undefined, side: q.get("full") === "1" ? "full" : (q.get("side") as any) ?? "front", chairs: sit ? { colour: "#5a1620", back: 0.5 } : null, mood: (q.get("mood") as any) ?? "clap" });
    scene.add(crowd.root);
    const cam = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.05, 200); cam.position.set(0, 2.4, 7); cam.lookAt(0, 1.6, -2);
    const bake = (crowd as any);
    if (q.get("atlas") === "1") {
      const tex = (scene.getObjectByName("CrowdCards") as any)?.material.uniforms.uMap.value;
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(8, 8 * tex.image.height / tex.image.width), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
      plane.position.set(0, 3, 2); scene.add(plane); cam.position.set(0, 3, 12); cam.lookAt(0, 3, 2);
    }
    void bake;
    let now = 0;
    const draw = (s: number) => { const dt = Math.max(0, s - now); now = s; crowd.update(dt || 1 / 30, s, cam); renderer.render(scene, cam); };
    draw(0.01);
    step((s) => draw(s));
  } else if (area === "karting") {
    const player = { firstName: "Sam", lastName: "Carter", age: 22, skinTone: "light", club: NATIONAL_LEAGUE_CLUBS[2], clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
    const c = makeInitialCareer(player, [...NATIONAL_LEAGUE_CLUBS], "national_league");
    const { startKartRace } = await import("@/lib/star/karting/scene3d");
    await startKartRace(host, { onHud: () => {}, onDone: () => {} }, { drivers: kartDrivers(c, c.squad[0]?.id), seed: 7, banner: "KART TRACK", bot: 0.6 });
    if (!(window as any).__frameStep) step(() => {});
  }
  (window as any).__lightReady = true;
}
main().catch((e) => { console.error("crowd light page failed", e); (window as any).__lightError = String(e?.message ?? e); });
