/**
 * STORY SHAPES (job L, 28 Nov 2026): each shape's engine path, played on a real career.
 *  1. Every story has a shape; none covers more than about a third; the checker's shape rules fail bad ones.
 *  2. Phone: the first beat rings. Answer = the talk. "back-worse": let it ring once, it rings again
 *     2-4 weeks on, colder (bond down, a let-it-ring memory, the talk starts cold); twice = gone.
 *     "gone": let it ring once, the story ends the let-it-ring way (a turn-down).
 *  3. Earned: the gated beat waits on known + bond; it opens once both hold; never earned in time,
 *     its else plays and the story ends the quiet way.
 *  4. The new words: <slot>.known, <slot>.memories, kept(id), broke(id).
 *
 *   npx tsx tests/star/lifeShapes.mts   (V=1 for every check)
 */
const A = await import("../../lib/star/life/arcs.ts");
const T = await import("../../lib/star/life/talk.ts");
const S = await import("../../lib/star/life/shapes.ts");
const BOOK = await import("../../lib/star/life/arcBook.ts");
const { holds, parseCond } = await import("../../lib/star/life/cond.ts");
const { ctxFor, factsOf } = await import("../../lib/star/life/facts.ts");
const { lifeWeek, freshLife } = await import("../../lib/star/life/people.ts");
const { makeInitialCareer } = await import("../../lib/star/careerFlow.ts");
const { PREMIER_LEAGUE_CLUBS } = await import("../../lib/star/clubs.ts");
const { mulberry32 } = await import("../../lib/star/season.ts");
import type { CareerState, StarPlayer } from "../../lib/star/types";
import type { LifeArc } from "../../lib/star/life/types";

