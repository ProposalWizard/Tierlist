/**
 * THE STORY'S FOOTBALL (lib/star/storyMode/match): every kick has its picture, the picture is the kind of kick the
 * script asks for, it can be scored at its difficulty (a few hundred through the match's own engine), and the score
 * agrees with the script whatever you do.
 *
 *   npx tsx tests/star/storyMatches.mts           the test
 *   npx tsx tests/star/storyMatches.mts --write   bake pictures.json from the drawn chances, then the test
 *   npx tsx tests/star/storyMatches.mts --rates   print how often each kick goes in
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { setVisitSalt } from "../../lib/star/chanceMaker";
import { servedChances } from "../../lib/star/fhr/servedChances";
import type { Scenario } from "../../lib/star/canvasEngine";
import type { Book } from "../../lib/star/storyMode/types";
import { MOMENTS, planFor } from "../../lib/star/storyMode/match/moments";
import { buildPicture, loadPictures, pictureFor, roundPicture, type PictureBook } from "../../lib/star/storyMode/match/pictures";
import { MATCHES } from "../../lib/star/storyMode/match/teams";
import { boardAfterKick, boardAt, NOT_COUNTED, type Kick } from "../../lib/star/storyMode/match/score";
import { footFor, meetAt, sideOf, sweetTurn, targetRate, type Foot } from "../../lib/star/storyMode/match/foot";
import { humanThumb, rotate, shoot, tapSdFor } from "./shotLab";
import { GOAL_H, POST_L, POST_R } from "../../lib/star/pitch";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(HERE, "../../lib/star/storyMode");
const OUT = path.join(DIR, "match/pictures.json");
const book = JSON.parse(fs.readFileSync(path.join(DIR, "book.json"), "utf8")) as Book;
const matches = Object.values(book.matches);

let bad = 0, n = 0;
const ok = (cond: boolean, what: string) => { n++; if (!cond) { bad++; console.log("  ✗ " + what); } };

/** The drawn chances the table names, as the game serves them. */
function served(): Record<string, Scenario> {
  setVisitSalt(0);
  const out: Record<string, Scenario> = {}, memo = new Map<string, Scenario>();
  for (const [key, plan] of Object.entries(MOMENTS)) {
    const [seed, at] = plan.from, id = `${seed}:${at}`;
    if (!memo.has(id)) memo.set(id, servedChances({ count: at + 1, seed })[at].sc);
    out[key] = memo.get(id)!;
  }
  return out;
}

const write = process.argv.includes("--write");
{
  const src = served(), next: PictureBook = {};
  for (const [key, plan] of Object.entries(MOMENTS)) next[key] = roundPicture(buildPicture(src[key], plan));
  const text = "{\n" + Object.entries(next).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n") + "\n}\n";
  if (write) { fs.writeFileSync(OUT, text); console.log(`wrote ${path.relative(process.cwd(), OUT)}: ${Object.keys(next).length} pictures, ${(text.length / 1024).toFixed(0)} KB`); }
  else if (!fs.existsSync(OUT)) { console.log("no pictures.json: run with --write"); process.exit(1); }
  // The drawings may move on (Harry edits them): the story keeps the picture it was built with. Said, never failed.
  else { const was = JSON.parse(fs.readFileSync(OUT, "utf8")) as PictureBook; const moved = Object.keys(next).filter((k) => JSON.stringify(was[k]) !== JSON.stringify(next[k])); if (moved.length) console.log(`  (the drawings behind ${moved.length} kicks have changed since they were baked: ${moved.slice(0, 5).join(", ")}…; the story keeps its own)`); }
}
await loadPictures();

console.log("1. Every match has its row, every kick its picture, and the picture is the right kind");
for (const m of matches) {
  ok(!!MATCHES[m.id], `${m.id}: no row in teams.ts`);
  for (const q of m.moments) {
    const key = `${m.id}.${q.id}`, plan = MOMENTS[key];
    ok(!!plan, `${key}: no row in moments.ts`);
    if (!plan) continue;
    const s = pictureFor(m.id, q.id)!, L = Math.hypot(s.ball.x - 34, s.ball.y);
    ok(!!s, `${key}: no picture`);
    ok(plan.def.length === s.defenders.length, `${key}: a defender the drawing does not have`);
    ok((plan.mates ?? []).length === (s.runner ? 1 : 0) + s.secondaryRunners.length, `${key}: a team-mate the drawing does not have`);
    if (q.kind === "penalty") ok(s.kind === "penalty", `${key}: is a ${s.kind}, not a penalty`);
    else if (q.kind === "pass") ok(!!s.runner && L > 20, `${key}: nobody to pass to, or too close in`);
    else if (q.kind === "dribble") ok(s.defenders.some((d) => Math.hypot(d.x - s.ball.x, d.y - s.ball.y) < 7), `${key}: no man to beat`);
    else ok(L < 26 && s.kind !== "penalty", `${key}: ${L.toFixed(0)} m out is not a shot`);
    // on your left: the ball is left of the goal's middle; on your right, right of it (a yard's grace)
    if (q.kind === "left") ok(s.ball.x < 35, `${key}: a left-foot kick from the right (${s.ball.x.toFixed(1)})`);
    if (q.kind === "right") ok(s.ball.x > 33, `${key}: a right-foot kick from the left (${s.ball.x.toFixed(1)})`);
    const men = [s.player, ...s.defenders, ...(s.runner ? [s.runner.pos] : []), ...s.secondaryRunners.map((r) => r.pos), ...(plan.extras ?? [])];
    for (let i = 0; i < men.length; i++) for (let j = i + 1; j < men.length; j++) ok(Math.hypot(men[i].x - men[j].x, men[i].y - men[j].y) > 1.1, `${key}: two men in one place (${i}, ${j})`);
    for (const [w, t] of [["say", plan.say], ["good", plan.good], ["bad", plan.bad], ["over", plan.over], ["saved", plan.saved], ["got", plan.got]] as const) if (t !== undefined) ok(t.length > 0 && t.length <= 62, `${key}.${w}: ${t.length} letters`);
    ok(JSON.stringify(pictureFor(m.id, q.id)) === JSON.stringify(pictureFor(m.id, q.id)), `${key}: not the same picture twice`);
  }
}
for (const key of Object.keys(MOMENTS)) { const [a, b] = key.split("."); ok(!!book.matches[a]?.moments.some((q) => q.id === b), `${key}: in the table, not in the script`); }

