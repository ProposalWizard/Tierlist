/**
 * WHERE A STORY BEAT HAPPENS, IN 3D (job H, Harry 28 Nov 2026: "just where you are standing and talking
 * to people matters … just needs everything to be in FULL 3D"). No flat drawn scenes anywhere.
 *
 * Every beat names its place ("compound:canteen", "home:sofa", "stadium:tunnel", "driving" …). This
 * table turns the word into the real 3D AREA that is that place, each an existing 3D system used
 * read-only (imported, never edited):
 *  - director: the cut-scene director's sets (lib/star/cutscene): the training ground, the dressing
 *    room, the tunnel, the stadium, the office, the garden; the talk is lib/star/life/talk3d.ts;
 *  - office: the manager's own office stage (components/star/Office3D.tsx), the live 3D talk that
 *    already existed;
 *  - home: your real 3D house (components/star/Home3D.tsx), the person round as its guest;
 *  - world: the world kit's places (lib/star/world3d/testScene.ts): the compound grounds and car park,
 *    the canteen, the reception, the gym;
 *  - drive: your car on the road (components/star/Drive3D.tsx);
 *  - story: job N's walk-around story places (lib/star/world3d/storyPlaces): the kit room, the physio room,
 *    the café, the team hotel, the team coach, the park pitch and the cage pitch.
 * A place with no 3D area yet has none: `need` says what would make it (the talk shows no picture,
 * never a drawn stand-in). tests/star/lifePlaces.mts fails on any flat scene and prints the count of
 * scenes per 3D area, and the list of places still missing.
 */
import type { LocationId, MoodId } from "../cutscene/types";
import type { StoryPlaceId } from "../world3d/storyPlaces/plan";

export type PlaceKind =
  | "training-ground" | "park-pitch" | "cage" | "dressing-room" | "office" | "tunnel" | "stadium" | "garden"
  | "canteen" | "reception" | "gym" | "compound-outside"
  | "house" | "car"
  | "kit-room" | "physio-room" | "old-club-room" | "legends-lounge" | "stadium-lounge" | "stadium-outside" | "coach" | "hotel" | "pub" | "cafe" | "shop" | "hall" | "ward" | "studio" | "yard" | "street"
  | "trophy-room" | "waterside";

export type WorldArea = "compound" | "canteen" | "reception" | "gym";

/** The 3D system that shows a place. */
export type Area3D =
  | { kind: "director"; set: { location: LocationId; mood: MoodId } }
  | { kind: "office" }
  | { kind: "home" }
  | { kind: "world"; place: WorldArea }
  | { kind: "drive" }
  /** Job N's story places (lib/star/world3d/storyPlaces): the kit room, the physio room, the café, the team
   *  hotel, the team coach, the park pitch, the cage pitch … built for the stories, the person at his spot. */
  | { kind: "story"; place: StoryPlaceId };

export interface PlaceDef {
  kind: PlaceKind;
  /** What it is, in words (the strip over the talk). */
  label: string;
  /** The place words this is. */
  depicts: RegExp;
  /** The 3D area that IS this place; null: none yet (see `need`). */
  area: Area3D | null;
  /** No 3D area yet: what is needed, and from whom. */
  need?: string;
}

const dir = (location: LocationId, mood: MoodId): Area3D => ({ kind: "director", set: { location, mood } });

