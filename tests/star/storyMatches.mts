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
import type { FlagValue, StoryBook as Book, StoryState } from "../../lib/star/storyMode/types";
import { MOMENTS, planFor } from "../../lib/star/storyMode/match/moments";
import { buildPicture, loadPictures, pictureFor, roundPicture, type PictureBook } from "../../lib/star/storyMode/match/pictures";
import { BIBS, FEATHERS, HIS_END, MATCHES, NUMBER, numberOf, RED_LION } from "../../lib/star/storyMode/match/teams";
import { cameOf, HOWS, lineAfter, type How } from "../../lib/star/storyMode/match/came";
import { CAST, setStoryMen, setStoryYou, storyNumber } from "../../lib/star/storyMode/match/people";
import { putStoryMen } from "../../lib/star/storyMode/match/castMen";
import { recCrowd } from "../../lib/star/storyMode/match/rec3d";
import { trainingFans } from "../../lib/star/storyMode/match/training3d";
import { wearOf } from "../../lib/star/storyMode/cast";
import { notesFor } from "../../lib/star/storyMode/notes";
import { answer, matchFor, nextChapter, played, startStory, step } from "../../lib/star/storyMode/run";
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
  if (m.id === "sunday") says(m.id, e[1] === 3 && e[0] === (k.winner.goal ? 4 : 3), e, "the pub's page says 4-3 if you got it, 3-3 if you did not");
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

console.log("4. Shirts: Marv is 19 for City and 9 for Stanmere, everywhere, and nobody else in his side has it");
{
  const script = fs.readdirSync(path.join(DIR, "script")).map((f) => fs.readFileSync(path.join(DIR, "script", f), "utf8")).join("\n");
  for (const said of ["Get him a shirt. Nineteen.", "9. M. DEVLIN.", "THIRTY-NINE!"]) ok(script.includes(said), `the script no longer says "${said}": check teams.ts NUMBER`);
  const HIS: Record<string, number> = { city: NUMBER.marvCity, stanmere: NUMBER.marvStanmere, feathers: NUMBER.recMarv };
  ok(HIS.city === 19 && HIS.stanmere === 9 && HIS.feathers === 9 && NUMBER.you === 39, "the numbers the script reads out");
  let shirts = 0;
  // the talking scenes, whichever club he went to
  for (const scene of Object.values(book.scenes)) for (const marvClub of ["city", "stanmere", "none"]) {
    if (/marvClub=(\w+)/.exec(scene.when ?? "")?.[1] && !new RegExp(`marvClub=${marvClub}`).test(scene.when!)) continue;
    const on = new Map<string, string>();
    for (const who of Array.from(new Set(scene.cast.map((c) => c.id)))) {
      const w = { ...wearOf(who, { id: scene.id, chapter: scene.chapter, place: scene.place, flags: { marvClub } }), ...notesFor(scene.id).wear?.[who] };
      if (w.cloth !== "kit" || !w.kit?.number) continue;
      shirts++;
      if (who === "marv") ok(w.kit.number === HIS[w.kit.club!], `${scene.id}: Marv is ${w.kit.number} for ${w.kit.club}`);
      if (scene.place === "rec") ok(w.kit.club === "feathers", `${scene.id}: ${who} is in ${w.kit.club}'s shirt at the Rec`);
      const key = `${w.kit.club} ${w.kit.number}`;
      // (the first Sunday there is one number nine shirt, and it goes from him to you)
      if (!(scene.place === "rec" && scene.chapter === 1)) ok(!on.has(key), `${scene.id}: ${who} and ${on.get(key)} are both ${key}`);
      on.set(key, who);
    }
  }
  // the matches: everybody the picture can hold, by the code names the match gives them
  const names = (list: [string, number][]) => list.flatMap(([k, c]) => Array.from({ length: c }, (_, i) => `${k}${i}`));
  const OURS = [...names([["run", 4], ["mate", 8], ["joy", 4]]), "follower"], THEIRS = names([["def", 8], ["chase", 4]]);
  for (const m of matches) {
    const { ground, us } = MATCHES[m.id];
    void putStoryMen(null as never, m.id, 9, ground); // (who they are is there at once; their hair is a file, and not needed here)
    const quiet = ground === "cage" || ground === "garages", hisClub = us.name === "The Feathers" ? "feathers" : HIS_END.has(m.id) ? "stanmere" : "city";
    if (!quiet) ok(storyNumber(CAST.marv.sid) === HIS[hisClub], `${m.id}: Marv is ${storyNumber(CAST.marv.sid)}, not ${HIS[hisClub]}`);
    for (const q of m.moments) {
      const mine = numberOf(q.as as "you", m.id, 9);
      setStoryYou({ key: q.as === "you" ? "jamie" : q.as, number: mine } as never);
      if (quiet) { ok(mine === 0, `${m.id}.${q.id}: a number at the ${ground}`); continue; }
      if (q.as === "marv") ok(storyNumber("you") === HIS[hisClub], `${m.id}.${q.id}: Marv takes it in ${storyNumber("you")}`);
      const plan = planFor(m.id, q.id), foes = Object.values(plan.foe ?? {}), mates = (plan.mates ?? []).map((x) => x.who).filter(Boolean) as (keyof typeof CAST)[];
      const side = (sids: string[], men: [string, number][]) => {
        const on = new Map(men.map(([w, v]) => [v, w]));
        for (const sid of sids) { const v = storyNumber(sid); shirts++; ok(v > 0 && !on.has(v), `${m.id}.${q.id}: ${sid} and ${on.get(v)} are both ${v}`); on.set(v, sid); }
      };
      side(OURS, [[q.as, mine], ...mates.filter((w) => w !== q.as).map((w) => [w, storyNumber(CAST[w].sid)] as [string, number])]);
      side(THEIRS, foes.map((w) => [w, storyNumber(CAST[w as keyof typeof CAST].sid)] as [string, number]));
    }
  }
  setStoryMen(null); setStoryYou(null);
  ok(storyNumber("run0") === 0, "the real game's numbers are its own");
  console.log(`   ${shirts} shirts`);
}

