/** THE LIGHT VIEWER's page: one 3D place, a few people on its marks, fixed cameras. No Next, no game. shoot.mjs drives it. */
import { createDirector } from "@/lib/star/cutscene/director";
import { LOCATIONS } from "@/lib/star/cutscene/presets/locations";
import type { CutsceneScript, Track } from "@/lib/star/cutscene/types";
import { outsideControls } from "@/lib/star/cutscene/storySetsOut";
import { STORY_OUT_SHOTS } from "@/lib/star/cutscene/presets/storyLocationsOut";

interface Shot { pos: [number, number, number]; look: [number, number, number]; lens: number }
interface Order { set: string; mood?: string; options?: Record<string, string | number | boolean>; cast: { id: string; mark?: string | [number, number, number]; role?: string; wear?: string; pose?: string }[]; shots: Shot[]; tier: "low" | "medium" | "high"; light?: "soft" | "hard" }

/** What somebody wears in a picture: "you@path*feathers" (shoot.mjs --cast). */
const WARDROBE: Record<string, object> = {
  feathers: { outfit: "kit", kit: { shirt: "#3b4768", trim: "#d9d6cc" }, number: 9 }, city: { outfit: "kit", kit: { shirt: "#e8a21c", trim: "#17181b" }, number: 39 },
  lion: { outfit: "kit", kit: { shirt: "#7c2531", trim: "#e8e6de" }, number: 4 }, casual: { outfit: "casual" }, suit: { outfit: "suit" }, tracksuit: { outfit: "tracksuit", kit: { shirt: "#3b4768", trim: "#d9d6cc" } },
};
/** A mark this place does not have: its own "you" mark, else its first ones, so one command can visit many places. */
const spot = (marks: Record<string, unknown>, want: string | [number, number, number] | undefined, i: number) => {
  if (Array.isArray(want) || (want && marks[want])) return want;
  const all = Object.keys(marks);
  return all.find((k) => k.endsWith(".you") && !k.includes("pos") && !k.includes("table") && !k.includes("mic")) ?? all[i] ?? all[0];
};

(window as any).__bench = {
  marks: (id: string) => LOCATIONS[id as keyof typeof LOCATIONS]?.marks ?? null,
  /** A place's extra shots by name ("wide" = its own wide shot). */
  shots: (id: string, names: string[]) => names.map((n) => (n === "wide" ? LOCATIONS[id as keyof typeof LOCATIONS]?.establish : STORY_OUT_SHOTS[id]?.[n])).filter(Boolean),
  async open(o: Order) {
    const L = LOCATIONS[o.set as keyof typeof LOCATIONS];
    if (!L) throw new Error(`no place called ${o.set}: ${Object.keys(LOCATIONS).join(", ")}`);
    const shots: Shot[] = o.shots.length ? o.shots : [{ pos: L.establish.pos, look: L.establish.look, lens: L.establish.lens }];
    const tracks: Track[] = shots.map((s, i) => ({ type: "camera", at: i * 2, dur: 2, shot: { preset: "wide", subject: { point: s.look }, fixed: { pos: s.pos, look: s.look, lens: s.lens } } }) as Track);
    // "+sit": sat on his mark all through
    for (const c of o.cast) if (c.pose) tracks.push({ type: "clip", actor: c.id, at: 0, dur: shots.length * 2 + 0.1, clip: c.pose, loop: true, blendIn: 0.01 } as unknown as Track);
    const script: CutsceneScript = {
      id: `bench-${o.set}`, title: o.set, duration: shots.length * 2 + 0.1,
      set: { location: o.set as CutsceneScript["set"]["location"], mood: (o.mood ?? L.mood) as CutsceneScript["set"]["mood"], options: o.options },
      cast: o.cast.map((c, i) => c.wear === "story" && (window as any).__benchPeople ? { ...(window as any).__benchPeople(c.id, o.set), mark: spot(L.marks, c.mark, i) } : ({ id: c.id, role: (c.role ?? (c.id === "you" ? "you" : "teammate")) as never, mark: spot(L.marks, c.mark, i), ...(c.wear ? { look: WARDROBE[c.wear] } : {}) })), tracks, seed: 3,
    };
    const t0 = performance.now();
    (window as any).__d?.dispose();
    const d = await createDirector(document.getElementById("stage")!, script, { camera: "old", light: o.light ?? "soft", tier: o.tier });
    (window as any).__d = d;
    return { ms: Math.round(performance.now() - t0), shots: shots.length };
  },
  draw(i: number, extra = 0) { (window as any).__d.frameSeek(i * 2 + 1 + extra); },
  /** What the place costs in camera i with nobody in it: draws and triangles for one picture, its shadows apart. */
  count(i: number) {
    const b = (window as any).__cutsceneDebug, hid: any[] = [];
    let scene: any = (Array.from(b?.cast?.values?.() ?? []) as any[])[0]?.actor?.root; while (scene?.parent) scene = scene.parent;
    if (!b?.renderer || !scene) return null; // (needs somebody in the cast: he leads to the scene, and is hidden for the count)
    for (const c of Array.from(b.cast?.values?.() ?? []) as any[]) { const r = c.actor?.root; if (r?.visible) { r.visible = false; hid.push(r); } }
    const R = b.renderer, auto = R.info.autoReset, sm = R.shadowMap.enabled; R.info.autoReset = false;
    const one = (sh: boolean) => { R.shadowMap.enabled = sh; R.shadowMap.needsUpdate = sh; const T0 = R.getRenderTarget(); R.setRenderTarget(null); R.info.reset(); R.render(scene, b.camera); R.setRenderTarget(T0); return { draws: R.info.render.calls, triangles: R.info.render.triangles }; };
    this.draw(i); const plain = one(false), all = sm ? one(true) : plain;
    R.info.autoReset = auto; R.shadowMap.enabled = sm; for (const r of hid) r.visible = true;
    // what is big in it, and the ground's mirror (its own small picture, everybody in it)
    const big: [string, number][] = []; let mirror: any = null;
    scene.traverseVisible((x: any) => { if (x.userData.groundMirror) mirror = { ...x.userData.groundMirror.cost }; if (!x.isMesh) return; const g = x.geometry, k = x.isInstancedMesh ? x.count : g.isInstancedBufferGeometry ? g.instanceCount : 1, n = Math.round(((g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3) * k); if (n) big.push([x.name || x.parent?.name || x.type, n]); });
    return { big: big.sort((a, b) => b[1] - a[1]).slice(0, 14), mirror, draws: plain.draws, triangles: plain.triangles, shadowDraws: all.draws - plain.draws, shadowTriangles: all.triangles - plain.triangles, geometries: R.info.memory.geometries, textures: R.info.memory.textures };
  },
  /** Work one of the outside places' switches ("light=0"), or make something happen ("!rattle"). */
  work(what: string) { const c = outsideControls(); if (!c) return; if (what.startsWith("!")) { const [n, o] = what.slice(1).split("~"); c.call(n, o ? JSON.parse(o) : undefined); } else { const [k, v] = what.split("="); c.set(k, Number(v)); } },
};
(window as any).__benchReady = true;
