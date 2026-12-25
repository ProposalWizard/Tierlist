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
import type { FlagValue, StoryBook as Book } from "../../lib/star/storyMode/types";
import { MOMENTS, planFor } from "../../lib/star/storyMode/match/moments";
import { buildPicture, loadPictures, pictureFor, roundPicture, type PictureBook } from "../../lib/star/storyMode/match/pictures";
import { MATCHES } from "../../lib/star/storyMode/match/teams";
import { boardAfterKick, boardAt, counted, type Kick } from "../../lib/star/storyMode/match/score";
import { footOf, goodSpots, helpTurn, meetAt, numberAt, powerFor, sideOf, targetRate, type Foot } from "../../lib/star/storyMode/match/foot";
import { humanThumb, rotate, shoot, tapSdFor } from "./shotLab";
import * as E from "../../lib/star/canvasEngine";
import { solveGameCam, camFromSpec, judge, type CamChance } from "../../lib/star/style3d/gameCam";
import { bcProject } from "../../lib/star/style3d/broadcastCam";
import { cameraGround } from "../../lib/star/storyMode/match/ground";
import { mulberry32 } from "../../lib/star/season";
import { POST_L, POST_R } from "../../lib/star/pitch";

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
    for (const [w, t] of [["what", q.what], ["good", plan.good], ["bad", plan.bad], ["over", plan.over], ["saved", plan.saved], ["got", plan.got]] as const) if (t !== undefined) ok(t.length > 0 && t.length <= 90, `${key}.${w}: ${t.length} letters`);
    ok(JSON.stringify(pictureFor(m.id, q.id)) === JSON.stringify(pictureFor(m.id, q.id)), `${key}: not the same picture twice`);
  }
}
for (const key of Object.keys(MOMENTS)) { const [a, b] = key.split("."); ok(!!book.matches[a]?.moments.some((q) => q.id === b), `${key}: in the table, not in the script`); }

console.log("2. It can be scored: how often each goes in, through the match's own engine");
const N = process.argv.includes("--rates") ? 500 : 220;
/** A person with this foot: he lets go as the arrow comes past (a little late or early), and half learns to hit higher. */
function rate(key: string, foot: Foot): number {
  const [a, b] = key.split("."), pic = pictureFor(a, b)!, plan = planFor(a, b), off = plan.keeper === "off", no = plan.number ? numberAt(plan.number, [POST_L, POST_R]) : null;
  const spots = goodSpots([POST_L, POST_R], { number: plan.number, ...(!off ? { away: pic.keeper.x, sure: foot.help >= 1, still: plan.rooted } : {}) });
  let g = 0;
  for (let i = 0; i < N; i++) {
    const r = shoot(pic.kind, 9000 + i * 17, {
      keeper: foot.keeper, skills: foot.skills, scenario: { ...pic, keeperStrength: foot.keeper, keeper: off ? { ...pic.keeper, x: -300, startX: -300, targetX: -300, done: true } : pic.keeper },
      thumbFor: (sc, rnd) => {
        const t = humanThumb(sc, rnd, false, tapSdFor(sc.kind, 9000 + i * 17));
        if (no) t.aimX = no.x;
        const u = rnd() + rnd() + rnd() - 1.5; // about ±0.5
        let deg = t.aimErrDeg + u * 1.25 * foot.swingDeg;
        deg += helpTurn(foot, sc.ball, rotate({ x: t.aimX - sc.ball.x, y: -sc.ball.y }, deg), spots);
        const hit = meetAt(foot, { cx: t.contact.cx, cy: t.contact.cy - foot.under * 0.35 }, rnd());
        return { ...t, aimErrDeg: deg, contact: hit, power: Math.max(0.1, Math.min(1, powerFor(foot, t.power) * (1 + (rnd() * 2 - 1) * foot.wobble))) };
      },
    });
    if (no ? r.ballX !== null && Math.abs(r.ballX - no.x) < no.hw + 0.4 && Math.abs((r.ballZ ?? 9) - no.z) < no.hh + 0.4 : r.goal) g++;
    how[key] ??= {}; how[key][String(r.out)] = (how[key][String(r.out)] ?? 0) + 1;
  }
  return g / N;
}
const how: Record<string, Record<string, number>> = {};
for (const m of matches) for (const q of m.moments) {
  if (q.kind === "pass" || q.kind === "dribble") continue;
  const key = `${m.id}.${q.id}`; if (!MOMENTS[key]) continue;
  const sides = q.kind === "either" ? (["left", "right"] as const) : [sideOf(q)];
  for (const side of sides) {
    const foot = footOf(q, side, planFor(m.id, q.id)), p = rate(key, foot), want = targetRate(q.hard);
    if (process.argv.includes("--rates")) console.log(`  ${key.padEnd(20)} ${q.as.padEnd(5)} ${side.padEnd(5)} hard ${q.hard.toFixed(2)}  in ${(p * 100).toFixed(0).padStart(3)}%  (want about ${(want * 100).toFixed(0)}%)  ${JSON.stringify(how[key])}`);
    if (q.as === "marv" && q.hard === 0) ok(p === 1, `${key}: this one cannot miss, and it missed ${Math.round((1 - p) * N)} of ${N}`);
    else if (q.kind !== "either") ok(p - want > -0.16 && (p - want < 0.16 || q.hard <= 0.1), `${key}: goes in ${(p * 100).toFixed(0)}% of the time, wanted about ${(want * 100).toFixed(0)}%`);
    else ok(p > 0.25, `${key} on the ${side}: goes in ${(p * 100).toFixed(0)}%`);
  }
}

