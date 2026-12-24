/**
 * THE STORY PLACES, THE BUILDS AND KARTING (job N, 28 Nov 2026). Pure checks, no screen:
 *  - every place: its spots stand clear of every solid and inside it, its seats name a seat the builder makes,
 *    every place word maps to a place, every role spot exists;
 *  - every story moment: its steps in order, its people cast, one line at most (job I: a cut scene is never a
 *    conversation);
 *  - the talk camera stays inside the room's box;
 *  - builds: an offer only once the story earned it, the money comes off, the unlock goes into life.ul (4
 *    bytes), an old save with no life block is refused cleanly, a free one is never offered;
 *  - karting: a clean line beats the squad's fastest, a wobbly one does not, everyone finishes.
 */
import { STORY_PLACES, STORY_PLACE_IDS, PLACE_WORDS, ROLE_SPOT, clearAt, storyPlaceFor } from "../../lib/star/world3d/storyPlaces/plan";
import { MOMENTS, momentProblems, talkShot } from "../../lib/star/world3d/storyStage";
import { BUILDS, buildIt, openOffers, earned, builtThings } from "../../lib/star/life/builds";
import { UNLOCK_BY_ID, unlocksOf } from "../../lib/star/life/unlocks";
import { startRace, stepRace, botSteer, resultOf } from "../../lib/star/karting/sim";
import { makeInitialCareer } from "../../lib/star/careerFlow";
import { NATIONAL_LEAGUE_CLUBS } from "../../lib/star/clubs";
import { freshLife } from "../../lib/star/life/people";
import type { CareerState } from "../../lib/star/types";

let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log("FAIL", m); } };

// ── places ──
const SEATS: Record<string, string[]> = { "physio-room": ["treatment-bed"], cafe: ["chair-0-e", "chair-0-w"], "hotel-room": ["bed-a", "bed-b"], "team-coach": ["row-3-w", "row-3-e", "row-8-e"], "legends-lounge": ["chair-0-w", "chair-0-e", "chair-1-w", "chair-1-e", "chair-2-w", "chair-2-e"] };
for (const id of STORY_PLACE_IDS) {
  const p = STORY_PLACES[id];
  ok(Object.keys(p.spots).length >= 2 && !!p.spots.you, `${id}: has a spot for you and one for him`);
  for (const [name, s] of Object.entries(p.spots)) {
    if (s.sit) { ok((SEATS[id] ?? []).includes(s.sit), `${id}.${name}: sits on ${s.sit}, a seat the place builds`); continue; }
    ok(clearAt(p, s.at, 0.28), `${id}.${name}: stands clear of the furniture (${s.at})`);
  }
  ok(clearAt(p, [p.you.x, p.you.z], 0.28), `${id}: you start clear`);
  for (const r of Object.values(ROLE_SPOT[id] ?? {})) ok(!!p.spots[r], `${id}: role spot ${r} exists`);
  // the talk camera: every shot between his first spot and yours stays inside the camera box
  const him = Object.entries(p.spots).find(([n]) => n !== "you")![1].at, you = p.spots.you.at;
  const box: [number, number, number, number] = p.indoor ? [-p.W2 + 0.22, p.W2 - 0.22, -p.D2 + 0.22, p.D2 - 0.22] : [-p.W2 + 0.5, p.W2 - 0.5, -p.D2 + 0.5, p.D2 - 0.5];
  for (const k of ["ots-him", "ots-you", "two", "wide", "close-him"] as const) {
    const s = talkShot(k, him, you, { box, ceil: p.indoor ? p.H - 0.12 : 30 });
    ok(s.cam[0] >= box[0] - 1e-6 && s.cam[0] <= box[1] + 1e-6 && s.cam[2] >= box[2] - 1e-6 && s.cam[2] <= box[3] + 1e-6, `${id} ${k}: camera inside the room (${s.cam.map((v) => v.toFixed(2))})`);
  }
}
for (const [w, id] of Object.entries(PLACE_WORDS)) ok(!!STORY_PLACES[id] && storyPlaceFor(w) === id, `place word ${w} → ${id}`);
ok(storyPlaceFor("home:sofa") === null, "a word this job did not build plays where it did before");

// ── moments ──
for (const m of MOMENTS) for (const p of momentProblems(m, Object.keys(STORY_PLACES[m.place].spots))) ok(false, p);