console.log("2. It can be scored: how often each goes in, through the match's own engine");
const N = process.argv.includes("--rates") ? 500 : 220;
/** A person with this foot: he lets go as the arrow comes past (a little late or early), and half learns to hit higher. */
function rate(key: string, foot: Foot, hits?: (x: number | null, z: number | null) => boolean): number {
  const [a, b] = key.split("."), pic = pictureFor(a, b)!, off = planFor(a, b).keeper === "off";
  let g = 0;
  for (let i = 0; i < N; i++) {
    const r = shoot(pic.kind, 9000 + i * 17, {
      keeper: foot.keeper, skills: foot.skills, scenario: { ...pic, keeperStrength: foot.keeper, keeper: off ? { ...pic.keeper, x: -300, startX: -300, targetX: -300, done: true } : pic.keeper },
      thumbFor: (sc, rnd) => {
        const t = humanThumb(sc, rnd, false, tapSdFor(sc.kind, 9000 + i * 17));
        const u = rnd() + rnd() + rnd() - 1.5; // about ±0.5
        let deg = t.aimErrDeg + u * 1.25 * foot.swingDeg;
        const dir = rotate({ x: (t.aimX - sc.ball.x), y: -sc.ball.y }, deg);
        deg += sweetTurn(foot, sc.ball, dir, [POST_L, POST_R]);
        const hit = meetAt(foot, { cx: t.contact.cx, cy: t.contact.cy - foot.under * 0.45 }, rnd());
        return { ...t, aimErrDeg: deg, contact: hit, power: Math.max(0.1, Math.min(1, t.power * (1 + (rnd() * 2 - 1) * foot.wobble))) };
      },
    });
    if (hits ? hits(r.ballX, r.ballZ) : r.goal) g++;
  }
  return g / N;
}
for (const m of matches) for (const q of m.moments) {
  if (q.kind === "pass") continue;
  const key = `${m.id}.${q.id}`; if (!MOMENTS[key]) continue;
  const sides = q.kind === "either" ? (["left", "right"] as const) : [sideOf(q)];
  for (const side of sides) {
    const foot = footFor(q.as, side, q.hard), p = rate(key, foot), want = targetRate(q.hard);
    if (process.argv.includes("--rates")) console.log(`  ${key.padEnd(20)} ${q.as.padEnd(5)} ${side.padEnd(5)} hard ${q.hard.toFixed(2)}  in ${(p * 100).toFixed(0).padStart(3)}%  (want about ${(want * 100).toFixed(0)}%)`);
    if (q.kind !== "either") ok(Math.abs(p - want) < 0.16, `${key}: goes in ${(p * 100).toFixed(0)}% of the time, wanted about ${(want * 100).toFixed(0)}%`);
    else ok(p > 0.25, `${key} on the ${side}: goes in ${(p * 100).toFixed(0)}%`);
  }
}

console.log("3. The score agrees with the script, whatever you do");
let routes = 0;
for (const m of matches) {
  const ids = m.moments.map((q) => q.id), last = ids[ids.length - 1];
  for (let bits = 0; bits < 1 << ids.length; bits++) {
    routes++;
    const kicks: Record<string, Kick> = {};
    let lead = 0;
    for (let i = 0; i < ids.length; i++) {
      const before = boardAt(m, kicks, ids[i], {});
      ok(before.score.every((v) => v >= 0 && v < 9), `${m.id}: a silly score ${before.score}`);
      if (i) ok(before.score[0] >= lead, `${m.id}: a goal of yours came off the board before ${ids[i]}`);
      const k = { ok: !!(bits & (1 << i)), goal: !!(bits & (1 << i)) };
      kicks[ids[i]] = k;
      const after = boardAfterKick(before.score, k, !NOT_COUNTED.has(`${m.id}.${ids[i]}`));
      lead = after[0];
      if (before.said) ok(before.said.length <= 90, `${m.id}: "${before.said}" is ${before.said.length} letters`);
    }
    const end = boardAt(m, kicks, null, {}), [us, them] = end.score, won = kicks[last]?.goal;
    const is = (c: boolean, what: string) => ok(c, `${m.id} [${ids.map((id) => (kicks[id].goal ? "in" : "miss")).join(" ")}] ends ${us}-${them}: ${what}`);
    if (m.id === "sunday") is(them === 3 && us === (won ? 4 : 3), "the paper says 4-3 or 3-3");
    if (m.id === "semi") is(us === them, "it goes to penalties");
    if (m.id === "final1" || m.id === "secondother") is(us === 1 && them === 1, "somebody says one each");
    if (["secondmarv", "secondpair", "lastother", "secondalone"].includes(m.id)) is(won ? us === them + 1 : us === them - 1, "the last kick wins it or loses it");
    if (m.id === "derby1") is(them === us + 1, "still behind when the penalty comes");
  }
}
console.log(`   ${routes} routes`);
console.log(bad ? `✗ ${bad} of ${n} checks failed` : `✓ ${n} checks`);
process.exit(bad ? 1 : 0);
void GOAL_H;