console.log("2b. A pass has a man you can see on a phone, and it can get to him; a run can get past");
/** Pull and strike once, your own touch chased as the match's Touch Mode does it. */
function knock(pic: Scenario, to: { x: number; y: number }, power: number, seed: number, man?: { x: number; y: number }): E.Outcome | "past" | "again" | null {
  const sc = structuredClone(pic), rng = mulberry32(seed), L = Math.hypot(to.x - sc.ball.x, to.y - sc.ball.y);
  E.initDefenders(sc, rng);
  const ball = E.launch(sc, { x: (to.x - sc.ball.x) / L, y: (to.y - sc.ball.y) / L }, power, { cx: 0, cy: -0.5 }, { power: 70, technique: 78 }, rng);
  for (let i = 0; i < 180 * 5; i++) {
    E.stepDefenders(sc, 1 / 180, ball.pos, false, ball); E.stepKeeper(sc, 1 / 180); E.stepReactions(sc, ball, 1 / 180, rng);
    const got = !!man && ball.owner === "you" && E.stepTouchChase(sc, ball, 1 / 180);
    const out = E.stepBall(ball, sc, rng, 1 / 180);
    if (out) return out;
    if (got) return ball.pos.y < man!.y - 0.3 ? "past" : "again";
  }
  return null;
}
for (const m of matches) for (const q of m.moments) {
  const key = `${m.id}.${q.id}`, plan = MOMENTS[key]; if (!plan) continue;
  const pic = pictureFor(m.id, q.id)!, setup = MATCHES[m.id];
  if (plan.finish !== undefined && pic.runner) {
    const p0 = pic.runner.pos, go = plan.mates?.[0].go, where = go ? { x: go[0], y: go[1] } : p0;
    const men = [{ sid: "you", x: pic.player.x, y: pic.player.y, team: "us" }, { sid: "run0", x: p0.x, y: p0.y, team: "us" }, ...pic.defenders.map((d, i) => ({ sid: `def${i}`, x: d.x, y: d.y, team: "them" }))];
    const ch = { kind: pic.kind, ball: pic.ball, men, keeper: { x: pic.keeper.x, y: pic.keeper.y }, foot: 1, W: 390, H: 844, dragPx: 0.198 * 372, ground: cameraGround(setup.ground) } as CamChance;
    const cam = camFromSpec(solveGameCam(ch), 390, 844), on = judge(cam, ch).mates.find((x) => x.sid === "run0"), at = bcProject(cam, 390, 844, { ...p0, z: 0.9 }), to = bcProject(cam, 390, 844, { ...where, z: 0 });
    ok(!!on?.on && Math.abs(at.nx) < 0.9, `${key}: he is not on a phone's screen (${at.nx.toFixed(2)})`);
    ok(Math.abs(to.nx) < 0.95, `${key}: where he is going is off a phone's screen (${to.nx.toFixed(2)})`);
    // a fair pass: at him, or where he is off to, pulled a third to two thirds
    if (go) pic.runner.pos = { ...where };
    let good = 0; const outs: Record<string, number> = {};
    for (let i = 0; i < 120; i++) { const r = mulberry32(500 + i), o = knock(pic, { x: where.x + (r() - 0.5) * 1.6, y: where.y + (r() - 0.5) * 1.6 }, 0.35 + r() * 0.3, 900 + i); outs[String(o)] = (outs[String(o)] ?? 0) + 1; if (o === "delivered" || o === "goal" || o === "rebound" || o === "saved" || o === "caught") good++; }
    if (process.argv.includes("--rates")) console.log(`  ${key.padEnd(20)} pass gets there ${(good / 1.2).toFixed(0)}%  on screen ${at.nx.toFixed(2)}  ${JSON.stringify(outs)}`);
    ok(good > 60, `${key}: a fair pass gets there ${(good / 1.2).toFixed(0)}% of the time ${JSON.stringify(outs)}`);
  }
  if (q.kind === "dribble") {
    const d = pic.defenders.reduce((a, b) => (Math.hypot(a.x - pic.ball.x, a.y - pic.ball.y) < Math.hypot(b.x - pic.ball.x, b.y - pic.ball.y) ? a : b));
    const run = footOf(q, "right", plan);
    let past = 0, into = 0, n0 = 0;
    for (const side of [-1, 1]) for (const wide of [2.2, 3]) for (const pw of [0.3, 0.6, 1]) for (let i = 0; i < 6; i++) { n0++; if (knock(pic, { x: d.x + side * wide, y: d.y }, powerFor(run, pw), 70 + i, d) === "past") past++; }
    for (let i = 0; i < 24; i++) if (knock(pic, d, powerFor(run, 0.6), 70 + i, d) === "past") into++;
    if (process.argv.includes("--rates")) console.log(`  ${key.padEnd(20)} round him ${((100 * past) / n0).toFixed(0)}%, straight at him ${((100 * into) / 24).toFixed(0)}%`);
    ok(past / n0 > 0.35, `${key}: knocked round him it is yours ${((100 * past) / n0).toFixed(0)}%`);
    ok(into / 24 < past / n0, `${key}: straight at him is no worse than round him`);
  }
}

