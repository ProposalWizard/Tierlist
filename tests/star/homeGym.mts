/**
 * HOME GYMS BY HOUSE LEVEL (lib/star/gym/homeGym.ts). Each house level has its gym: 2, 2, 4, 6, 9, 13
 * exercises, each level holding every exercise of the one below, all of them the club gym's own games.
 *  - the room: every machine of the level, its stand spot and the way in fit inside its walls, with room
 *    to walk; a mirror on the villa and the estate only; the sauna door on the estate only;
 *  - the save: an exercise at home is the club gym's own numbers (career.gym): a machine done at the club
 *    is done at home too (and the other way), the visit's ring of three is shared, the gap's cap is shared;
 *  - the effect flag: on, exactly as the club gym;
 *  - the clock: a home exercise costs its minutes (life/houseActs.ts GYM_MINS), never past time to leave;
 *    the club gym's exercise costs none;
 *  - back routes: Training → Training, the house → the house, the compound → the compound.
 */
import { makeInitialCareer } from "../../lib/star/careerFlow";
import { PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";
import { HOME_GYMS, MACHINE_FOOT, homeGymKinds, homeGymOf, homeGymStart, homeGymExercise, gymBack } from "../../lib/star/gym/homeGym";
import { gymExercise, gymOf, GYM_CAREER_EFFECT } from "../../lib/star/gym/progress";
import { GYM_GAME_KINDS } from "../../lib/star/gym/games";
import { GYM_MINS } from "../../lib/star/life/houseActs";
import { absOf, clockOf, leaveAt, passTime } from "../../lib/star/life/clock";
import { HOME_TIERS } from "../../lib/star/home3d/homes";
import type { CareerState, StarPlayer } from "../../lib/star/types";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

// ── which exercises each level has ──
const COUNTS = { starter: 3, flat: 3, penthouse: 5, house: 7, villa: 9, estate: 13 } as const;
let prev: string[] = [];
for (const t of HOME_TIERS) {
  const k = homeGymKinds(t);
  check(k.length === COUNTS[t], `${t}: ${COUNTS[t]} exercises (${k.length})`);
  check(new Set(k).size === k.length, `${t}: no exercise twice`);
  check(prev.every((x) => k.includes(x as never)), `${t}: holds every exercise of the level below`);
  check(k.every((x) => GYM_GAME_KINDS.includes(x)), `${t}: only the club gym's own games`);
  prev = k;
}
check(homeGymKinds("estate").length === GYM_GAME_KINDS.length, "the estate has every exercise the club gym has");
check(homeGymKinds("starter").join() === "pushup,plank,mobility", "the starter's corner: push-ups, the plank and the mobility flow");
// every level can close the week's ring (three exercises, two kinds of training)
{
  const { STAT_OF, RING_SIZE, RING_STATS } = await import("../../lib/star/gym/progress");
  for (const t of HOME_TIERS) {
    const k = homeGymKinds(t);
    const kinds = new Set(k.map((x) => STAT_OF[x])).size;
    check(k.length >= RING_SIZE && kinds >= RING_STATS, `${t}: the ring can be closed at home (${kinds} kinds)`);
  }
}
check(["bench", "treadmill"].every((k) => homeGymKinds("penthouse").includes(k as never)), "the penthouse: a bench and cardio");
check(["squat", "pullup"].every((k) => homeGymKinds("house").includes(k as never)), "the house's garage: the rack and the pull-up bar");

// ── each room fits its machines ──
const WALK = 0.05; // kit may stand by a wall (the club gym's rack and pull-up bar do); each footprint already holds its stand spot and a body's room
for (const t of HOME_TIERS) {
  const p = homeGymOf(t);
  const [x0, x1, z0, z1] = p.box;
  check(x1 - x0 >= 3.5 && z1 - z0 >= 3, `${t}: the room is at least 3.5 × 3 m (${(x1 - x0).toFixed(1)} × ${(z1 - z0).toFixed(1)})`);
  for (const k of p.kinds) {
    const [a, b, c, d] = MACHINE_FOOT[k];
    check(a >= x0 + WALK && b <= x1 - WALK && c >= z0 + WALK && d <= z1 - 0.2, `${t}: the ${k} kit and its spot fit inside the walls`);
  }
  const s = homeGymStart(t);
  check(s.x > x0 + 0.5 && s.x < x1 - 0.5 && s.z > z0 && s.z < z1 - 0.4, `${t}: you walk in just inside the door`);
  check(p.doorX - 0.62 > x0 && p.doorX + 0.62 < x1, `${t}: the doorway is in the south wall`);
  // the way in is clear: the start spot is in no machine's footprint
  check(p.kinds.every((k) => { const [a, b, c, d] = MACHINE_FOOT[k]; return !(s.x > a && s.x < b && s.z > c && s.z < d); }), `${t}: nothing stands in the doorway`);
  if (p.rack) check(p.rack[0] >= z0 + 0.3 && p.rack[1] <= z1 - 0.8, `${t}: the dumbbell rack fits the west wall`);
}
// the rooms grow with the house
const area = (t: (typeof HOME_TIERS)[number]) => { const [a, b, c, d] = homeGymOf(t).box; return (b - a) * (d - c); };
for (let i = 1; i < HOME_TIERS.length; i++) check(area(HOME_TIERS[i]) >= area(HOME_TIERS[i - 1]), `${HOME_TIERS[i]}'s gym is no smaller than ${HOME_TIERS[i - 1]}'s`);
check(HOME_TIERS.filter((t) => HOME_GYMS[t].mirror).join() === "villa,estate", "a mirror wall on the villa and the estate only");
check(HOME_TIERS.filter((t) => HOME_GYMS[t].sauna).join() === "estate", "a sauna door on the estate only");

// ── the save: the club gym's own numbers ──
const player = { firstName: "Test", lastName: "Player", age: 24, skinTone: "medium", club: "Arsenal", clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as unknown as CareerState["player"] as StarPlayer;
const base: CareerState = { ...makeInitialCareer(player, [...PREMIER_LEAGUE_CLUBS], "premier"), energy: 60 };
check(GYM_CAREER_EFFECT === "mix", "the gym effect is on (as the club gym)");
{
  // the same machine at the club then at home: done for this gap
  const club = gymExercise(base, { kind: "pushup", quality: 1 });
  check(club.out.gained > 0, "push-ups at the club count");
  const home = homeGymExercise(club.career, { kind: "pushup", quality: 1 });
  check(home.out.gained === 0 && home.out.why === "machineDone", `push-ups at home after the club: already done this gap (${home.out.why})`);
  // and the other way round
  const h1 = homeGymExercise(base, { kind: "plank", quality: 1 });
  const c1 = gymExercise(h1.career, { kind: "plank", quality: 1 });
  check(h1.out.gained > 0 && c1.out.why === "machineDone", "the plank at home, then at the club: already done");
  // one ring of three across both gyms
  const a = homeGymExercise(base, { kind: "pushup", quality: 1 });
  const b = gymExercise(a.career, { kind: "treadmill", quality: 1 });
  const c = homeGymExercise(b.career, { kind: "plank", quality: 1 });
  check(c.out.ringClosed, "two at home and one at the club close the one ring");
  const d = homeGymExercise(c.career, { kind: "bench", quality: 1 });
  check(d.out.gained === 0 && !!d.out.why, `a fourth exercise after the ring: nothing (${d.out.why})`);
  // the home gym saves to career.gym, the same field
  check(gymOf(c.career).ring?.done && Object.keys(gymOf(c.career).ring!.done).length === 3, "the ring's three are in career.gym");
  // the visit is one thing of the week; no energy and no trained skill moves (the gain is read at match time)
  check(c.career.energy === base.energy && (base.weekActions ?? 3) - (c.career.weekActions ?? 3) === 1 && c.career.skills?.power === base.skills?.power && c.career.skills?.pace === base.skills?.pace,
    "one of the week's things, no energy, no change to the trained skills");
}

// ── the clock ──
{
  const t0 = absOf(clockOf(base));
  const h = homeGymExercise(base, { kind: "treadmill", quality: 1 });
  check(absOf(clockOf(h.career)) - t0 === GYM_MINS.treadmill && h.mins === GYM_MINS.treadmill, `a home run costs ${GYM_MINS.treadmill} minutes (${h.mins})`);
  check(/minutes later/.test(h.sub) && h.out.words.includes(h.sub), `its card says so ("${h.out.words}")`);
  const club = gymExercise(base, { kind: "treadmill", quality: 1 });
  check(absOf(clockOf(club.career)) === t0, "the club gym costs no clock minutes");
  for (const k of GYM_GAME_KINDS) check((GYM_MINS[k] ?? 0) >= 10 && (GYM_MINS[k] ?? 0) <= 30, `${k}: 10 to 30 minutes`);
  // never past time to leave for a match
  const late = passTime(base, leaveAt(base) - t0 - 5);
  const lh = homeGymExercise(late, { kind: "bench", quality: 1 });
  check(absOf(clockOf(lh.career)) <= leaveAt(base) && lh.mins <= 5, `five minutes before time to leave: the set stops the clock there (${lh.mins})`);
  const at = homeGymExercise(lh.career, { kind: "squat", quality: 1 });
  check(at.mins === 0 && /time to leave/.test(at.sub), `at time to leave: no minutes pass ("${at.sub}")`);
}

// ── back routes ──
check(gymBack("training").to === "skills" && gymBack("training").label === "Training", "from Training: back to Training");
check(gymBack("home").to === "home-3d" && gymBack("home").label === "House", "from the house: back to the house");
check(gymBack("compound").to === "compound" && gymBack("compound").label === "Compound", "from the compound: back to the compound door");

// the house's gym keeps the house's own memory: its Back still says Garden after the gym, and it opens in the room you left
{
  const { keepsHouseFromGarden, setGymReturnRoom, takeGymReturnRoom } = await import("../../lib/star/home3d/houseBack");
  check(keepsHouseFromGarden("gym-3d"), "the house's gym keeps 'came in from the garden'");
  setGymReturnRoom("gym");
  check(takeGymReturnRoom() === "gym" && takeGymReturnRoom() === null, "the room you left for the gym: given back once");
}

// THE ARRIVAL SHOTS (sweep fix, 28 Nov 2026: the club gym opened inside the kit, a bench and your hand close up).
// Every gym opens on a held shot from inside its room, under its ceiling, a few metres from you, looking at you.
{
  const fs = await import("node:fs");
  const { clubGymIntro, CLUB_GYM_START, homeGymIntro } = await import("../../lib/star/gym/homeGym");
  const { roomPreset } = await import("../../lib/star/home3d/homes");
  const place = fs.readFileSync(new URL("../../lib/star/world3d/gymPlace.ts", import.meta.url), "utf8");
  const scene = fs.readFileSync(new URL("../../lib/star/world3d/testScene.ts", import.meta.url), "utf8");
  // the club gym's numbers (gymPlace.ts GYM: x ±5, z ±4, 3.2 m) and where you stand there
  check(/W2: 5, D2: 4, H: 3\.2/.test(place) && /\{ x: -0\.2, z: D2 - 0\.55, yaw: Math\.PI \}/.test(place) && CLUB_GYM_START.x === -0.2 && CLUB_GYM_START.z === 4 - 0.55, "the club gym's start is gymPlace's");
  check(/clubGymIntro\(\)/.test(scene), "the club gym opens on its arrival shot (testScene.ts)");
  const shots: [string, ReturnType<typeof clubGymIntro>, [number, number, number, number], number, { x: number; z: number }][] = [
    ["club", clubGymIntro(), [-4.8, 4.8, -3.8, 3.85], 3.05, CLUB_GYM_START],
    ...HOME_TIERS.map((t) => { const b = homeGymOf(t).box; return [t, homeGymIntro(t, roomPreset(t).h), [b[0] + 0.2, b[1] - 0.2, b[2] + 0.2, b[3] - 0.15], roomPreset(t).h - 0.15, homeGymStart(t)] as [string, ReturnType<typeof clubGymIntro>, [number, number, number, number], number, { x: number; z: number }]; }),
  ];
  for (const [name, sh, [x0, x1, z0, z1], ceil, you] of shots) {
    const [cx, cy, cz] = sh.cam;
    check(cx >= x0 && cx <= x1 && cz >= z0 && cz <= z1 && cy < ceil, `${name} gym: the arrival camera is inside the room (${sh.cam.map((v) => v.toFixed(2))})`);
    const d = Math.hypot(cx - you.x, cz - you.z);
    check(d >= 1.8, `${name} gym: the camera stands ${d.toFixed(1)} m from you (never on top of you)`);
    // looking at you: the look point within 1.5 m of where you stand
    check(Math.hypot(sh.look[0] - you.x, sh.look[2] - you.z) < 1.5, `${name} gym: it looks at you`);
  }
}

if (problems.length) {
  console.error(`homeGym: ${problems.length} problem(s)\n - ${problems.join("\n - ")}`);
  process.exit(1);
}
console.log("homeGym: 3/3/5/7/9/13 exercises by house level, the ring closable at every level, every machine inside its room, the club gym's own numbers and limits, the effect as the club, home minutes on the clock, back routes — all OK");
