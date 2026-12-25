/**
 * THE ALBUM's page (album.mjs drives it): like the light viewer (main.ts), for pictures that need more than people
 * standing on marks: the story's people by name, sitting, holding things, props on a table, a face lit as the game
 * lights it in a close shot, and what a place costs to draw.
 */
import { createDirector } from "@/lib/star/cutscene/director";
import { LOCATIONS } from "@/lib/star/cutscene/presets/locations";
import type { CutsceneScript, PropSpec, Track } from "@/lib/star/cutscene/types";
import { STORY_PROPS, closeShot, holdTracks, spanOf, storyProp, type HoldHow } from "@/lib/star/cutscene/storyProps";
import { castMember, CAST_IDS } from "@/lib/star/storyMode/cast";
import { storyLook } from "./people";

type P3 = [number, number, number];
interface Shot { pos: P3; look: P3; lens: number; /** whose face it is about: the game lights that face in a close or a medium shot */ face?: string; preset?: string }
interface Held { actor: string; prop: string; how?: HoldHow; hand?: "L" | "R"; seated?: boolean }
interface Order {
  /** the story's scene, chapter and place: what everybody wears in it (lib/star/storyMode/cast.ts) */ scene?: [string, number, string];
  set: string; mood?: string; options?: Record<string, string | number | boolean>;
  cast: { /** instead of what he wears in that scene (cast.ts Wear) */ wear?: Record<string, unknown>; id: string; mark?: string | P3; role?: string; /** a story person's look, by name (people.ts) */ as?: string; outfit?: string; /** anything else of his look (a kit, a number) */ look?: Record<string, unknown>; pose?: string; clip?: string; /** his face ("sad", how much) and who or what he looks at */ feel?: [string, number?]; eyes?: string | P3; face?: number | string; at?: number }[];
  shots: (Shot | { close: string; at?: P3; yaw?: number; where?: string; tight?: number; prop?: string })[];
  tier: "low" | "medium" | "high"; light?: "soft" | "hard";
  props?: PropSpec[]; holds?: Held[]; tracks?: Track[];
  /** props by the script's words ("phone", where "video") */ words?: { id: string; word: string; where?: string; label?: string; at?: P3 | string; yaw?: number }[];
  /** a wooden board to lay things on: [x, y, z, width, depth] */ board?: [number, number, number, number, number];
}

/** A mark this place does not have: its own "you" mark, else its first ones, so one command can visit many places. */
const spot = (marks: Record<string, unknown>, want: string | [number, number, number] | undefined, i: number) => {
  if (Array.isArray(want) || (want && marks[want])) return want;
  const all = Object.keys(marks);
  return all.find((k) => k.endsWith(".you") && !k.includes("pos") && !k.includes("table") && !k.includes("mic")) ?? all[i] ?? all[0];
};

/** Draws and triangles of everything under a group (what a phone pays for it, before outlines and shadows). */
function count(root: any) {
  let draws = 0, tris = 0, big: [string, number][] = [];
  root.traverseVisible((o: any) => {
    if (!o.isMesh && !o.isLine && !o.isPoints) return;
    const g = o.geometry, n = (g?.index ? g.index.count : g?.attributes?.position?.count ?? 0) / 3, k = o.isInstancedMesh ? o.count : 1;
    draws++; tris += Math.round(o.isMesh ? n * k : 0); big.push([o.name || o.parent?.name || o.type, Math.round(n * k)]);
  });
  big = big.sort((a, b) => b[1] - a[1]).slice(0, 6);
  return { draws, tris, big };
}
const group = (name: string) => { const c = (window as any).__cutsceneDebug; let top = c?.camera?.parent ?? null, hit: any = null; const any0 = c?.props?.values?.().next?.()?.value?.group ?? c?.cast?.values?.().next?.()?.value?.actor?.root; top = any0; while (top?.parent) top = top.parent; top?.traverse((o: any) => { if (!hit && o.name === name) hit = o; }); return { top, hit }; };

