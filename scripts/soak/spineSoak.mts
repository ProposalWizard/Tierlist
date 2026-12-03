/**
 * THE SPINE SOAK (job W, rule 7, 28 Nov 2026). Engineering only: the spine has no story yet (Harry writes
 * it), so this plays six PLACEHOLDER spine stories (acts 1-5 and a finale, each one beat, cast from roles
 * that follow you) alongside the whole real book, through eight kinds of career over the full
 * CAREER_SEASONS, and checks the plumbing holds:
 *
 *   - every act starts, inside its floor and deadline, in order, at least SPINE_GAP_SEASONS apart unless
 *     its deadline forced it; the finale plays in the last seasons, whatever the career did;
 *   - side stories never block a spine start (12 open, the three-week gap, a big story open);
 *   - the spine's people are never forgotten by the 60-person cap (the forgotten-person run floods the
 *     people memory with 200 strangers every season);
 *   - the spine record stays under 0.4 KB and the life block under 50 KB.
 *
 * The careers: wonderkid (top flight at 18, call-up 19), late bloomer (League Two until 25), journeyman
 * (League One/Two, a new club every two seasons), injury (out for most of three seasons), one-club (never
 * moves), every summer (a new club every season), forced move (relegated and sold twice), forgotten
 * person (the people flood).
 *
 *   npx tsx scripts/soak/spineSoak.mts
 */
import { makeInitialCareer } from "../../lib/star/careerFlow";
import * as C from "../../lib/star/clubs";
import { mulberry32 } from "../../lib/star/season";
import type { CareerDivision, CareerState, StarPlayer } from "../../lib/star/types";
import type { LifeArc } from "../../lib/star/life/types";
import { arcMoment, arcsOf } from "../../lib/star/life/arcs";
import { autoBeat } from "../../lib/star/life/talk";
import { loadDraftArcs } from "../../lib/star/life/arcBook";
import { SPINE_BYTES_MAX, SPINE_GAP_SEASONS, seasonOf, spineOf, spineSeasons } from "../../lib/star/life/spine";
import { freshLife, tidy } from "../../lib/star/life/people";

const N = spineSeasons();
/** PLACEHOLDER acts: words for the soak only, no story. Floors and deadlines are an example shape. */
const ACTS: { act: number; floor: number; deadline: number; milestone: string[]; finale?: boolean; who: string }[] = [
  { act: 1, floor: 1, deadline: 3, milestone: ["clubApps>=10"], who: "pal" },
  { act: 2, floor: 3, deadline: 6, milestone: ["callUps>=1", "divisionLevel<=2"], who: "agent" },
  { act: 3, floor: 5, deadline: 9, milestone: ["divisionLevel<=1", "clubApps<=8"], who: "partner" },
  { act: 4, floor: 8, deadline: 13, milestone: ["europe", "seasonsAtClub>=6"], who: "brother" },
  { act: 5, floor: 11, deadline: 16, milestone: ["injured", "age>=31"], who: "pal" },
  { act: 6, floor: -2, deadline: -1, milestone: ["age>=34"], finale: true, who: "agent" },
];
const placeholder = (a: (typeof ACTS)[number]): LifeArc => ({
  id: `arc-soak-spine-act-${a.act}`, code: `zs${a.act}x`, title: `PLACEHOLDER act ${a.act}`, owner: "who", summary: "Soak placeholder.",
  size: "medium", start: { chance: 1, tier: "common", stage: "any" }, shape: { kind: "after-match" },
  spine: { act: a.act, floor: a.floor, deadline: a.deadline, milestone: a.milestone, finale: a.finale, draft: true },
  cast: [{ slot: "who", pick: a.who as "pal" }], vars: { how: "" }, clocks: [], promises: {},
  ends: [{ id: "done", title: "Done", text: "Done." }, { id: "other", title: "Other", text: "Other." }],
  beats: [{ id: `ss${a.act}-1`, title: `Act ${a.act}`, n: 1, hint: "…", event: {
    id: `arc-ss${a.act}-1`, title: `Act ${a.act}`, category: "life", place: "home:sofa", size: "medium", rarity: "rare", template: "talk-scene",
    trigger: { when: ["after-match", "arrive:training", "home:evening"] }, cast: [], setup: ["…"], choices: [], callbacks: [],
    talk: { start: "n1", nodes: { n1: { who: "who", say: ["…"], replies: [{ id: "a", label: "A", end: "a", told: "a" }, { id: "b", label: "B", end: "b", told: "b" }] } },
      ends: { a: [{ text: "…", effects: { fans: 1 }, spine: `act-${a.act}-a`, arc: { end: "done" } }], b: [{ text: "…", effects: { fans: -1 }, spine: `act-${a.act}-b`, arc: { end: "other" } }] } },
  } }],
});
loadDraftArcs(ACTS.map(placeholder));