console.log("3. The score agrees with the script, whatever you do");
let routes = 0;
/** Every way through one match, from what the story remembers: the flags after each, with `match.moment` set as run.ts does. */
function walk(id: string, flags: Record<string, FlagValue>, see: (kicks: Record<string, Kick>, end: [number, number], start: [number, number]) => void): Record<string, FlagValue>[] {
  const m = book.matches[id], ids = m.moments.map((q) => q.id), out: Record<string, FlagValue>[] = [];
  for (let bits = 0; bits < 1 << ids.length; bits++) {
    routes++;
    const kicks: Record<string, Kick> = {}, f = { ...flags };
    let mine = 0, start: [number, number] = [0, 0];
    ids.forEach((q, i) => {
      const before = boardAt(m, kicks, q, flags);
      if (!i) { start = before.score; mine = start[0]; }
      ok(before.score.every((v) => v >= 0 && v < 9), `${id}: a silly score ${before.score}`);
      ok(before.score[0] >= mine, `${id}: a goal of yours came off the board before ${q}`);
      const hit = !!(bits & (1 << i)), k = { ok: hit, goal: hit };
      kicks[q] = k; f[`${id}.${q}`] = hit;
      const after = boardAfterKick(before.score, k, id, q);
      ok(counted(id, q) && hit ? after[0] + after[1] === before.score[0] + before.score[1] + 1 : after[0] === before.score[0] && after[1] === before.score[1], `${id}.${q}: the board moved wrongly`);
      mine = after[0];
      if (before.said) ok(before.said.length <= 90, `${id}: "${before.said}" is ${before.said.length} letters`);
    });
    const end = boardAt(m, kicks, null, flags);
    see(kicks, end.score, start);
    out.push(f);
  }
  return out;
}
const says = (id: string, c: boolean, end: [number, number], what: string) => ok(c, `${id} ends ${end[0]}-${end[1]}: ${what}`);
for (const m of matches) walk(m.id, {}, (k, e, s) => {
  if (m.id === "firsthalf") says(m.id, s[0] === 2 && s[1] === 0 && e[0] === (k.third.goal ? 3 : 2), e, "two up, then his third");
  if (m.id === "sunday") says(m.id, e[0] === 4 && e[1] === 3, e, "the pub's page says 4-3");
  if (m.id === "derby1") says(m.id, e[0] === 0 && e[1] === 1, e, "still behind when the penalty comes");
  if (m.id === "semi") says(m.id, e[1] === 1 && e[0] === (k.semileft.goal ? 1 : 0), e, "level, or Garrity's knee next");
  if (m.id === "semi2") says(m.id, e[1] === 1 && s[0] === 1, e, "it starts level");
  if (m.id === "final1") says(m.id, e[1] === 1 && e[0] === Number(k.f1.goal) + Number(k.f2.goal), e, "theirs from the corner, and yours");
});
const last = (id: string, f: Record<string, FlagValue>, kick: string) => walk(id, f, (k, e, s) => { says(id, s[0] === s[1], s, "the last minute starts level"); says(id, k[kick].goal ? e[0] === e[1] + 1 : e[0] === e[1], e, "the last kick wins it, or it goes to penalties"); });
for (const f of walk("final1", {}, () => {})) {
  const half = f["final1.f1"] && f["final1.f2"] ? 2 : 1;
  const second = (id: string, next: string, kick: string) => { for (const g of walk(id, f, (_k, _e, s) => says(id, s[0] === half && s[1] === half, s, `half-time was ${half}-${half}`))) last(next, g, kick); };
  second("secondmarv", "lastmarv", "m2"); second("secondpair", "lastpair", "p3"); second("secondalone", "lastalone", "a2");
  for (const g of walk("secondother", f, (_k, e) => says("secondother", e[0] === half && e[1] === half, e, "a run is not a goal")))
    for (const h of walk("hispen", g, (k, e) => says("hispen", e[0] === half && e[1] === half + (k.his.goal ? 1 : 0), e, "his goal is theirs"))) last("lastother", h, "o2");
}
console.log(`   ${routes} routes`);
console.log(bad ? `✗ ${bad} of ${n} checks failed` : `✓ ${n} checks`);
process.exit(bad ? 1 : 0);