let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { fails++; console.log("FAIL", msg); } else if (process.env.V) console.log("ok  ", msg); };
function career(): CareerState {
  const player = { firstName: "Sam", lastName: "Carter", age: 24, skinTone: "light", club: "Sunderland", clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
  const c = makeInitialCareer(player, [...PREMIER_LEAGUE_CLUBS], "premier");
  return { ...c, season: 3, week: 10, energy: 80, weekActions: 3, money: 50_000 };
}
const rng = mulberry32(7);

// ── 1. The book ──
{
  const rep = S.shapeReport(BOOK.ALL_ARCS);
  check(rep.none === 0, `every story has a shape (${rep.none} without)`);
  for (const [k, n] of rep.counts) check(n <= S.SHAPE_SHARE_MAX * rep.total, `"${k}" is ${n} of ${rep.total}, at most about a third`);
  check(S.SHAPES.every((s) => (rep.counts.get(s.kind) ?? 0) > 0), "every shape is used by some story");
  check(rep.yearsLong >= 15, `at least 15 earned, years-long moments (${rep.yearsLong})`);
  check(BOOK.ALL_ARCS.every((a) => S.shapeProblems(a).length === 0), `no story breaks its shape's rule (${BOOK.ALL_ARCS.flatMap((a) => S.shapeProblems(a)).slice(0, 3).join(" | ")})`);
  // The checker fails bad shapes.
  const any = BOOK.ALL_ARCS[1];
  const bad = (sh: unknown) => S.shapeProblems({ ...any, shape: sh } as LifeArc).length > 0;
  check(bad(undefined), "no shape fails");
  check(bad({ kind: "phone" }), "a phone story that does not say what letting it ring does fails");
  check(bad({ kind: "earned", gate: { beat: any.beats[1].id, needs: ["roll<0.5"], waitSeasons: 2, else: { text: "x", arc: { end: any.ends[0].id } } } }), "a gate that reads no person fails");
  check(bad({ kind: "earned", gate: { beat: any.beats[1].id, needs: [`${any.owner}.known>=1`, `${any.owner}.bond>=50`], waitSeasons: 2, else: { text: "x", npc: [{ slot: any.owner, bond: -1 }], arc: { end: any.ends[0].id } } } }), "an earned moment under two seasons fails");
  check(bad({ kind: "mid-scene", from: 0.5 }) === !any.beats[0].cutscene, "a mid-scene story with no opening cut scene fails");
}

// ── 2. Phone ──
const ringOnce = (c: CareerState, id: string, ans: "answer" | "ignore") => {
  const arc = BOOK.arcById(id)!;
  const m = A.arcMoment(c, arc.beats[0].event.trigger.when[0], { rng, force: id });
  const run = A.arcsOf(m.career)[id];
  const beat = arc.beats[0];
  const o = A.openBeat(m.career, id, beat.id)!;
  return { arc, run, o, r: T.ringAnswer(o.career, o.live, ans, { rng }) };
};
{
  const ID = "arc-brothers-trial";
  const c = career();
  const { o, r: ans } = ringOnce(c, ID, "answer");
  check(o.live.stage === "ring", "a phone story's first beat rings");
  check(!!ans.live && ans.live.stage !== "ring" && ans.live.mood === 0, "answering opens the talk");
  const { arc, r } = ringOnce(c, ID, "ignore");
  check(!!r.missed && !r.ended, "back-worse: let it ring once and it is a missed call");
  const run = A.arcsOf(r.career)[ID];
  const brother = run.cast[S.callerSlot(arc, arc.beats[0])];
  const due = run.s[arc.beats[0].id];
  check(run.rg === 1 && due - lifeWeek(r.career) >= 2 && due - lifeWeek(r.career) <= 4, `it rings again 2-4 weeks on (${due - lifeWeek(r.career)})`);
  check(r.career.life!.people[brother].m.some(([t]) => t === S.RING_TAG), "he remembers you let it ring");
  check(r.career.life!.people[brother].b < (o.career.life!.people[brother]?.b ?? 99), "his bond is down");
  const later = { ...r.career, week: r.career.week + 5 } as CareerState;
  const m = A.arcMoment(later, "home:evening", { rng });
  check(m.screens.some((x) => x.arc === ID), "the story rings again when it is due");
  const o2 = A.openBeat(m.career, ID, arc.beats[0].id)!;
  check(o2.live.stage === "ring", "it rings again");
  const a2 = T.ringAnswer(o2.career, o2.live, "answer", { rng });
  check(a2.live?.mood === -1 && /ring/.test(a2.live?.note ?? ""), "picking up the second time, the talk starts cold");
  const g2 = T.ringAnswer(o2.career, o2.live, "ignore", { rng });
  check(A.arcsOf(g2.ended?.career ?? o2.career)[ID]?.done === S.LET_IT_RING.id, "let it ring twice and it is gone");
}
{
  const ID = "arc-deadline-day";
  const { r } = ringOnce(career(), ID, "ignore");
  check(!!r.ended && A.arcsOf(r.ended.career)[ID]?.done === S.LET_IT_RING.id, "gone: let it ring once and the story ends the let-it-ring way");
  check(r.ended!.career.life!.people[A.arcsOf(r.ended!.career)[ID].cast.agent ?? ""]?.m.some(([t]) => t === "turned-me-down") ?? false, "it counts as a turn-down (snubs.ts)");
}

// ── 3. Earned ──
{
  const ID = "arc-the-crumble";
  const arc = BOOK.arcById(ID)!;
  const g = arc.shape!.gate!;
  let c = career();
  c = A.arcMoment(c, "arrive:training", { rng, force: ID }).career;
  const run = A.arcsOf(c)[ID];
  check(!!run, "the earned story started");
  const kid = run.cast.canteen;
  const gateBeat = BOOK.beatOf(arc, g.beat)!;
  // Play the first beat, and mark the beat before the gated one as played now, so the gated beat is due.
  const a = T.autoBeat(c, ID, arc.beats[0].id, { rng, pick: () => 0 });
  c = a!.career;
  { const life = structuredClone(c.life!); const r = life.arcs![ID]; delete r.done; r.f[gateBeat.after!.beat!] = [lifeWeek(c)]; c = { ...c, life }; }
  const from = A.beatFrom(arc, A.arcsOf(c)[ID], gateBeat)!;
  check(from !== null && from > 0, `the gated beat has a due week (${from})`);
  const at = (weeks: number, bond: number) => {
    const life = structuredClone(c.life!);
    life.people[kid].b = bond;
    const w = from + weeks;
    return { ...c, life, season: Math.floor((w - 1) / 50) + 1, week: ((w - 1) % 50) + 1 } as CareerState;
  };
  const opens = (x: CareerState) => A.beatOpen(x, arc, A.arcsOf(x)[ID], gateBeat, null);
  const known = (x: CareerState) => holds(`canteen.known>=2`, ctxFor(x, x.life!, A.arcsOf(x)[ID].cast, factsOf(x)));
  check(!opens(at(0, 90)) || known(at(0, 90)), "the big beat waits until you have known him two seasons");
  const late = at(60, 90);
  check(known(late) && opens(late), "known two seasons and a real bond: the big beat opens");
  check(!opens(at(60, 10)), "known long enough but no bond: it stays shut");
  const never = at(g.waitSeasons * 50 + 1, 10);
  const m = A.arcMoment(never, "arrive:training", { rng });
  const r2 = A.arcsOf(m.career)[ID];
  check(r2?.done === g.else.arc!.end && m.notices.some((n) => n.title === "It never got that far"), `never earned in time: the else plays and it ends "${g.else.arc!.end}"`);
}

// ── 4. The words ──
{
  for (const w of ["kitman.known>=3", "kitman.memories>=2", "kept(p-thursday)", "!broke(p-her-trial)"]) check(typeof parseCond(w) !== "string", `"${w}" parses`);
  const c = career();
  const life = structuredClone(c.life ?? freshLife());
  life.promises = [{ id: "p-x", arc: "a", to: "b", text: "", made: 1, due: -1, st: "kept" }, { id: "p-y", arc: "a", to: "b", text: "", made: 1, due: -1, st: "broken" }];
  const ctx = ctxFor(c, life, {}, factsOf(c));
  check(holds("kept(p-x)", ctx) && !holds("broke(p-x)", ctx) && holds("broke(p-y)", ctx) && !holds("kept(p-z)", ctx), "kept() and broke() read life.promises");
}

console.log(fails ? `${fails} FAILED` : "story shapes: all held");
if (fails) process.exit(1);