/** In order: the first whose `depicts` matches a place word is the one shown. */
export const PLACES: PlaceDef[] = [
  { kind: "tunnel", label: "The tunnel", depicts: /tunnel/, area: dir("tunnel", "golden-hour") },
  { kind: "dressing-room", label: "The dressing room", depicts: /dressing-room|changing-room/, area: dir("dressing-room", "interior-warm") },
  { kind: "office", label: "The office", depicts: /:office|boardroom|:board$|meeting-room|coaches-room/, area: dir("office", "golden-hour") },
  { kind: "canteen", label: "The canteen", depicts: /canteen/, area: { kind: "world", place: "canteen" } },
  { kind: "gym", label: "The gym", depicts: /:gym$/, area: { kind: "world", place: "gym" } },
  { kind: "reception", label: "Reception", depicts: /^(compound|club|training):(corridor|reception|stairs)$/, area: { kind: "world", place: "reception" } },
  { kind: "compound-outside", label: "The training ground car park", depicts: /^(compound|club|training):(car-park|gate|bus-stop)$/, area: { kind: "world", place: "compound" } },
  { kind: "stadium", label: "The ground", depicts: /^(stadium|ground|away):(pitch|stand|main-stand|corner|directors-box|stadium|ground)$/, area: dir("pitch", "floodlit-night") },
  { kind: "training-ground", label: "The training ground", depicts: /^training(:|$)|^compound:(pitch-\d|hill)|^club:(pitch-two|academy)$/, area: dir("training-ground", "golden-hour") },
  { kind: "park-pitch", label: "The pitch at the park", depicts: /^town:rec|^park:/, area: { kind: "story", place: "park-pitch" } },
  { kind: "cage", label: "The cage pitch", depicts: /^town:cage-pitch$/, area: { kind: "story", place: "cage-pitch" } },
  { kind: "garden", label: "The garden", depicts: /^home:garden$/, area: dir("garden", "golden-hour") },
  { kind: "house", label: "Your house", depicts: /^home(:(sofa|kitchen|mums|dads|mums-kitchen|bed|door|driveway|hall|loft|neighbours|legends-kitchen))?$|pals-house|bungalow/, area: { kind: "home" } },
  { kind: "car", label: "In the car", depicts: /^driving(:motorway)?$|^road$|^town:(car|carwash)$/, area: { kind: "drive" } },
  // job N's story places (28 Nov 2026)
  { kind: "kit-room", label: "The kit room", depicts: /kit-room|boot-room|:shed|mower-shed/, area: { kind: "story", place: "kit-room" } },
  { kind: "physio-room", label: "The physio room", depicts: /physio-room/, area: { kind: "story", place: "physio-room" } },
  { kind: "coach", label: "The team coach", depicts: /^(away|driving):coach$/, area: { kind: "story", place: "team-coach" } },
  { kind: "hotel", label: "The team hotel", depicts: /hotel/, area: { kind: "story", place: "hotel-room" } },
  { kind: "cafe", label: "The café", depicts: /:cafe$/, area: { kind: "story", place: "cafe" } },
  // job S (key items): the rooms the brass key and the stopped watch open (storyPlaces/legendsRoom.ts)
  { kind: "old-club-room", label: "The old club room", depicts: /old-club-room|heritage-room/, area: { kind: "story", place: "old-club-room" } },
  { kind: "legends-lounge", label: "The legends' lounge", depicts: /^(stadium|club):(legends-)?lounge$/, area: { kind: "story", place: "legends-lounge" } },
  // job T (28 Nov 2026): job I's cut-scene sets (the lounge, the pub corner, the canteen, the street by the
  // ground) now stand in for the places that had none, so job C1's club stories play in 3D
  { kind: "trophy-room", label: "The trophy room", depicts: /trophy-room|heritage-room|museum/, area: dir("office", "interior-warm") },
  { kind: "stadium-lounge", label: "The players' lounge", depicts: /lounge/, area: dir("lounge", "interior-warm") },
  { kind: "stadium-outside", label: "Outside the ground", depicts: /car-park|forecourt|barrier|turnstiles|:gate$/, area: dir("street", "overcast") },
  { kind: "pub", label: "The pub", depicts: /:pub$|function-room|social-club|casino/, area: dir("pub", "interior-warm") },
  { kind: "shop", label: "The shop", depicts: /chip-shop|empty-shop|bookshop|^town:shop$/, area: { kind: "story", place: "cafe" } },
  { kind: "hall", label: "The hall", depicts: /:school$|:church$|sports-hall|church-hall|community-centre/, area: dir("canteen", "interior-warm") },
  { kind: "waterside", label: "By the water", depicts: /^town:(beach|river|river-steps|bridge)$/, area: dir("street", "overcast"), need: "a seafront / riverside set would fit better than the street by the ground" },
  { kind: "street", label: "The street", depicts: /street|^town:(london|station|estate|pit-wheel|works-gate|bus-stop)$|^away:city$/, area: dir("street", "overcast") },
  // no 3D area yet
  { kind: "ward", label: "The ward", depicts: /hospital|care-home/, area: null, need: "a hospital ward / care home room" },
  { kind: "studio", label: "The studio", depicts: /studio/, area: null, need: "a radio / TV studio" },
  { kind: "yard", label: "The yard", depicts: /kart-track|:yard$|works-ground/, area: null, need: "a yard / kart track (outdoor industrial)" },
];

const BY_KIND = new Map(PLACES.map((p) => [p.kind, p]));
export const placeDef = (k: PlaceKind): PlaceDef => BY_KIND.get(k)!;

/** The place a beat's place word is; `fallback` when no row names it (the check counts it). */
export function placeFor(word: string): { def: PlaceDef; fallback: boolean } {
  const w = word.toLowerCase();
  const hit = PLACES.find((p) => p.depicts.test(w));
  if (hit) return { def: hit, fallback: false };
  const near: PlaceKind = /^home/.test(w) ? "house" : /^(stadium|ground|away)/.test(w) ? "stadium" : /^(compound|club|training)/.test(w) ? "reception" : /^driving/.test(w) ? "car" : "street";
  return { def: placeDef(near), fallback: true };
}

/** Where you are when your phone goes (a text, a call): the 3D area you stand in with it. */
export function whereYouAre(word: string): Area3D | null {
  const p = placeFor(word).def;
  if (p.area) return p.area;
  return /^home|^town/.test(word) ? { kind: "home" } : /^driving/.test(word) ? { kind: "drive" } : { kind: "world", place: "compound" };
}

/** A video call (Harry: "sometimes it might be a FaceTime when you're driving or at home"): a call from
 *  someone close, when you are in the car or at home. Plain voice calls and texts for the rest. */
// (mum, sister and partner since job U, 28 Nov 2026: the women are in 3D now, so theirs are FaceTimes too)
const CLOSE = new Set(["dad", "mum", "brother", "sister", "partner", "pal", "legend", "kitman", "teammate"]);
export function isVideoCall(template: string, place: string, role: string, words = ""): boolean {
  if (template !== "phone-call" || /radio|phone-in/i.test(words)) return false;
  if (/^driving/.test(place)) return CLOSE.has(role) || role === "agent";
  return /^home/.test(place) && CLOSE.has(role);
}

/** A short name for a 3D area (the check's table). */
export function areaName(a: Area3D | null): string {
  if (!a) return "none yet";
  if (a.kind === "director") return `cut-scene set: ${a.set.location}`;
  if (a.kind === "world") return `world kit: ${a.place}`;
  if (a.kind === "story") return `story place: ${a.place}`;
  return a.kind === "office" ? "Office3D" : a.kind === "home" ? "Home3D (your house)" : "Drive3D (your car)";
}
