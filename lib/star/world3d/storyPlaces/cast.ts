/**
 * WHO IS IN A STORY PLACE (job N, 28 Nov 2026): a career + a place → the options ./scene.ts runs with: your
 * kit and name, the people at their spots (their names from the career, the kit man in the "Kit Man"
 * preset's tracksuit, the steward in hi-vis), what the career has built (unlocks). Pure: no three.js.
 * Used by the test page's panel (components/star/life/StoryWorldPanel.tsx) and by a story talk held in its
 * place (components/star/life/LivePlace3D.tsx, area kind "story").
 */
import type { CareerState } from "../../types";
import { personInfo, roleOf, ROLE_ID } from "../../life/people";
import { unlocksOf } from "../../life/unlocks";
import { kitsOf } from "../../kits";
import { NO_3D_BODY } from "../../life/talk3d";
import { herLook } from "../../life/women";
import { castKids } from "../../people/kids";
import { spotFor, type StoryPlaceId, type PlaceTime } from "./plan";
import type { PlacePerson, StoryPlaceOptions } from "./scene";

/** Roles that are club staff (the tracksuit) and roles that are people from outside football (their own clothes). */
const STAFF = new Set(["kitman", "physio", "coach", "groundsman", "canteen", "chairman", "manager", "legend", "referee"]);
const OUTSIDE = new Set(["dad", "mum", "brother", "sister", "partner", "pal", "fan", "kidfan", "neighbour", "reporter", "tabloid", "broadsheet", "agent", "sponsor"]);
const PRESET: Record<string, string> = { kitman: "trk-kit-man", physio: "trk-physio" };
const TITLE: Record<string, string> = { kitman: "Kit man", physio: "Physio", coach: "Coach", groundsman: "Groundsman", legend: "Club legend", pal: "Your pal", fan: "A fan", referee: "Referee" };

/** One person from a story id (a role's id or a team-mate's), at his role's spot in the place. */
export function personFor(c: CareerState, place: StoryPlaceId, id: string, i = 0, lines?: string[]): PlacePerson {
  const role = roleOf(id);
  const info = personInfo(c, id);
  return {
    id, name: info?.short ?? "Him", title: TITLE[role] ?? (role === "teammate" ? "Team-mate" : role),
    role: STAFF.has(role) ? "staff" : OUTSIDE.has(role) ? "fan" : "player",
    spot: spotFor(place, role === "teammate" ? undefined : role, i), preset: PRESET[role], lines,
    // a woman (job U): built as herself on her own body (./scene.ts), never a man's preset
    ...((): Partial<PlacePerson> => { const w = herLook(c, id); return w ? { woman: w, preset: undefined } : {}; })(),
  };
}

/** The town's kids on the cage pitch (3 Dec 2026): two, a seeded mix of a boy, a teen lad and a girl
 *  (lib/star/people/kids.ts), each on their own young body, the same two for one career. */
function cageKids(c: CareerState): PlacePerson[] {
  const seed = `${c.player?.firstName ?? ""}${c.player?.lastName ?? "you"}`;
  const spots = ["centre", "goalmouth"], lines = [["Is that really your name on the plaque?"], ["We're here every night. Every single night."]];
  return castKids(spots.map((_, i) => `cage-kid-${seed}-${i}`), { club: c.player?.club }).map((kid, i) => ({
    id: `cage-kid-${i}`, name: "Kid", title: "Local kid", role: "fan", spot: spots[i], lines: lines[i], kid,
  }));
}

/** The people a place has when no story names them: the place's own (the kit man in his kit room …). A role
 *  with no 3D body (job H's NO_3D_BODY, empty since job U: the physio, mum, a partner are women in 3D now) is
 *  left out, as in a story talk: never a woman drawn as a man (review problem 8). */
