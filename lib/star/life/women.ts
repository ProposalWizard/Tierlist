/**
 * WHO IN THE STORIES IS A WOMAN (job U, 28 Nov 2026). Pure (no three.js). Job M built the women in 3D
 * (lib/star/people/women*.ts); this says which story people she is, so every 3D picture casts her:
 * the story talks (talk3d.ts), the FaceTime (VideoCall, StoryPhone: talk3d "solo"), the story rooms
 * (world3d/storyPlaces/cast.ts) and the story cut scenes (storyCutscenes.ts sceneCtxFor).
 *
 * Read off the stories' own cast and names, no story text changed:
 *  - always a woman: your mum, your partner, your sister, the young fan (her names are all girls');
 *  - a pooled role (pool.ts): the person the career has, by her pool id (all six physios and all three
 *    local reporters are women today; the kit men, groundsmen and legends are men);
 *  - any other named role: by the first name people.ts gives her (FIRST_F, FIRST_KID): the canteen
 *    lady, the neighbour ("Mrs …"), the sponsor's rep. The coach, the referee and the broadsheet
 *    writer are named from the men's names, so they stay men.
 *  - a one-off ("a number you do not know"): never cast in 3D.
 *
 *   isWomanPerson(c, id)   is this story person a woman?
 *   herCast(c, id)         the cut-scene look flags for her (ActorLook: female, womanRole, age, personId)
 *   herLook(c, id)         her whole look (women.ts womanLook), for a scene that builds her itself
 */
import type { CareerState } from "../types";
import type { ActorLook } from "../cutscene/types";
import { personInfo, roleOf, FIRST_F, FIRST_KID } from "./people";
import { POOL } from "./pool";
import { womanLook, WOMAN_ROLES, type WomanRole, type WomanLookResult } from "../people/women";

/** Story roles that are always a woman. */
const ALWAYS = new Set(["mum", "partner", "sister", "kidfan"]);
/** Pool people who are women (pool.ts), by id. tests/star/storyWomen.mts fails on a pool person missing from both lists. */
export const POOL_WOMEN = new Set(["helen", "priya", "nadia", "fiona", "sunita", "beth", "jo", "claire", "amy"]);
/** Every other pool person is a man (listed so a new pool person has to be put in one list or the other). */
export const POOL_MEN = new Set([
  ...POOL.kitman.map((p) => p.id), ...POOL.groundsman.map((p) => p.id), ...POOL.legend.map((p) => p.id),
]);
const WOMEN_NAMES = new Set([...FIRST_F, ...FIRST_KID]);

export function isWomanPerson(c: CareerState, id: string | null | undefined): boolean {
  if (!id || id.startsWith("oneoff:") || id === "you") return false;
  const role = roleOf(id);
  if (role === "teammate" || role === "manager") return false;
  if (ALWAYS.has(role)) return true;
  const info = personInfo(c, id);
  if (!info) return false;
  if (info.pool) return POOL_WOMEN.has(info.pool.id);
  return WOMEN_NAMES.has(info.name.split(" ")[0]);
}

/** Her look's role (women.ts): her clothes and age range. The sponsor's rep dresses smart. */
export function herRole(lifeRole: string): WomanRole {
  if (lifeRole === "sponsor" || lifeRole === "agent" || lifeRole === "chairman") return "broadsheet";
  if (lifeRole === "tabloid") return "reporter";
  if (lifeRole in WOMAN_ROLES) return lifeRole as WomanRole;
  // a coach, a referee, a groundsman who is a woman: the club's polo
  return lifeRole === "coach" || lifeRole === "groundsman" || lifeRole === "kitman" || lifeRole === "referee" ? "physio" : "fan";
}

/** Her age: a pool person's own, else her role's range (women.ts, by her id). */
const ageOf = (c: CareerState, id: string): number | undefined => personInfo(c, id)?.pool?.age;

/** The cut-scene cast flags for her (casting.ts castAll reads them), or null for a man. */
export function herCast(c: CareerState, id: string | null | undefined): ActorLook | null {
  if (!id || !isWomanPerson(c, id)) return null;
  const age = ageOf(c, id);
  return { female: true, womanRole: herRole(roleOf(id)), personId: id, ...(age ? { age } : {}) };
}

/** Her whole look (the same as the cut scenes give her: same id, role, age and club). */
export function herLook(c: CareerState, id: string | null | undefined): WomanLookResult | null {
  if (!id || !isWomanPerson(c, id)) return null;
  return womanLook(id, herRole(roleOf(id)), { age: ageOf(c, id), club: c.player.club });
}
