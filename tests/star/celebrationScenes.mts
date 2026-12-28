/**
 * GOAL CELEBRATIONS IN 3D (docs/celebrations/PLAN.md): what must hold for every one of them, in every ground.
 * The moves themselves are judged by eye and measured by tools/celebrations3d/clash.py and the self-overlap check
 * (tests/star/bodyOverlap.mts); this keeps the scene round them honest:
 *   - the script is sound, short, and has a picture for every moment;
 *   - every man has his clip in the file, every sound has its file;
 *   - nobody runs through a board or a rail, jumps from place to place, or stands inside another man.
 */
import fs from "node:fs";
import { CELEBRATIONS, celebrationScene } from "../../lib/star/cutscene/celebrations";
import { compileScript, lintScript, rootAt } from "../../lib/star/cutscene/timeline";
import { cutsceneSoundFor } from "../../lib/star/cutscene/sounds";
import { SFX_NAMES } from "../../lib/star/sfxCatalog";
import type { CameraTrack } from "../../lib/star/cutscene/types";

let failed = 0;
const ok = (good: boolean, what: string) => { if (!good) failed++; console.log(`  ${good ? "✓" : "FAIL"} ${what}`); };
/** The nearest hard line, 30 cm in: the rail of a small ground (cornerSet.ts), 2.6 m outside both lines. */
const RAIL = 2.6 - 0.3;

for (const { id, title } of CELEBRATIONS) {
  console.log(title);
  const s = celebrationScene(id, { capacity: 4000 }), c = compileScript(s), D = s.duration!;
  const bad = lintScript(s);
  ok(!bad.length, `the script is sound${bad.length ? `: ${bad.join("; ")}` : ""}`);
  ok(D >= 4 && D <= 6.5, `${D} s long (4 to 6.5: the match waits for nobody)`);

  const shots = s.tracks.filter((t): t is CameraTrack => t.type === "camera").sort((a, b) => a.at - b.at);
  let to = 0; for (const t of shots) if (t.at <= to + 1e-6) to = Math.max(to, t.at + (t.dur ?? 0));
  ok(to >= D - 1e-6, `a picture from the first second to the last (${shots.length} shot${shots.length > 1 ? "s" : ""})`);

  const glb = fs.readFileSync(`public/star/anims3d/${s.clipFiles![0]}.glb`);
  const names = (JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()) as { animations: { name: string }[] }).animations.map((a) => a.name);
  ok(s.cast.every((m) => names.includes(`${id}:${m.id}`)), `a performance in the file for each of the ${s.cast.length} men`);

  const cues = Array.from(new Set(s.tracks.flatMap((t) => (t.type === "sound" ? [t.cue] : []))));
  const files = cues.map((q) => [q, cutsceneSoundFor(q)] as const);
  ok(files.every(([, f]) => !!f && (SFX_NAMES as readonly string[]).includes(f) && fs.existsSync(`public/sfx/${f}.mp3`)), `every sound has its file (${cues.join(", ")})`);

  // where everyone stands, 30 times a second, from the moment he is in the scene
  const starts = Object.fromEntries(s.tracks.flatMap((t) => (t.type === "travel" ? [[t.actor, t.at]] : []))) as Record<string, number>;
  let out = 0, fast = 0, near = 9;
  for (let t = 0; t <= D; t += 1 / 30) {
    const men = s.cast.filter((m) => t >= starts[m.id]).map((m) => ({ id: m.id, p: rootAt(c, m.id, t).pos, q: rootAt(c, m.id, Math.max(starts[m.id], t - 1 / 30)).pos }));
    for (const m of men) { out = Math.max(out, m.p[0] - RAIL, -RAIL - m.p[2]); fast = Math.max(fast, Math.hypot(m.p[0] - m.q[0], m.p[2] - m.q[2]) * 30); }
    for (let i = 0; i < men.length; i++) for (let j = i + 1; j < men.length; j++) near = Math.min(near, Math.hypot(men[i].p[0] - men[j].p[0], men[i].p[2] - men[j].p[2]));
  }
  ok(out <= 0, `nobody comes within 30 cm of a small ground's rail${out > 0 ? ` (${(out * 100).toFixed(0)} cm over)` : ""}`);
  ok(fast < 9.5, `nobody moves faster than a man can (${fast.toFixed(1)} m/s at most)`);
  ok(near > 0.3, `no two men stand in one place (${(near * 100).toFixed(0)} cm between hips at the closest)`);
}
console.log(failed ? `\n${failed} FAILED` : "\ncelebrationScenes: all passed");
process.exit(failed ? 1 : 0);
