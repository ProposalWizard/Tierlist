/**
 * No bone may run away under what the match lays over a clip (lib/star/style3d/boneLean.ts). A crouching defender's head once
 * swelled until it filled the screen. Every clip a man can be in while you aim, running and held still, on every head, ten
 * seconds of leaning and looking: no bone's turn or size may be further off after ten seconds than after the first.
 * In the real match, every kind of chance and every man: scripts/star-sandbox/aimHold.mjs.
 */
import { readFileSync } from "node:fs";
import { TOON_PLAYER_HEADS } from "../../lib/star/style3d/toon/bodies";
import { createLean } from "../../lib/star/style3d/boneLean";
import { body, THREE } from "./runBody";
let bad = 0;
const ok = (c: boolean, m: string) => { console.log(`${c ? "✓" : "✗"} ${m}`); if (!c) bad++; };
const CLIPS = ["idle", "walk", "jog", "run", "sprint", "ready_shuffle", "side_step_l", "side_step_r", "shuffle_l", "shuffle_r", "shot_r", "kick_r", "kick_l"];
for (const head of TOON_PLAYER_HEADS) {
  const B = await body(head as string), L = createLean(THREE as never), p = B.p;
  let worst = { by: 0, most: 0, size: 1, at: "" }, n = 0;
  for (const c of CLIPS) for (const held of [false, true]) {
    if (!p.actions[c]) continue;
    n++; B.pose(c, 0.2, false);
    const a = p.actions[c]; a.timeScale = held ? 0 : 1; a.setLoop(THREE.LoopRepeat, Infinity);
    // the truth: the clip's own turn, read off the clip itself (a lean put on twice shows here, whatever the code believes)
    const own = ["Hips", "Spine02", "Spine", "neck", "Head"].map((b) => [p.bones[b], a.getClip().tracks.find((t) => t.name === `${b}.quaternion`) as unknown as { createInterpolant(): THREE.Interpolant } | undefined] as const).filter((x) => x[1]).map(([b, t]) => [b, t!.createInterpolant()] as const), cq = new THREE.Quaternion();
    let first = 0;
    for (let i = 1; i <= 600; i++) {
      L.putBack(p); p.mixer.update(1 / 60);
      const s = Math.sin(i / 40) * 0.5 + 0.5;
      L.lean(p, "Hips", [1, 0, 0], 6 * s); L.lean(p, "Spine02", [1, 0, 0], 8); L.lean(p, "Spine", [0, 1, 0], 9); L.lean(p, "neck", [0, 1, 0], 15); L.lean(p, "Head", [0, 1, 0], 19);
      const q = { size: L.laid(p).size, turn: Math.max(...own.map(([b, t]) => (cq.fromArray(t.evaluate(a.time) as unknown as number[]).normalize().angleTo(b.quaternion) * 180) / Math.PI)) }; if (i <= 60) first = Math.max(first, q.turn); else if (q.turn - first > worst.by) worst = { ...worst, by: q.turn - first, at: `${c}${held ? " held" : ""}` };
      worst.size = Math.max(worst.size, q.size); worst.most = Math.max(worst.most, q.turn);
    }
    L.putBack(p);
  }
  ok(n >= 16 && worst.by < 0.5 && worst.most < 60 && worst.size < 1.01, `${head}: ${n} clips, ten seconds each: a turn grows by ${worst.by.toFixed(2)}° at most${worst.at ? ` (${worst.at})` : ""}, a bone is off its size by ${((worst.size - 1) * 100).toFixed(2)}%`);
}
const src = readFileSync("lib/star/style3d/engineView.ts", "utf8");
ok((src.match(/if \(dt > 0\) leans\.putBack\(b\.p\);/g) ?? []).length === 2 && !/turnBoneInBody\(THREE, b\.p/.test(src) && !/quaternion\.premultiply/.test(src), "in the match every man and the keeper is put back first, and nobody's bones are turned any other way");
if (bad) { console.error(`${bad} failed`); process.exit(1); }
