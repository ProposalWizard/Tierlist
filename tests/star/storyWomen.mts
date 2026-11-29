/**
 * THE WOMEN IN THE STORIES (job U, 28 Nov 2026): every story woman is cast as a woman in 3D, every man stays a man.
 *  1. Every pool person is in life/women.ts POOL_WOMEN or POOL_MEN (a new one must be put in a list).
 *  2. Mum, partner, sister, the young fan, the canteen, the neighbour, the sponsor's rep, the physio and the local
 *     reporter are women in many careers; dad, brother, the kit man, groundsman, coach, referee, legend, broadsheet are men.
 *  3. A story talk, a FaceTime ("solo") and a story cut scene cast her with her look flags; casting.ts gives her a women.ts
 *     look (her body, never a man's preset), the same in the talk, the room and the cut scene.
 *  4. Nothing is left out for want of a body (NO_3D_BODY empty), and the physio room has her at the bed.
 *   npx tsx tests/star/storyWomen.mts
 */
const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: () => null, length: 0 } as Storage;

const { isWomanPerson, herCast, herLook, POOL_WOMEN, POOL_MEN } = await import("../../lib/star/life/women.ts");
const { POOL } = await import("../../lib/star/life/pool.ts");
const { ROLE_ID, personInfo } = await import("../../lib/star/life/people.ts");
const { talk3dFor, NO_3D_BODY } = await import("../../lib/star/life/talk3d.ts");
const { castAll } = await import("../../lib/star/cutscene/casting.ts");
const { storyScene } = await import("../../lib/star/cutscene/storyScenes.ts");
const { placePeople } = await import("../../lib/star/world3d/storyPlaces/cast.ts");
const { makeInitialCareer } = await import("../../lib/star/careerFlow.ts");
const { NATIONAL_LEAGUE_CLUBS } = await import("../../lib/star/clubs.ts");
import type { CareerState, StarPlayer } from "../../lib/star/types";

let fails = 0;
const ok = (c: unknown, what: string) => { if (!c) { fails++; console.log("FAIL", what); } };

// 1
for (const [role, list] of Object.entries(POOL)) for (const p of list) ok(POOL_WOMEN.has(p.id) !== POOL_MEN.has(p.id), `pool ${role} ${p.id} is in exactly one of POOL_WOMEN / POOL_MEN`);

// 2
const careers: CareerState[] = [];
for (let i = 0; i < 24; i++) {
  const player = { firstName: ["Sam", "Leo", "Jay", "Kai"][i % 4], lastName: `Carter${i}`, age: 18, skinTone: "light", club: NATIONAL_LEAGUE_CLUBS[i % NATIONAL_LEAGUE_CLUBS.length], clubBadge: null, position: "ST", nationality: "England", startYear: 2027 + i } as StarPlayer;
  careers.push(makeInitialCareer(player, [...NATIONAL_LEAGUE_CLUBS], "national_league"));
}
const WOMEN = ["mum", "partner", "sister", "kidfan", "canteen", "neighbour", "sponsor", "physio", "reporter"] as const;
const MEN = ["dad", "brother", "kitman", "groundsman", "coach", "referee", "legend", "broadsheet", "tabloid", "agent", "chairman", "pal", "rival"] as const;
for (const c of careers) {
  for (const r of WOMEN) ok(isWomanPerson(c, ROLE_ID[r]), `${c.player.lastName}: ${r} (${personInfo(c, ROLE_ID[r])?.name}) is a woman`);
  for (const r of MEN) ok(!isWomanPerson(c, ROLE_ID[r]), `${c.player.lastName}: ${r} (${personInfo(c, ROLE_ID[r])?.name}) is a man`);
  ok(!isWomanPerson(c, "oneoff:stranger") && !isWomanPerson(c, "you"), "a one-off and you are never cast as her");
}

// 3
const c = careers[0];
ok(NO_3D_BODY.size === 0, "NO_3D_BODY is empty: nobody is left out for want of a body");
const mumTalk = talk3dFor(c, ROLE_ID.mum, "home:sofa");
ok(!!mumTalk, "mum at home: a 3D talk (the director's lounge)");
const her = mumTalk?.script.cast.find((m) => m.id === ROLE_ID.mum);
ok(her?.look?.female && her.look.womanRole === "mum", "mum is cast with her look flags");
const looks = mumTalk ? castAll(mumTalk.script.cast, mumTalk.career) : null;
const L = looks?.get(ROLE_ID.mum)?.people as { woman?: string; preset?: string } | undefined;
ok(!!L?.woman && L.preset?.startsWith("woman-mum"), `mum's cast look is a woman's body (${L?.preset})`);
const want = herLook(c, ROLE_ID.mum)!;
ok(L && (L as { woman: string }).woman === want.woman && (L as unknown as { womanHair: string }).womanHair === want.womanHair, "the same mum in the talk and in the room (herLook)");
const call = talk3dFor(c, ROLE_ID.mum, "home:garden", "solo");
ok(call?.script.cast[0].look?.female, "mum on FaceTime is cast as a woman");
const canteen = talk3dFor(c, ROLE_ID.canteen, "compound:canteen");
ok(canteen?.script.set.location === "canteen" && canteen.script.cast.find((m) => m.id === ROLE_ID.canteen)?.look?.womanRole === "canteen", "the canteen lady talks in the 3D canteen as herself");
const dad = talk3dFor(c, ROLE_ID.dad, "training:pitch-2") ?? talk3dFor(c, ROLE_ID.dad, "home:garden", "solo");
ok(!dad?.script.cast.some((m) => m.look?.female), "dad is not cast as a woman");
// a story cut scene: mum at your front door
const door = storyScene("cs-doorstep", { otherRole: "family", otherLook: herCast(c, ROLE_ID.mum)! });
const dl = castAll(door.cast, undefined);
ok([...dl.values()].some((l) => (l.people as { woman?: string } | undefined)?.woman), "the doorstep cut scene casts mum as a woman");
// two women in one scene differ
const two = castAll([{ id: "a", role: "family", look: { female: true, womanRole: "mum", personId: "same" } }, { id: "b", role: "family", look: { female: true, womanRole: "mum", personId: "same" } }]);
const k = (x: unknown) => { const w = x as { woman: string; womanHair: string; clothColours: { top?: string }; hairId: string }; return `${w.woman}|${w.womanHair}|${w.clothColours.top}|${w.hairId}`; };
ok(k(two.get("a")!.people) !== k(two.get("b")!.people), "two women in one scene never look the same");

// 4
const room = placePeople(c, "physio-room");
ok(room.length === 1 && !!room[0].woman && room[0].spot === "bed" && !room[0].preset, `the physio room has her (${room[0]?.name}) at the bed, on her own body`);

console.log(fails ? `story women: ${fails} failed` : `story women OK: ${careers.length} careers, ${WOMEN.length} women's roles, ${MEN.length} men's, talks, calls, rooms and cut scenes`);
process.exit(fails ? 1 : 0);