// ── builds ──
const base = (): CareerState => ({ ...makeInitialCareer({ firstName: "Sam", lastName: "Reed", position: "ST", club: NATIONAL_LEAGUE_CLUBS[0], nationality: "England", age: 19 } as never, [...NATIONAL_LEAGUE_CLUBS], "national"), life: freshLife() } as CareerState);
for (const b of BUILDS) ok(UNLOCK_BY_ID.has(b.id), `${b.id}: in the unlocks registry`);
{
  let c = base();
  c = { ...c, money: 2_000_000 };
  ok(openOffers(c).length === 0, "no story played: nothing offered");
  ok(!buildIt(c, "kart-track").ok, "not offered: cannot buy");
  // the team day played (a packed story keeps the beats it played)
  c = { ...c, life: { ...c.life!, arcs: { "arc-the-karting": { at: 1, club: "Rovers", cast: {}, v: {}, k: {}, f: { "kar-1": [3] }, s: {} } } } };
  ok(earned(c, BUILDS[0]) && openOffers(c).some((b) => b.id === "kart-track"), "after the team day the track is offered");
  const poor = { ...c, money: 900_000 };
  const r0 = buildIt(poor, "kart-track");
  ok(!r0.ok && r0.why === "money" && r0.short === 100_000, "short of money: refused, says how much");
  const r = buildIt(c, "kart-track");
  ok(r.ok && r.career.money === 1_000_000 && unlocksOf(r.career.life).has("kart-track"), "bought: £1,000,000 off, the track is yours");
  ok(r.ok && (r.career.life!.ul ?? "").length <= 4, `the save grows 4 bytes at most (${r.ok ? r.career.life!.ul : ""})`);
  ok(r.ok && !openOffers(r.career).some((b) => b.id === "kart-track") && builtThings(r.career).some((b) => b.id === "kart-track"), "built: not offered again, in your built things");
  ok(c.money === 2_000_000 && !unlocksOf(c.life).has("kart-track"), "the old career is untouched");
  const r2 = r.ok ? buildIt(r.career, "kart-track") : null;
  ok(!!r2 && !r2.ok && r2.why === "built", "cannot build it twice");
  ok(!buildIt({ ...c, life: undefined } as CareerState, "kart-track").ok, "an old save with no life block is refused cleanly");
  // the free corner is given by the story, never offered
  const den = { ...c, life: { ...c.life!, arcs: { "arc-hundred-balls": { at: 1, club: "Rovers", cast: {}, v: {}, k: {}, f: {}, s: {}, done: "took-the-bag" } } } };
  ok(!openOffers(den).some((b) => b.id === "hundred-balls-corner"), "the kit man's corner is given, never sold");
}

// ── karting ──
const drivers = () => [
  { id: "you", name: "You", colour: "#d8322c", helmet: "#fff", you: true, skill: 1 },
  { id: "m", name: "Mate", colour: "#2f7dd1", helmet: "#fff", skill: 0.93 },
  { id: "a", name: "A", colour: "#3fa34d", helmet: "#fff", skill: 0.8 },
  { id: "b", name: "B", colour: "#f6c453", helmet: "#fff", skill: 0.76 },
  { id: "c", name: "C", colour: "#8e44ad", helmet: "#fff", skill: 0.72 },
];
const race = (skill: number, seed: number) => { const R = startRace(drivers(), { laps: 3, seed }); let n = 0; while (R.phase !== "done" && n < 40000) { stepRace(R, 1 / 60, botSteer(R, skill)); n++; } return { R, r: resultOf(R) }; };
let cleanWins = 0, wobblyWins = 0;
for (const seed of [3, 4, 5, 6, 7]) {
  const a = race(1, seed), b = race(0.5, seed);
  ok(a.R.phase === "done" && b.R.phase === "done", `seed ${seed}: the race ends`);
  if (a.r.won) cleanWins++;
  if (b.r.won) wobblyWins++;
  ok(a.r.time > 40 && a.r.time < 120, `seed ${seed}: three laps take ${a.r.time.toFixed(1)} s`);
}
ok(cleanWins >= 3, `a clean line beats the squad's fastest most times (${cleanWins}/5)`);
ok(wobblyWins <= 1, `a wobbly line rarely wins (${wobblyWins}/5)`);

console.log(fails ? `${fails} FAILED` : "storyPlaces: all good");
process.exit(fails ? 1 : 0);
