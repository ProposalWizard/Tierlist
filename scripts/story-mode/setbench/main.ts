/** THE LIGHT VIEWER's page: one 3D place, a few people on its marks, fixed cameras. No Next, no game. shoot.mjs drives it. */
import { createDirector } from "@/lib/star/cutscene/director";
import { LOCATIONS } from "@/lib/star/cutscene/presets/locations";
import type { CutsceneScript, Track } from "@/lib/star/cutscene/types";

interface Shot { pos: [number, number, number]; look: [number, number, number]; lens: number }
interface Order { set: string; mood?: string; options?: Record<string, string | number | boolean>; cast: { id: string; mark?: string | [number, number, number]; role?: string }[]; shots: Shot[]; tier: "low" | "medium" | "high"; light?: "soft" | "hard" }

/** A mark this place does not have: its own "you" mark, else its first ones, so one command can visit many places. */
const spot = (marks: Record<string, unknown>, want: string | [number, number, number] | undefined, i: number) => {
  if (Array.isArray(want) || (want && marks[want])) return want;
  const all = Object.keys(marks);
  return all.find((k) => k.endsWith(".you") && !k.includes("pos") && !k.includes("table") && !k.includes("mic")) ?? all[i] ?? all[0];
};

(window as any).__bench = {
  marks: (id: string) => LOCATIONS[id as keyof typeof LOCATIONS]?.marks ?? null,
  async open(o: Order) {
    const L = LOCATIONS[o.set as keyof typeof LOCATIONS];
    if (!L) throw new Error(`no place called ${o.set}: ${Object.keys(LOCATIONS).join(", ")}`);
    const shots: Shot[] = o.shots.length ? o.shots : [{ pos: L.establish.pos, look: L.establish.look, lens: L.establish.lens }];
    const tracks: Track[] = shots.map((s, i) => ({ type: "camera", at: i * 2, dur: 2, shot: { preset: "wide", subject: { point: s.look }, fixed: { pos: s.pos, look: s.look, lens: s.lens } } }) as Track);
    const script: CutsceneScript = {
      id: `bench-${o.set}`, title: o.set, duration: shots.length * 2 + 0.1,
      set: { location: o.set as CutsceneScript["set"]["location"], mood: (o.mood ?? L.mood) as CutsceneScript["set"]["mood"], options: o.options },
      cast: o.cast.map((c, i) => ({ id: c.id, role: (c.role ?? (c.id === "you" ? "you" : "teammate")) as never, mark: spot(L.marks, c.mark, i) })), tracks, seed: 3,
    };
    const t0 = performance.now();
    (window as any).__d?.dispose();
    const d = await createDirector(document.getElementById("stage")!, script, { camera: "old", light: o.light ?? "soft", tier: o.tier });
    (window as any).__d = d;
    return { ms: Math.round(performance.now() - t0), shots: shots.length };
  },
  draw(i: number, extra = 0) { (window as any).__d.frameSeek(i * 2 + 1 + extra); },
};
(window as any).__benchReady = true;