console.log("5. Bystanders are in their own clothes: no colour of either side");
{
  const hsl = (c: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo; return { s: hi ? d / hi : 0, h: !d ? 0 : 60 * (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) }; };
  const near = (a: string, b: string) => { const p = hsl(a), q = hsl(b), d = Math.abs(p.h - q.h); return p.s > 0.2 && q.s > 0.2 && Math.min(d, 360 - d) < 14; };
  for (const [where, fans, sides] of [["the Rec", recCrowd(), [FEATHERS, RED_LION]], ["training", trainingFans(false), [BIBS]], ["the hedge", trainingFans(true), [BIBS]]] as const) {
    for (const f of fans) for (const k of [f.coat, f.brolly, f.scarf, f.top === "beanie" || f.top === "cap" ? f.topColour : undefined]) if (k) for (const s of sides) ok(!near(k, s.shirt), `${where}: ${k} on a bystander is ${s.name}'s colour`);
    if (fans.length > 3) ok(new Set(fans.map((f) => f.coat)).size === fans.length, `${where}: two of them have the same coat`);
  }
}

console.log("6. The words after a kick say what happened to it");
/** Words that name one kind of miss, and when they are true. */
const NAMES: [RegExp, How[]][] = [
  [/\b(the|on the) bar\b/i, ["bar"]], [/\bpost\b/i, ["post"]],
  [/\bover the (goal|fence)|^over the road|\b(it|puts it|went) over\b|goes over\.|\brow [qz]\b|on the roof|still going up|leaned back/i, ["over"]],
  [/\bsave[sd]?\b|gloves|a hand to it|looks at his hands|fingertips/i, ["saved"]], [/\bwide\b/i, ["wide"]], [/and out\b|too much on it|still going\./i, ["wide", "high"]],
  [/a foot (to it|in)\b/i, ["stopped"]], [/^in[.,]|^in (off|the (goal|hedge|road))|\bit goes in\b|\bit's in\b(?! the)/i, ["in"]],
];
const lies = (text: string, how: How | null) => NAMES.filter(([re, when]) => re.test(text) && !(how && when.includes(how))).map(([re]) => String(re));
{
  let lines = 0;
  for (const m of matches) for (const q of m.moments) {
    const key = `${m.id}.${q.id}`, plan = planFor(m.id, q.id);
    for (const how of HOWS) for (const o of [{ good: false }, { good: false, mate: true }, { good: false, pass: true }]) {
      if (how === "in") continue;
      const t = lineAfter(plan, how, o); if (!t) continue; lines++;
      const got = (o.mate || o.pass) && plan.got === t;
      ok(!lies(t.replace(/doesn't go in/, ""), got ? null : how).length, `${key}: "${t}" after a ball that was ${how}`);
    }
  }
  // the match's own judge: one word for every way it can end
  const at = (outcome: string, x: number, z: number, o: Partial<Parameters<typeof cameOf>[0]> = {}) => cameOf({ outcome, goal: false, crossed: { x, z }, bar: 9, post: 9, posts: [POST_L, POST_R], ...o }, "small");
  ok(at("goal", 34, 1, { goal: true }) === "in" && at("saved", 34, 1) === "saved" && at("tipped", 34, 2.6) === "saved" && at("over", 34, 3) === "over" && at("wide", 28, 1) === "wide" && at("blocked", 34, 1, { crossed: null }) === "stopped", "came.ts: the plain ones");
  ok(at("post", 34, 2.44, { bar: 0.1, post: 3 }) === "bar" && at("post", POST_L, 1, { bar: 1.4, post: 0.1 }) === "post", "came.ts: the bar or a post");
  ok(cameOf({ outcome: "over", goal: false, crossed: { x: 34, z: 2.8 }, bar: 0.4, post: 4, posts: [POST_L, POST_R] }, "cage") === "high", "came.ts: over the bar is not over the cage");
  console.log(`   ${lines} lines in the match`);
}

console.log("7. All of them, to every ending: win, lose, draw, and every way to miss");
{
  // where the story really gets to each match from: the first few different roads into it
  type Ctx = { st: StoryState; road: string };
  const roads = new Map<string, Ctx[]>(); const rnd = mulberry32(7);
  for (let k = 0; k < 900; k++) {
    let st = startStory(book);
    for (let i = 0; i < 6000; i++) {
      const r = step(book, st); st = r.st; const b = r.beat;
      if (b.kind === "choice") st = answer(book, st, b.options[Math.floor(rnd() * b.options.length)].id).st;
      else if (b.kind === "play") {
        const l = roads.get(b.match.id) ?? [], road = `${b.match.moments.map((q) => q.id)} ${st.flags.marvClub} ${st.flags.pair} ${st.picked.fifth} ${st.flags["semi.semileft"]} ${st.flags["final1.f1"]} ${st.flags["final1.f2"]}`;
        if (l.length < 12 && !l.some((x) => x.road === road)) { l.push({ st: structuredClone(st), road }); roads.set(b.match.id, l); }
        st = played(book, st, Object.fromEntries(b.match.moments.map((q) => [q.id, rnd() < 0.5])));
      } else if (b.kind === "chapter-end") { const nx = nextChapter(book, st); if (!nx) break; st = nx; } else if (b.kind === "ending") break;
    }
  }
  /** On from here: the words up to the next place, then to the end of the story. */
  const on = (from: StoryState): { next: string; words: string[]; ending: string } => {
    let st = from, next = ""; const words: string[] = [];
    for (let i = 0; i < 6000; i++) {
      const r = step(book, st); st = r.st; const b = r.beat;
      if ((b.kind === "line" || b.kind === "narr") && !next) words.push(b.text);
      if (!next && (b.kind === "scene" || b.kind === "play" || b.kind === "chapter-end" || b.kind === "ending")) next = b.kind === "scene" ? b.scene.id : b.kind === "play" ? `match ${b.match.id}` : b.kind;
      if (b.kind === "choice") st = answer(book, st, b.options[0].id).st;
      else if (b.kind === "play") st = played(book, st, Object.fromEntries(b.match.moments.map((q) => [q.id, true])));
      else if (b.kind === "chapter-end") { const nx = nextChapter(book, st); if (!nx) return { next, words, ending: "" }; st = nx; }
      else if (b.kind === "ending") return { next, words, ending: b.id };
    }
    return { next, words, ending: "" };
  };
  // words that are about something else than your kick
  const OTHER = [/^Theirs /, /off Garrity's/, /small car/, /corner/, /next one/i, /It hits the wall\. You do it again/, /They won it/, /all on its own/];
  let ends = 0; const seen: string[] = [];
  for (const m of matches) {
    const from = roads.get(m.id) ?? []; const got = new Set<string>();
    ok(from.length > 0, `${m.id}: the story never gets there`);
    for (const { st } of from) {
      const ids = matchFor(book, m.id, st).moments.map((q) => q.id), last = ids[ids.length - 1];
      for (let bits = 0; bits < 1 << ids.length; bits++) {
        const res = Object.fromEntries(ids.map((id, i) => [id, !!(bits & (1 << i))]));
        const board = MATCHES[m.id].board, kicks = Object.fromEntries(ids.map((id) => [id, { ok: res[id], goal: res[id] }]));
        const e = boardAt({ ...m, moments: ids.map((id) => ({ id })) }, kicks, null, st.flags).score;
        got.add(board === "tries" || board === "duel" ? (bits === (1 << ids.length) - 1 ? "all" : bits ? "some" : "none") : e[0] > e[1] ? "win" : e[0] < e[1] ? "lose" : "draw");
        for (const how of [undefined, ...HOWS]) {
          if (how && (how === "in") !== res[last]) continue;
          const after = played(book, structuredClone(st), res, how ? { how, ...(how === "in" ? { at: "Top right" } : {}) } : undefined), r = on(after); ends++;
          ok(!!r.next, `${m.id} ${JSON.stringify(res)} ${how}: nothing comes next`); ok(!!book.endings?.[r.ending] || !!r.ending, `${m.id} ${JSON.stringify(res)} ${how}: the story stops`);
          for (const t of r.words) { ok(!/\{|undefined/.test(t), `${m.id}: a gap in "${t}"`); if (how && how !== "in" && !OTHER.some((x) => x.test(t))) ok(!lies(t, how).length, `${m.id}: the story says "${t}" after a ball that was ${how}`); if (!how && !OTHER.some((x) => x.test(t)) && !res[last]) ok(!lies(t, null).length, `${m.id}: the story guesses: "${t}"`); }
        }
      }
    }
    seen.push(`${m.id} ${Array.from(got).join("/")}`);
  }
  console.log(`   ${ends} endings of ${matches.length} matches, each on to its next scene and to the end of the story`); if (process.argv.includes("--rates")) console.log("   " + seen.join("\n   "));
}
console.log(bad ? `✗ ${bad} of ${n} checks failed` : `✓ ${n} checks`);
process.exit(bad ? 1 : 0);
