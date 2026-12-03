/**
 * JOB W (28 Nov 2026): what you told a story, the spine plumbing, anchor flavours, the story rules.
 *
 *  1. told: a reply's tag is kept (life.tl), read by told(tag) and told(arc-x:tag), quoted by {told:arc-x},
 *     kept after the story is packed, 40 at most.
 *  2. The spine record (life.sp): acts and tags, never trimmed, under 0.4 KB at worst; spineAct, spine('x').
 *  3. spineDue: floor, milestone, deadline, the gap between acts, act order, the finale counted from the end.
 *  4. Pins: tidy never forgets a pinned person and does not count them in the 60.
 *  5. The companion: whoever is closest of the sources, at least minBond; nobody = empty.
 *  6. The DRAFT car anchor end to end: its flavour by car and passenger; nobody hurt unless you push on;
 *     the worse choice is worse; a later beat quotes what you said; it passes every story rule.
 *  7. The spine lane: a spine story starts with 12 stories open and inside the three-week gap.
 *  8. The checker: a told(...) nothing writes, a spine story with a gated first beat, a finale tied to an
 *     age, an unmarked hurt, a blind hurt, a bad ending that leads nowhere: each fails.
 *
 *   npx tsx tests/star/lifeSpine.mts
 */
const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: () => null, length: 0 } as Storage;

const A = await import("../../lib/star/life/arcs.ts");
const T = await import("../../lib/star/life/talk.ts");
const BOOK = await import("../../lib/star/life/arcBook.ts");
const TOLD = await import("../../lib/star/life/told.ts");
const SP = await import("../../lib/star/life/spine.ts");
const R = await import("../../lib/star/life/storyRules.ts");
const { DRAFT_ANCHORS } = await import("../../lib/star/life/spine/drafts/index.ts");
const { holds } = await import("../../lib/star/life/cond.ts");
const { ctxFor, factsOf } = await import("../../lib/star/life/facts.ts");
const { freshLife, tidy } = await import("../../lib/star/life/people.ts");
const { fillLine } = await import("../../lib/star/life/text.ts");
const { validateArc } = await import("../../lib/star/life/validateArcs.ts");
const { makeInitialCareer } = await import("../../lib/star/careerFlow.ts");
const { PREMIER_LEAGUE_CLUBS } = await import("../../lib/star/clubs.ts");
const { mulberry32 } = await import("../../lib/star/season.ts");
const { LIFESTYLE_ALL_LEVELS } = await import("../../lib/star/shopData.ts");
const { freshItem } = await import("../../lib/star/fame.ts");
const { CAREER_SEASONS } = await import("../../lib/star/retirement.ts");
import type { CareerState, StarPlayer } from "../../lib/star/types";
import type { LifeArc, LifeState } from "../../lib/star/life/types";

let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { fails++; console.log("FAIL", msg); } else if (process.env.V) console.log("ok  ", msg); };