export function placePeople(c: CareerState, place: StoryPlaceId, cast?: Record<string, string>): PlacePerson[] {
  return placePeopleAll(c, place, cast).filter((p) => !NO_3D_BODY.has(roleOf(p.id)));
}
function placePeopleAll(c: CareerState, place: StoryPlaceId, cast?: Record<string, string>): PlacePerson[] {
  const role = (r: keyof typeof ROLE_ID) => cast?.[r] ?? ROLE_ID[r];
  const mate = (i: number) => c.squad[i] ?? null;
  const at = (p: PlacePerson, spot: string, more: Partial<PlacePerson> = {}): PlacePerson => ({ ...p, spot, ...more });
  switch (place) {
    case "kit-room": return [at(personFor(c, place, role("kitman")), "hook", { lines: ["Boots on the rack, not the floor.", "Kettle's on if you want one."] })];
    case "physio-room": return [at(personFor(c, place, role("physio")), "bed", { lines: ["Up on the bed. Let's have a look.", "Ice after. Ten minutes, not five."] })];
    case "cafe": return [at(personFor(c, place, role("pal")), "table", { lines: ["Got you a tea. It's gone cold."] })];
    case "hotel-room": { const m = mate(0); return m ? [at(personFor(c, place, m.id), "bed", { title: "Room-mate", lines: ["Can't sleep. You?"] })] : []; }
    case "team-coach": return [mate(1), mate(2)].filter((m): m is NonNullable<typeof m> => !!m).map((m, i) => at(personFor(c, place, m.id), i ? "back" : "seat", { lines: ["Two hours of this. Cards?"] }));
    case "park-pitch": return [at(personFor(c, place, role("pal")), "bench", { lines: ["Same as when we were twelve. Jumpers for posts."] })];
    case "away-tunnel": return [{ id: "steward", name: "Steward", title: "Steward", role: "staff", wear: "hivis", spot: "steward", lines: ["Two minutes, lads."] }];
    case "den-corner": return unlocksOf(c.life).has("den-visits") || !c.life ? [at(personFor(c, place, role("kitman")), "bag", { title: "Kit man (visiting)", lines: ["Thursday. Ten balls. Go on."] })] : [];
    case "cage-pitch": return [at(personFor(c, place, role("legend")), "gate", { lines: ["Never had one of these when I was a kid. We had a wall."] }), ...cageKids(c)];
    case "town-mural": return [at(personFor(c, place, role("fan")), "wall", { lines: ["Three weeks on a ladder, that."] })];
    // job S (key items): the legend in his own clothes, never a tracksuit
    case "old-club-room": {
      const open = unlocksOf(c.life).has("old-club-room");
      return [at(personFor(c, place, role("legend")), open ? "board" : "corridor", { wear: "own", lines: open ? ["Forty years nobody sat in here. Sit where you like."] : ["Go on then. You've got the key."] })];
    }
    case "legends-lounge": return [
      at(personFor(c, place, role("legend")), "table", { wear: "own", lines: ["Tea's in the pot. The lads have heard about you."] }),
      { id: "old-lad-1", name: "Old pro", title: "Former player", role: "staff", wear: "own", spot: "lad1", lines: ["Played with him in '68. He was slow then, too."] },
      { id: "old-lad-2", name: "Old pro", title: "Former player", role: "staff", wear: "own", spot: "lad2", lines: ["Sit down, son. Your legs are younger than ours."] },
      { id: "steward", name: "Steward", title: "Steward", role: "staff", wear: "hivis", spot: "steward", lines: ["Former players and guests only. You're fine."] },
    ];
  }
}

/** The options a place runs with for this career. */
export function placeOptions(c: CareerState, place: StoryPlaceId, o: { time?: PlaceTime; cast?: Record<string, string>; atSpot?: boolean; people?: PlacePerson[] } = {}): StoryPlaceOptions {
  const k = kitsOf(c.player.club, c.clubKits?.[c.player.club]).home;
  return {
    place, kit: { shirt: k.shirt, trim: k.trim }, club: c.player.club,
    away: { club: "Rovers", shirt: "#1d4ea0", trim: "#f4f4f0" },
    you: { name: `${c.player.firstName} ${c.player.lastName}`.trim(), number: c.squadNumber ?? 9 },
    people: o.people ?? placePeople(c, place, o.cast), has: unlocksOf(c.life), time: o.time, atSpot: o.atSpot, town: c.player.club,
  };
}

/** A story talk held in its place: the speaker at his role's spot, you at yours. No speaker: the place alone with you. */
export function storyTalkOptions(c: CareerState, place: StoryPlaceId, personId: string | null): StoryPlaceOptions {
  return { ...placeOptions(c, place, { atSpot: true, people: personId && !NO_3D_BODY.has(roleOf(personId)) ? [personFor(c, place, personId)] : [] }), lift: 0.2 };
}
