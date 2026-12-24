/**
 * The story cut scenes (job I, 28 Nov 2026): every scene in the library (storySceneIds.ts) is a clean
 * script on the one system, the camera always on something, the same scene for the same context,
 * nobody inside the set's solids or inside another man (RUL-3D-005), and the hand-over from a live talk
 * starts on the talk's exact frame (same people where they stood, the same shot, no fade from black).
 *
 *   npx tsx tests/star/storyScenes.mts
 */
import { STORY_SCENES_INFO } from "../../lib/star/cutscene/storySceneIds";
import { storyScene } from "../../lib/star/cutscene/storyScenes";
import { compileScript, lintScript, rootAt, cameraAt, overlayAt } from "../../lib/star/cutscene/timeline";
import { LOCATIONS } from "../../lib/star/cutscene/presets/locations";
import { talkFrame, withHandover, HANDOVER_LEAD } from "../../lib/star/cutscene/handover";
import { standInTalk, DEMO_AT, HANDOVER_DEMOS } from "../../lib/star/cutscene/handoverDemo";

const problems: string[] = [];
const check = (ok: boolean, msg: string) => { if (!ok) problems.push(msg); };

for (const info of STORY_SCENES_INFO) {
  const s = storyScene(info.id, { lines: [{ who: "Den", text: "You coming in early?" }, { who: "You", text: "Half seven." }], otherRole: "mentor" });
  const lint = lintScript(s);
  check(lint.length === 0, `${info.id}: script is clean (${lint.slice(0, 3).join("; ")})`);
  check(s.duration > 3 && s.duration < 16, `${info.id}: a short moment (${s.duration.toFixed(1)} s)`);
  check(JSON.stringify(s) === JSON.stringify(storyScene(info.id, { lines: [{ who: "Den", text: "You coming in early?" }, { who: "You", text: "Half seven." }], otherRole: "mentor" })), `${info.id}: same context, same scene`);
  const C = compileScript(s);
  let gaps = 0;
  for (let t = 0; t < s.duration; t += 0.1) if (!cameraAt(C, t)) gaps++;
  check(gaps === 0, `${info.id}: a shot at every moment (${gaps} gaps)`);
  check(overlayAt(C, 0.05).fade > 0.5 && overlayAt(C, s.duration - 0.01).fade > 0.5, `${info.id}: fades in and out (played on its own)`);
  const solids = LOCATIONS[s.set.location]?.solids ?? [];
  const ids = C.cast.map((m) => m.id);
  const hits = new Set<string>();
  for (let t = 0; t <= s.duration; t += 0.1) {
    const at = ids.map((id) => ({ id, p: rootAt(C, id, t).pos }));
    for (const { id, p } of at) for (const b of solids) if (p[0] > b.min[0] - 0.05 && p[0] < b.max[0] + 0.05 && p[2] > b.min[2] - 0.05 && p[2] < b.max[2] + 0.05 && p[1] < b.max[1]) hits.add(`${id} inside the ${b.name} at ${t.toFixed(1)} s`);
    for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
      const d = Math.hypot(at[i].p[0] - at[j].p[0], at[i].p[2] - at[j].p[2]);
      if (d < 0.3 && Math.abs(at[i].p[1] - at[j].p[1]) < 1) hits.add(`${at[i].id} and ${at[j].id} stand in one another at ${t.toFixed(1)} s (${d.toFixed(2)} m)`);
    }
  }
  check(!hits.size, `${info.id}: ${Array.from(hits).slice(0, 3).join("; ")}`);
  if (info.size === "big") check(!!info.build && (info.build === "real" || !!info.missing), `${info.id}: a smallest version says what is missing`);
}

// ── the hand-over from a live talk ──
{
  const talk = standInTalk();
  const T = compileScript(talk);
  const f = talkFrame(talk, DEMO_AT);
  for (const id of ["handover-watch-a", "handover-watch-b"]) {
    const s = HANDOVER_DEMOS[id]();
    check(lintScript(s).length === 0, `${id}: clean (${lintScript(s).slice(0, 3).join("; ")})`);
  }
  const { script: h, seamless } = withHandover(storyScene("cs-hand-over", { otherRole: "physio" }), f);
  check(seamless, "the hand-over in the same place glides (seamless)");
  const H = compileScript(h);
  for (const p of f.people) {
    const a = rootAt(T, p.id, DEMO_AT).pos, b = rootAt(H, p.id, 0.02).pos;
    check(Math.hypot(a[0] - b[0], a[2] - b[2]) < 0.02, `hand-over: ${p.id} starts where he stood in the talk (${Math.hypot(a[0] - b[0], a[2] - b[2]).toFixed(3)} m off)`);
  }
  check(H.cast.some((m) => m.id === "staff:kitman" && m.role === "physio"), "hand-over: the talk's person plays the cut scene's other man (same id, same role: the same look)");
  const c0 = cameraAt(T, DEMO_AT)!, c1 = cameraAt(H, 0.02)!;
  check(JSON.stringify(c0.cur.shot) === JSON.stringify(c1.cur.shot) && Math.abs(c0.k - c1.k) < 0.01, `hand-over: the first frame is the talk's own shot, at the same point of its move (${c0.k.toFixed(2)} vs ${c1.k.toFixed(2)})`);
  check(overlayAt(H, 0.05).fade < 0.05, "hand-over: no fade from black at the start");
  const glide = cameraAt(H, HANDOVER_LEAD + 0.3);
  check(!!glide?.prev && glide.cur.name !== "The talk", "hand-over: the camera glides from the talk's shot into the cut scene");
  const other = withHandover(storyScene("cs-drive-past"), f);
  check(!other.seamless && overlayAt(compileScript(other.script), 0.05).fade < 0.05, "a cut scene in another place cross-fades (no glide, no black)");
}

if (problems.length) { console.error(`✗ ${problems.length} problem(s):\n  ` + problems.join("\n  ")); process.exit(1); }
console.log(`✓ story cut scenes: ${STORY_SCENES_INFO.length} scenes clean, nobody in a wall or in another man; the hand-over starts on the talk's frame`);