function career(carLevel = 0): CareerState {
  const player = { firstName: "Sam", lastName: "Carter", age: 22, skinTone: "light", club: "Sunderland", clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
  const c = makeInitialCareer(player, [...PREMIER_LEAGUE_CLUBS], "premier");
  const car = LIFESTYLE_ALL_LEVELS.find((i) => i.category === "vehicle" && (i.level ?? 1) === carLevel);
  return { ...c, season: 3, week: 10, energy: 80, weekActions: 3, money: 50_000, ownedItems: carLevel && car ? [freshItem(car)] : [], life: freshLife() };
}
const on = (c: CareerState, cond: string, code?: string) => holds(cond, ctxFor(c, c.life!, {}, factsOf(c), { v2: { code } }));

// ── 1. told ──
{
  const c = career();
  const life = c.life!;
  TOLD.toldWrite(life, "ab12", ["be-there"]);
  TOLD.toldWrite(life, "zz99", ["cant-make-it"]);
  check(on({ ...c, life }, "told(be-there)", "ab12") && !on({ ...c, life }, "told(be-there)", "zz99"), "told(tag) reads this story's own answer only");
  const real = BOOK.ARCS[0];
  TOLD.toldWrite(life, TOLD.codeOfArc(real.id), ["x1"]);
  check(on({ ...c, life }, `told(${real.id}:x1)`) && !on({ ...c, life }, `told(${real.id}:x2)`), "told(arc-x:tag) reads another story's answer");
  for (let i = 0; i < 60; i++) TOLD.toldWrite(life, "q" + String(i).padStart(3, "0"), ["t"]);
  check((life.tl ?? "").split(" ").length === TOLD.MAX_TOLD, `told keeps ${TOLD.MAX_TOLD} at most`);
  check(JSON.stringify(life.tl).length <= 600, `told at most 0.6 KB (${JSON.stringify(life.tl).length} bytes)`);
}

// ── 2. The spine record ──
{
  const life = freshLife();
  for (let a = 1; a <= 10; a++) SP.spineStart(life, a, a % 2 ? "m" : "d", a * 2);
  for (let i = 0; i < 40; i++) SP.spineWrite(life, `tag-${String(i).padStart(4, "0")}-sixteen`.slice(0, 16), i);
  const bytes = JSON.stringify(life.sp).length;
  check(bytes <= SP.SPINE_BYTES_MAX, `the spine record at its worst (10 acts, ${SP.MAX_SPINE_TAGS} tags of 16 letters) is ${bytes} bytes, under ${SP.SPINE_BYTES_MAX}`);
  check(SP.spineAct(life) === 10 && SP.spineHas(life, "tag-0000-sixteen"), "spineAct and spine('tag') read it");
  const c = { ...career(), life };
  check(on(c, "spineAct>=10") && !on(c, "spineAct>=11") && on(c, "spine('tag-0003-sixteen')") && !on(c, "spine('nope')"), "the words spineAct and spine('x') work in a condition");
}

// ── 3. spineDue ──
{
  const sp = { act: 1, floor: 2, deadline: 5 };
  const L = freshLife();
  check(SP.spineDue(sp, L, 1, true) === null, "not before the floor, even on its milestone");
  check(SP.spineDue(sp, L, 2, false) === null && SP.spineDue(sp, L, 2, true) === "m", "after the floor, on its milestone");
  check(SP.spineDue(sp, L, 5, false) === "d", "on its deadline, whatever happened (the deadline flavour)");
  const two = { act: 2, floor: 3, deadline: 9 };
  check(SP.spineDue(two, L, 6, true) === null, "act 2 waits for act 1");
  SP.spineStart(L, 1, "m", 5);
  check(SP.spineDue(two, L, 6, true) === null && SP.spineDue(two, L, 7, true) === "m", `no two spine starts within ${SP.SPINE_GAP_SEASONS} seasons`);
  check(SP.spineDue(two, L, 9, false) === "d", "a deadline beats the gap");
  const fin = { act: 3, floor: -2, deadline: -1, finale: true };
  SP.spineStart(L, 2, "d", 9);
  const N = CAREER_SEASONS ?? 20;
  check(SP.spineDue(fin, L, N - 2, true) === null && SP.spineDue(fin, L, N - 1, true) === "m" && SP.spineDue(fin, L, N, false) === "d", `the finale is counted back from the last season (${N}), never an age`);
  check(SP.spineProblems({ ...DRAFT_ANCHORS[0], spine: { act: 9, floor: 18, deadline: 20, finale: true } } as LifeArc).some((p) => p.includes("counts back")), "a finale with fixed seasons fails the checker");
}

// ── 4. Pins ──
{
  const c = career();
  const life = c.life!;
  for (let i = 0; i < 70; i++) life.people[`fan:${i}`] = { r: 0, b: 30, g: 0, m: [], s: 0 };
  life.people["fam:pal"] = { r: 0, b: 30, g: 0, m: [], s: 0 };
  SP.pinPeople(life, ["fam:pal", "fan:0"]);
  tidy(life, c, 500);
  check(!!life.people["fam:pal"] && !!life.people["fan:0"], "the people cap never forgets a pinned person");
  check(Object.keys(life.people).filter((id) => !(life.pin ?? []).includes(id)).length <= 60, "pinned people are not counted in the 60");
}

// ── 5. The companion ──
{
  const c = career();
  const life = c.life!;
  const [m1, m2] = c.squad;
  life.people[m1.id] = { r: 30, b: 50, g: 0, m: [], s: 0 };
  life.people[m2.id] = { r: 30, b: 80, g: 0, m: [], s: 0 };
  const slot = { slot: "pass", pick: "companion" as const, from: ["squad" as const, "pal" as const], minBond: 45 };
  check(SP.companionOf(c, life, slot, new Set()) === m2.id, "the companion is whoever is closest (highest bond)");
  life.people["pal:school"] = { r: 30, b: 90, g: 0, m: [], s: 0 };
  check(SP.companionOf(c, life, slot, new Set()) === "pal:school", "your school pal, when closer still");
  check(SP.companionOf(c, life, { ...slot, minBond: 95 }, new Set()) === "", "nobody close enough = empty");
}

// ── 6. The DRAFT car anchor ──
const draft = DRAFT_ANCHORS[0];
BOOK.loadDraftArcs(DRAFT_ANCHORS);
check(!BOOK.ALL_ARCS.slice(0, -1).some((a) => a.spine?.draft), "no draft is in the real book");
check(validateArc(draft).length === 0, `the draft anchor passes the story checker${validateArc(draft).length ? `: ${validateArc(draft).join("; ")}` : ""}`);
check(SP.spineProblems(draft).length === 0, `the draft anchor passes the spine checks${SP.spineProblems(draft).join("; ")}`);
{
  const probs = R.storyRuleProblems([draft]);
  check(probs.length === 0, `the draft anchor passes rules 2-7${probs.length ? `: ${probs.map((p) => `${p.id} ${p.problem}`).join("; ")}` : ""}`);
  check(R.callbacksOf(draft).within > 0, "the draft anchor quotes back what you said");
  check(R.stakesOf(draft, [draft]).every((s) => !!s.why), "whoever carries the crash is someone you are close to (rule 4)");
}

function play(c0: CareerState, beat: string, replies: string[]): { career: CareerState; text: string; setup: string[]; say: string[] } {
  const opened = A.forceBeat(c0, draft.id, beat)!;
  let c = opened.career, b = opened.live;
  const ctx = () => A.arcCtx(c, draft.id, b);
  const setup = b.event.setup.map((l) => fillLine(l, c, b.cast, ctx()));
  const say: string[] = [];
  for (const r of replies) {
    say.push(...(b.event.talk!.nodes[b.node].say ?? []).map((l) => fillLine(l, c, b.cast, ctx())));
    const s = T.reply(c, b, r);
    c = s.career;
    if (s.step.kind === "end") { const e = A.playEnding(c, s.step.live, s.step.end, { rng: mulberry32(7) }); return { career: e.career, text: fillLine(e.outcome.text, e.career, b.cast, A.arcCtx(e.career, draft.id)), setup, say }; }
    b = s.step.live;
  }
  return { career: c, text: "", setup, say };
}
function withMate(c: CareerState, bond: number): CareerState {
  const life = structuredClone(c.life!);
  life.people[c.squad[0].id] = { r: 30, b: bond, g: 0, m: [], s: 0 };
  return { ...c, life };
}
{
  const fast = withMate(career(5), 80), old = career(1);
  const runF = A.forceBeat(fast, draft.id, "dld-1-car-park")!, runO = A.forceBeat(old, draft.id, "dld-1-car-park")!;
  const vF = A.arcsOf(runF.career)[draft.id].v, vO = A.arcsOf(runO.career)[draft.id].v;
  check(vF.car === "fast" && vF.with === "close" && vO.car === "old" && vO.with === "alone", `the flavour comes from your car and who is with you (fast/close: ${vF.car}/${vF.with}; old/alone: ${vO.car}/${vO.with})`);
  check(runF.live.cast.pass === fast.squad[0].id && runO.live.cast.pass === "", "the passenger is the closest team-mate, or nobody");
  const sF = play(fast, "dld-1-car-park", []).setup.join(" "), sO = play(old, "dld-1-car-park", []).setup.join(" ");
  check(sF.includes("showroom") && sF.includes("two coffees") && sO.includes("tyre light") && sO.includes("Just you"), "the scene's own lines change with the flavour");
  // Nobody is hurt unless you push on; the worse choice is worse.
  const fitness = (c: CareerState) => c.matchFitness ?? 100;
  const stay = play(fast, "dld-1-car-park", ["stay"]), serv = play(fast, "dld-1-car-park", ["drive", "services"]);
  const push = play(fast, "dld-1-car-park", ["drive", "push"]), foot = play(fast, "dld-1-car-park", ["drive", "foot"]);
  check(fitness(stay.career) === fitness(fast) && fitness(serv.career) === fitness(fast), "taking a room or stopping at the services hurts nobody");
  check(fitness(foot.career) < fitness(push.career) && fitness(push.career) < fitness(fast), `pushing on hurts, putting your foot down hurts more (${fitness(push.career)} vs ${fitness(foot.career)})`);
  check(A.arcsOf(foot.career)[draft.id].done === "the-long-year" && A.arcsOf(push.career)[draft.id].done === "written-off", "the ending follows the choice");
  const pushOld = play(withMate(career(1), 60), "dld-1-car-park", ["drive", "push"]);
  check(pushOld.text.length > 0 && /tyre|wrist|barrier/.test(pushOld.text), "an old car's crash reads its own way");
  // A later beat quotes back what you said.
  const after = play(foot.career, "dld-2-after", ["sit"]);
  check(after.say.join(" ").includes("home by two"), `the passenger quotes what you said that night ("${after.say[0]?.slice(0, 60)}")`);
  const afterP = play(push.career, "dld-2-after", ["flowers"]);
  check(afterP.say.join(" ").includes("push on"), "a different answer, a different quote");
  // The bad outcome opens a door: seasons on, they ring.
  const years = play(after.career, "dld-3-years-on", ["go"]);
  check(years.say.join(" ").includes("every week") && years.say.join(" ").includes("under-tens"), "years on, the person comes back, and remembers what you did");
}

// ── 7. The spine lane ──
{
  let c = withMate(career(3), 60);
  const life = structuredClone(c.life!);
  life.arcs = {};
  for (const a of BOOK.ARCS.filter((x) => !x.spine).slice(0, 12)) life.arcs[a.id] = { at: 450, club: c.player.club, cast: {}, v: {}, k: {}, f: {}, s: {} };
  c = { ...c, season: 3, week: 1, life };
  const r = A.arcMoment(c, "after-match", { rng: mulberry32(1), facts: { lastLost: true } });
  check(!!A.arcsOf(r.career)[draft.id], "a spine story starts with 12 stories open and a story started this week");
  check(r.screens[0]?.arc === draft.id, "the spine beat is the first screen");
  check(SP.spineAct(r.career.life!) === 1 && A.arcsOf(r.career)[draft.id].v.how === "deadline", "the spine record has act 1, started on its deadline (its deadline flavour)");
  check((r.career.life!.pin ?? []).includes(c.squad[0].id), "its people are pinned");
}

// ── 8. The checker fails what it should ──
{
  const bad = (mut: (a: LifeArc) => void, what: string, want: RegExp) => {
    const a = structuredClone(draft) as LifeArc;
    mut(a);
    const p = [...R.storyRuleProblems([a]).map((x) => x.problem), ...SP.spineProblems(a)];
    check(p.some((x) => want.test(x)), `${what} fails (${p[0] ?? "nothing"})`);
  };
  bad((a) => { a.beats[2].event.talk!.nodes.y1.say!.push("{if told(never-said)}x{/if}"); }, "a told(...) nothing writes", /no reply in/);
  bad((a) => { a.beats[0].requires = ["divisionLevel<=2"]; }, "a spine story whose first beat waits on a big stage", /deadline flavour/);
  bad((a) => { delete a.beats[0].event.talk!.ends.push[0].harm; }, "a hurt with no harm mark", /no "harm"/);
  bad((a) => { const n = a.beats[0].event.talk!.nodes.c2; n.replies = n.replies!.filter((r) => r.id === "foot"); }, "a hurt with no safe way out at that point", /not because of a choice/);
  bad((a) => { const o = a.beats[0].event.talk!.ends.foot[0]; delete o.arc!.next; o.remember = []; }, "a bad ending that leads nowhere", /leads nowhere/);
}

console.log(fails ? `${fails} FAILED` : "lifeSpine: all held");
process.exit(fails ? 1 : 0);
