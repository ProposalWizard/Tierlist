/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE LIGHT PAGE for scripts/scenery-shots.mjs: scripts/material-shots-harness.ts (one 3D area alone, no
 * Next.js) plus three things the scenery stills need:
 *   ?cam=x,y,z,tx,ty,tz   the camera is put there for every frame (a wide view of the same moment)
 *   ?sky=<lighting>       no area: a lawn, the house sky for that lighting, the far backdrop, a few trees
 *   window.__drawn        what the last frame of the real scene cost: draw calls and triangles
 */
import * as THREE from "three";
import { makeInitialCareer } from "@/lib/star/careerFlow";
import { NATIONAL_LEAGUE_CLUBS } from "@/lib/star/clubs";
import { LIFESTYLE_ALL_LEVELS } from "@/lib/star/shopData";
import { freshItem } from "@/lib/star/fame";
import { kartDrivers } from "@/lib/star/karting/drivers";
import { placeOptions } from "@/lib/star/world3d/storyPlaces/cast";
import type { CareerState, StarPlayer } from "@/lib/star/types";

function sampleCareer(): CareerState {
  const player = { firstName: "Sam", lastName: "Carter", age: 22, skinTone: "light", club: NATIONAL_LEAGUE_CLUBS[2], clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
  const c = makeInitialCareer(player, [...NATIONAL_LEAGUE_CLUBS], "national_league");
  const squad = c.squad.map((p, i) => ({ ...p, age: p.age ?? [17, 29, 24, 31, 21, 26, 18, 33, 23, 27, 20, 25, 19, 30, 22, 28, 32, 24, 26, 21][i % 20], overall: p.overall ?? 58 + ((i * 7) % 20) }));
  const car = LIFESTYLE_ALL_LEVELS.find((i) => i.category === "vehicle" && (i.level ?? 1) === 3) ?? LIFESTYLE_ALL_LEVELS.find((i) => i.category === "vehicle");
  return { ...c, squad, season: 3, week: 12, fame: 42, energy: 62, weekActions: 3, clubAppearances: 48, money: c.contract.wage * 40, relationships: { ...c.relationships, boss: 58, team: 61, fans: 55 }, ownedItems: car ? [freshItem(car)] : [], horse: null };
}

const q = new URLSearchParams(window.location.search);
const cam = q.get("cam")?.split(",").map(Number) ?? null;
{
  // the cost of one frame of the real scene (its shadow pass included), and the wide camera
  // (three sets `render` on each renderer as it is made, so the wrap is put on at that moment)
  Object.defineProperty(THREE.WebGLRenderer.prototype, "render", {
    configurable: true,
    set(real: any) {
      Object.defineProperty(this, "render", { configurable: true, writable: true, value: function (this: any, scene: any, camera: any) {
        const main = scene?.isScene && scene.children.length > 4 && camera?.isPerspectiveCamera;
        if (main && cam && cam.length === 6) { camera.position.set(cam[0], cam[1], cam[2]); camera.lookAt(cam[3], cam[4], cam[5]); camera.updateMatrixWorld(true); }
        real.call(this, scene, camera);
        if (main) (window as any).__drawn = { calls: this.info.render.calls, triangles: this.info.render.triangles };
      } });
    },
  });
}

async function main() {
  const host = document.getElementById("host")!;
  const career = sampleCareer();
  const kart = q.get("kart"), place = q.get("place"), sky = q.get("sky");
  if (sky) {
    const { startSkyBench } = await import("./scenery-sky-bench");
    await startSkyBench(host, sky as any);
  } else if (kart) {
    const { startKartRace } = await import("@/lib/star/karting/scene3d");
    const b = q.get("bot");
    await startKartRace(host, { onHud: () => {}, onDone: () => {} }, { drivers: kartDrivers(career, career.squad[0]?.id), seed: 7, banner: "KART TRACK", bot: b === null ? null : Number(b) });
  } else if (place) {
    const { startStoryPlace } = await import("@/lib/star/world3d/storyPlaces/scene");
    const opts = placeOptions(career, place as any, { time: (q.get("time") as any) || undefined, atSpot: q.get("spot") === "1" });
    const c = await startStoryPlace(host, { onCard: () => {} }, { ...opts, moment: null });
    (window as any).__storyPlace = c;
  }
  (window as any).__lightReady = true;
}
main().catch((e) => { console.error("light page failed", e); (window as any).__lightError = String(e?.message ?? e); });