const LEVELS: [CareerDivision, readonly string[]][] = [
  ["premier", C.PREMIER_LEAGUE_CLUBS], ["championship", C.CHAMPIONSHIP_CLUBS], ["league_one", C.LEAGUE_ONE_CLUBS],
  ["league_two", C.LEAGUE_TWO_CLUBS], ["national_league", C.NATIONAL_LEAGUE_CLUBS],
];
interface Kind { name: string; level: (s: number) => number; moves: (s: number) => boolean; injured?: (s: number, w: number) => boolean; callUp?: number; flood?: boolean }
const KINDS: Kind[] = [
  { name: "wonderkid", level: (s) => (s <= 1 ? 2 : 1), moves: (s) => s === 4 || s === 9, callUp: 3 },
  { name: "late bloomer", level: (s) => (s <= 9 ? 4 : s <= 11 ? 2 : 1), moves: (s) => s === 10 || s === 12, callUp: 13 },
  { name: "journeyman", level: (s) => (s % 4 < 2 ? 3 : 4), moves: (s) => s % 2 === 0 },
  { name: "injury", level: (s) => (s <= 5 ? 2 : s <= 9 ? 3 : 4), moves: (s) => s === 9, injured: (s) => s >= 6 && s <= 8 },
  { name: "one-club", level: () => 3, moves: () => false },
  { name: "every summer", level: (s) => 2 + (s % 3), moves: (s) => s > 1 },
  { name: "forced move", level: (s) => (s <= 4 ? 3 : s <= 8 ? 4 : 5), moves: (s) => s === 5 || s === 9 },
  { name: "forgotten person", level: () => 2, moves: (s) => s % 5 === 0, flood: true },
];

