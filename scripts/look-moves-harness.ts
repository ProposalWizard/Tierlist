/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE LIGHT PAGE for scripts/look-moves.mjs: one 3D area alone (no Next.js), for the before/after stills of
 * an area moving onto the house look (docs/plans/LOOK_FOUNDATION.md, "Moving the areas").
 *   ?area=crossbar | farewell | ovation | gym | compound | drills (&drill=free-roam | two-touch | pace …)
 *         | shop | casino | office | signing (&shot=talk | reply | contract | sign)
 *   ?cam=x,y,z,tx,ty,tz   the camera is put there for every frame (a wide view of the same moment)
 *   ?t=<s>                the area's own moment (farewell, ovation: their debugSeek)
 *   window.__drawn        what the last frame of the real scene cost: draw calls and triangles
 */
import * as THREE from "three";
import { ovationPlan } from "@/lib/star/ovation";

const q = new URLSearchParams(window.location.search);
const cam = q.get("cam")?.split(",").map(Number) ?? null;
{
  // the cost of one frame, and the wide camera (three sets `render` on each renderer as it is made)
  Object.defineProperty(THREE.WebGLRenderer.prototype, "render", {
    configurable: true,
    set(real: any) {
      Object.defineProperty(this, "render", { configurable: true, writable: true, value: function (this: any, scene: any, camera: any) {
        const main = scene?.isScene && scene.children.length > 0 && camera?.isPerspectiveCamera;
        if (main && cam && cam.length === 6) { camera.position.set(cam[0], cam[1], cam[2]); camera.lookAt(cam[3], cam[4], cam[5]); camera.updateMatrixWorld(true); }
        real.call(this, scene, camera);
        if (main) (window as any).__drawn = { calls: this.info.render.calls, triangles: this.info.render.triangles };
      } });
    },
  });
}
const YOU = { skin: "#c68642", accessories: [], kit: { shirt: "#d62828", trim: "#ffffff" }, number: 9, hair: "#2b1b10", hairStyle: "short" as const };
const step = (seek: (t: number) => void) => { (window as any).__frameStep = { duration: 30, seek }; };

async function main() {
  const host = document.getElementById("host")!;
  const area = q.get("area"), t = Number(q.get("t") ?? 0);
  if (area === "crossbar") {
    const { createTrainingScene } = await import("@/lib/star/training3d/scene");
    const c = await createTrainingScene(host, {
      kit: { shirt: "#d62828", shorts: "#ffffff", socks: "#d62828", trim: "#ffffff" } as any,
      you: { skin: "#c68642", hair: "#2b1b10", hairStyle: "short" }, mate: { skin: "#8d5524", hair: "#1a1208", hairStyle: "buzz" },
    });
    c.setActive(true);
    step(() => {});
  } else if (area === "farewell") {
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
  } else if (area === "drills") {
    const { drillById } = await import("@/lib/star/play3d/drills");
    const { createPlay3DScene } = await import("@/lib/star/play3d/scene");
    const sk = { overall: 70, pace: 70, power: 70, technique: 70 };
    const mates = ["Jack", "Leon", "Kai", "Theo"].map((name, i) => ({ id: `m${i}`, name, skills: sk, position: ["CM", "LB", "RB", "ST"][i] }));
    const session = drillById(q.get("drill") ?? "free-roam")!.start!({ seed: 7, you: { id: "you", name: "Sam", skills: sk }, mates, squad: mates });
    const people: Record<string, any> = {};
    for (const p of session.world.players) people[p.id] = { skin: "#c68642", hair: "#2b1b10", hairStyle: p.keeper ? "buzz" : "short" };
    const c = await createPlay3DScene(host, session.world, { kit: { shirt: "#d62828", trim: "#ffffff" }, people }, { camera: session.camera, practice: session.frame });
    let at = 0;
    step((s) => { while (at < s) { c.step(1 / 30, false); at += 1 / 30; } c.step(0, true); });
  } else if (area === "gym" || area === "compound") {
    const { startWorld3d } = await import("@/lib/star/world3d/testScene");
    await startWorld3d(host, { onCard: () => {} }, { place: area, kit: { shirt: "#d62828", trim: "#ffffff" }, number: 9, mates: [{ id: "m1", name: "Jack", number: 4 }, { id: "m2", name: "Leon", number: 7 }, { id: "m3", name: "Kai", number: 11 }] });
  } else if (area === "shop") {
    const { startShop } = await import("@/lib/star/shop3d/scene");
    const { shopDisplays } = await import("@/lib/star/shop3d/catalogue");
    // ?sel=car,3 picks an item (the turntable swaps car); ?place=x,z,yaw stands him; ?card=1 frames the picked item
    const c = await startShop(host, { onNear() {}, onFps() {} } as any, { shirt: "#d62828", trim: "#ffffff" }, shopDisplays({}, { h: true }), {
      fixedStep: 1 / 30, number: 9, player: { look: "new", skin: "#c68642", hair: "#2b1b10", hairStyle: "short" },
    });
    const sel = q.get("sel")?.split(","), pl = q.get("place")?.split(",").map(Number);
    if (sel) c.select(sel[0] as any, Number(sel[1] ?? 0));
    if (pl) c.place(pl[0], pl[1], pl[2]);
    if (q.get("card") === "1") c.setCardOpen(true);
    (window as any).__shop = c;
    step(() => {});
  } else if (area === "casino") {
    const { startCasino } = await import("@/lib/star/casino3d/scene");
    (window as any).__casino = await startCasino(host, { onNear() {}, onFps() {}, onArrive() {} } as any, {
      fixedStep: 1 / 30, kit: { shirt: "#d62828", trim: "#ffffff" }, number: 9, player: { look: "new", skin: "#c68642", hair: "#2b1b10", hairStyle: "short" } as any,
    } as any);
    const pl = q.get("place")?.split(",").map(Number);
    if (pl) (window as any).__casino.place(pl[0], pl[1], pl[2]);
    step(() => {});
  } else if (area === "office" || area === "signing") {
    const { createSigningScene } = await import("@/lib/star/signing3dScene");
    const shot = (q.get("shot") ?? (area === "office" ? "talk" : "contract")) as any;
    const h = await createSigningScene(host, {
      stage: area,
      you: { skin: "#c68642", face: null, accessories: [], kit: { shirt: "#d62828", trim: "#ffffff" }, number: 9, hair: "#2b1b10", hairStyle: "short" } as any,
      manager: { skin: "#d9a982", hairColour: "#2a2a2a", grey: 0.3, beard: false, bald: false, buzz: false },
      contract: { club: "Arsenal", playerName: "Sam Player", managerName: "A Manager", rows: [["Wage", "£12k a week"], ["Length", "2 seasons"]], shirt: "#d62828", trim: "#ffffff" },
      signaturePath: "M10 40 C 40 10, 60 50, 90 20",
    });
    h.debugSeek(shot, t || 1);
    step(() => h.debugSeek(shot, t || 1));
  }
  (window as any).__lightReady = true;
}
main().catch((e) => { console.error("light page failed", e); (window as any).__lightError = String(e?.message ?? e); });