(window as any).__bench = {
  marks: (id: string) => LOCATIONS[id as keyof typeof LOCATIONS]?.marks ?? null,
  async open(o: Order) {
    const L = LOCATIONS[o.set as keyof typeof LOCATIONS];
    if (!L) throw new Error(`no place called ${o.set}: ${Object.keys(LOCATIONS).join(", ")}`);
    const aspect = innerWidth / innerHeight;
    o.props = [...(o.props ?? []), ...(o.words ?? []).map((w) => storyProp(w.word, w) ?? { id: w.id, kind: "boot-bag" as const, state: w.where })];
    const propAt = (id?: string) => o.props?.find((p) => p.id === id);
    const shots: Shot[] = o.shots.length ? o.shots.map((s) => {
      if (!("close" in s)) return s;
      const p = propAt(s.prop), at = s.at ?? (Array.isArray(p?.at) ? (p!.at as P3) : [0, 0, 0]);
      return closeShot(s.close, at, s.yaw ?? p?.yaw ?? 0, { where: s.where, aspect, tight: s.tight });
    }) : [{ pos: L.establish.pos, look: L.establish.look, lens: L.establish.lens }];
    const end = shots.length * 2 + 0.1;
    const tracks: Track[] = shots.map((s, i) => ({ type: "camera", at: i * 2, dur: 2, cut: "cut", shot: { preset: s.face ? s.preset ?? "medium" : "wide", subject: s.face ? { actor: s.face } : { point: s.look }, fixed: { pos: s.pos, look: s.look, lens: s.lens } } }) as Track);
    for (const c of o.cast) {
      if (c.pose) tracks.push({ type: "pose", actor: c.id, at: 0, dur: end, pose: c.pose, blendIn: 0.01, blendOut: 0.01 } as unknown as Track);
      if (c.feel) tracks.push({ type: "face", actor: c.id, at: 0, dur: end, expression: c.feel[0], amount: c.feel[1] ?? 0.8 } as unknown as Track);
      if (c.eyes) tracks.push({ type: "look", actor: c.id, at: 0, dur: end, target: typeof c.eyes === "string" ? { actor: c.eyes, part: "head" } : { point: c.eyes }, amount: 0.8 } as unknown as Track);
      if (c.clip) tracks.push({ type: "clip", actor: c.id, at: 0, dur: end, clip: c.clip, loop: true, blendIn: 0.01 } as unknown as Track);
    }
    for (const h of o.holds ?? []) {
      const w = (o.words ?? []).find((x) => x.id === h.prop), thing = w ? STORY_PROPS[w.where ? `${w.word}@${w.where}` : w.word] ?? STORY_PROPS[w.word] : undefined;
      tracks.push(...holdTracks(h.actor, h.prop, h.how ?? thing?.hold ?? "read", 0, end, { hand: h.hand, seated: h.seated, blend: 0.05, span: thing && spanOf(thing) }));
    }
    tracks.push(...(o.tracks ?? []));
    const script: CutsceneScript = {
      id: `bench-${o.set}`, title: o.set, duration: end,
      set: { location: o.set as CutsceneScript["set"]["location"], mood: (o.mood ?? L.mood) as CutsceneScript["set"]["mood"], options: o.options },
      cast: o.cast.map((c, i) => (c.as && CAST_IDS.includes(c.as)
        ? { ...castMember(c.as, { id: o.scene?.[0] ?? "", chapter: o.scene?.[1] ?? 1, place: o.scene?.[2] ?? o.set }, c.wear as never), id: c.id, mark: spot(L.marks, c.mark, i), ...(c.face !== undefined ? { face: c.face } : {}) }
        : c.as ? { id: c.id, role: "you" as never, look: { ...storyLook(c.as, c.outfit, c.look?.kit as { shirt: string; trim: string } | undefined), ...(c.look ?? {}) }, mark: spot(L.marks, c.mark, i), ...(c.face !== undefined ? { face: c.face } : {}) }
        : { id: c.id, role: (c.role ?? (c.id === "you" ? "you" : "teammate")) as never, mark: spot(L.marks, c.mark, i), ...(c.face !== undefined ? { face: c.face } : {}) })),
      props: o.props, tracks, seed: 3,
    };
    const t0 = performance.now();
    (window as any).__d?.dispose();
    const d = await createDirector(document.getElementById("stage")!, script, { camera: "old", light: o.light ?? "soft", tier: o.tier });
    (window as any).__d = d;
    if (o.board) {
      const [x, y, z, w, dd] = o.board, { top } = group(""), T = (window as any).__cutsceneDebug.T;
      let like: any = null; top?.traverse((m: any) => { if (!like && m.material?.isMeshToonMaterial) like = m.material; });
      const c = document.createElement("canvas"); c.width = 512; c.height = 512; const g = c.getContext("2d")!; g.fillStyle = "#8d6440"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(${i % 2 ? "40,22,10" : "190,140,95"},${0.05 + (i % 5) * 0.012})`; g.fillRect(0, (i * 37) % 512, 512, 1 + (i % 3)); }
      const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(w / 1.2, dd / 1.2);
      const m = like.clone(); m.map = tx; m.color.set("#ffffff"); m.vertexColors = false; m.side = 0; m.transparent = false; m.alphaTest = 0;
      const me = new T.Mesh(new T.BoxGeometry(w, 0.04, dd), m); me.position.set(x, y - 0.02, z); me.receiveShadow = true; top.add(me);
    }
    return { ms: Math.round(performance.now() - t0), shots: shots.length };
  },
  draw(i: number, extra = 0) { (window as any).__d.frameSeek(i * 2 + 1 + extra); },
  /** What the place costs, and every prop. */
  counts(set: string) {
    const s = group(`set:${set}`).hit, props: Record<string, { draws: number; tris: number }> = {};
    for (const [id, p] of (window as any).__cutsceneDebug.props) { const c = count(p.group); props[id] = { draws: c.draws, tris: c.tris }; }
    return { set: s ? count(s) : null, props };
  },
  prop: storyProp,
};
(window as any).__benchReady = true;