let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { fails++; console.log("FAIL", msg); } };
const rows: string[] = [];
for (const [k, kind] of KINDS.entries()) {
  const rng = mulberry32(5150 + k * 97);
  const [div0, clubs0] = LEVELS[kind.level(1) - 1];
  const player = { firstName: "Spine", lastName: `Soak${k}`, age: 16, skinTone: "light", club: clubs0[k % clubs0.length], clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
  let c: CareerState = makeInitialCareer(player, [...clubs0], div0);
  c = { ...c, life: freshLife(), girlfriend: { name: "Sam" } as unknown as CareerState["girlfriend"] };
  const history: NonNullable<CareerState["seasonHistory"]> = [];
  const pinnedSeen = new Set<string>();
  let spBytes = 0;
  for (let s = 1; s <= N; s++) {
    const lv = kind.level(s);
    let club = c.player.club;
    if (kind.moves(s) || LEVELS[lv - 1][0] !== c.division) { const list = LEVELS[lv - 1][1]; club = list[(s * 7 + k) % list.length]; }
    const moved = club !== c.player.club;
    c = { ...c, season: s, division: LEVELS[lv - 1][0], player: { ...c.player, age: 15 + s, club }, clubAppearances: moved ? 0 : c.clubAppearances,
      international: { ...(c.international ?? {}), callUps: kind.callUp && s >= kind.callUp ? s - kind.callUp + 1 : 0 } as CareerState["international"],
      europeanQualification: lv === 1 && s % 2 === 0 ? ("europa" as unknown as CareerState["europeanQualification"]) : null, seasonHistory: [...history] };
    if (kind.flood) {
      const life = structuredClone(c.life!);
      for (let i = 0; i < 200; i++) life.people[`fan:flood-${s}-${i}`] = { r: 0, b: 30 + (i % 40), g: 0, m: [["x", (s - 1) * 50, 2]], s: (s - 1) * 50 };
      tidy(life, c, (s - 1) * 50 + 1);
      c = { ...c, life };
    }
    for (let w = 1; w <= 46; w++) {
      const injured = kind.injured?.(s, w) ?? false;
      c = { ...c, week: w, energy: 70, weekActions: 3, clubAppearances: (c.clubAppearances ?? 0) + (injured ? 0 : 1), injury: injured ? { weeksRemaining: 5, note: "soak" } : null };
      const facts = { lastRating: 6 + rng() * 2, lastWon: rng() < 0.4, lastLost: rng() < 0.3, lastGoals: 0 };
      for (const m of (w === 46 ? ["after-match", "arrive:training", "home:evening", "season-end"] : ["after-match", "arrive:training", "home:evening"]) as ("after-match")[]) {
        const r = arcMoment(c, m, { rng, facts });
        c = r.career;
        for (const sc of r.screens) { const a = autoBeat(c, sc.arc, sc.beat, { rng, facts, pick: (n) => Math.floor(rng() * n) }); if (a) c = a.career; }
      }
      for (const id of c.life?.pin ?? []) pinnedSeen.add(id);
    }
    spBytes = Math.max(spBytes, JSON.stringify(c.life?.sp ?? "").length);
    history.push({ season: s, age: 15 + s, club: c.player.club, division: c.division ?? "premier", position: 10, teams: 24 } as NonNullable<CareerState["seasonHistory"]>[number]);
  }
  const rec = spineOf(c.life!);
  const acts = ACTS.map((a) => rec.acts.find((x) => x[0] === a.act));
  for (const [i, a] of ACTS.entries()) {
    const got = acts[i];
    check(!!got, `${kind.name}: act ${a.act} started`);
    if (!got) continue;
    check(got[2] >= seasonOf(a.floor) && got[2] <= seasonOf(a.deadline), `${kind.name}: act ${a.act} inside its floor ${seasonOf(a.floor)} and deadline ${seasonOf(a.deadline)} (season ${got[2]})`);
    const prev = acts[i - 1];
    if (prev && got[1] === "m") check(got[2] - prev[2] >= SPINE_GAP_SEASONS, `${kind.name}: act ${a.act} at least ${SPINE_GAP_SEASONS} seasons after act ${a.act - 1} (or forced by its deadline)`);
  }
  const fin = acts[acts.length - 1];
  check(!!fin && fin[2] >= N - 1, `${kind.name}: the finale plays in the last two seasons (${fin?.[2]} of ${N})`);
  for (const id of pinnedSeen) check(!!c.life!.people[id], `${kind.name}: spine person ${id} never forgotten`);
  check(spBytes <= SPINE_BYTES_MAX, `${kind.name}: spine record ${spBytes} bytes, under ${SPINE_BYTES_MAX}`);
  const lifeBytes = JSON.stringify(c.life).length;
  check(lifeBytes < 50_000, `${kind.name}: life block ${lifeBytes} bytes, under 50 KB`);
  const side = Object.keys(arcsOf(c)).filter((id) => !id.startsWith("arc-soak-spine")).length;
  rows.push(`${kind.name.padEnd(17)} acts at seasons ${acts.map((a) => (a ? `${a[2]}${a[1]}` : "--")).join(" ")}  side stories met ${side}  pinned ${pinnedSeen.size}  people ${Object.keys(c.life!.people).length}  spine ${spBytes} B  life ${lifeBytes} B`);
}
console.log(`SPINE SOAK: ${KINDS.length} careers x ${N} seasons, 6 placeholder acts (m = its milestone, d = its deadline)`);
for (const r of rows) console.log("  " + r);
console.log(fails ? `${fails} FAILED` : "spineSoak: all held");
process.exit(fails ? 1 : 0);
