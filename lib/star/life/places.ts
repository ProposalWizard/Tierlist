/**
 * WHERE A STORY BEAT IS SHOWN (job H, Harry 28 Nov 2026: "just where you are standing and talking to
 * people matters. I don't know why there's just this image of a tree on 95% of the stories. When you
 * are talking to Den at first he should just be on the training ground and walk up to you; sometimes
 * it might be a FaceTime when you're driving or at home").
 *
 * Every beat names its place ("compound:canteen", "home:sofa", "stadium:tunnel", "driving" …). This
 * table turns that word into the place you SEE:
 *  - a 3D set (the cut-scene director's own sets, lib/star/cutscene/presets/locations.ts, imported,
 *    not edited) where one is really that place: the training ground, the dressing room, the
 *    manager's office, the tunnel, the stadium, the garden;
 *  - otherwise a drawn place (components/star/life/PlaceScene.tsx): the canteen, the kit room, your
 *    living room, the car, the pub …
 * The garden (and its tree) is shown ONLY for a garden. `depicts` says which place words a picture
 * really is; tests/star/lifePlaces.mts fails if more than a handful of beats show a place that is not
 * what their words say, and prints how many beats each place shows.
 */
import type { LocationId, MoodId } from "../cutscene/types";

export type PlaceKind =
  // 3D sets
  | "training-ground" | "dressing-room" | "office" | "tunnel" | "stadium" | "garden" | "park-pitch"
  // drawn places
  | "canteen" | "kit-room" | "physio-room" | "corridor" | "car-park" | "living-room" | "kitchen" | "bedroom"
  | "front-door" | "street" | "car" | "coach" | "hotel" | "pub" | "cafe" | "hall" | "yard" | "studio" | "ward";

export interface PlaceDef {
  kind: PlaceKind;
  /** What the picture is, in words (the strip over the talk). */
  label: string;
  /** The place words this picture really is. */
  depicts: RegExp;
  /** The 3D set, when the director has one that IS this place. */
  set3d?: { location: LocationId; mood: MoodId };
  /** He is already sitting or behind a counter there (the canteen hatch, a café table): he does not walk up. */
  seated?: boolean;
}

/** In order: the first whose `depicts` matches a place word is the one shown. */
export const PLACES: PlaceDef[] = [
  { kind: "tunnel", label: "The tunnel", depicts: /tunnel/, set3d: { location: "tunnel", mood: "golden-hour" } },
  { kind: "dressing-room", label: "The dressing room", depicts: /dressing-room|changing-room/, set3d: { location: "dressing-room", mood: "interior-warm" } },
  { kind: "office", label: "The office", depicts: /:office|boardroom|:board$|meeting-room|coaches-room/, set3d: { location: "office", mood: "golden-hour" } },
  { kind: "canteen", label: "The canteen", depicts: /canteen/, seated: true },
  { kind: "kit-room", label: "The kit room", depicts: /kit-room|boot-room|:shed|mower-shed/ },
  { kind: "physio-room", label: "The physio room", depicts: /physio-room|:gym/ },
  { kind: "stadium", label: "The ground", depicts: /^(stadium|ground|away):(pitch|stand|main-stand|corner|directors-box|stadium|ground)$/, set3d: { location: "pitch", mood: "floodlit-night" } },
  { kind: "training-ground", label: "The training ground", depicts: /^training:|^compound:(pitch-\d|hill)|^club:(pitch-two|academy)$/, set3d: { location: "training-ground", mood: "golden-hour" } },
  { kind: "park-pitch", label: "The pitch at the park", depicts: /^town:(rec|cage-pitch)|^park:/, set3d: { location: "training-ground", mood: "overcast" } },
  { kind: "garden", label: "The garden", depicts: /^home:garden$/, set3d: { location: "garden", mood: "golden-hour" } },
  { kind: "corridor", label: "Inside the club", depicts: /corridor|reception|stairs|lounge/ },
  { kind: "car-park", label: "The car park", depicts: /car-park|:gate$|bus-stop|forecourt|barrier|turnstiles/ },
  { kind: "kitchen", label: "The kitchen", depicts: /kitchen|^home:(mums|dads)$/ },
  { kind: "bedroom", label: "Your bedroom", depicts: /^home:bed$/ },
  { kind: "front-door", label: "Your front door", depicts: /^home:(door|driveway|hall)$/ },
  { kind: "living-room", label: "Your living room", depicts: /^home(:sofa)?$|pals-house|bungalow/ },
  { kind: "car", label: "In the car", depicts: /^driving(:motorway)?$|^town:(car|carwash)$/ },
  { kind: "coach", label: "The team coach", depicts: /^(away|driving):coach$/ },
  { kind: "hotel", label: "The team hotel", depicts: /hotel/ },
  { kind: "pub", label: "The pub", depicts: /:pub$|function-room|social-club|casino/ },
  { kind: "cafe", label: "The café", depicts: /:cafe$|chip-shop|empty-shop|bookshop/ },
  { kind: "hall", label: "The hall", depicts: /:school$|:church$|sports-hall/ },
  { kind: "ward", label: "The ward", depicts: /hospital|care-home/ },
  { kind: "studio", label: "The studio", depicts: /studio/ },
  { kind: "yard", label: "The yard", depicts: /kart-track|:yard$|works-ground/ },
  { kind: "street", label: "The street", depicts: /street|^town:(london|station)$|^away:city$/ },
];

const BY_KIND = new Map(PLACES.map((p) => [p.kind, p]));
export const placeDef = (k: PlaceKind): PlaceDef => BY_KIND.get(k)!;

/** The place a beat's place word is shown as; `fallback` when no picture is that place (the check counts it). */
export function placeFor(word: string): { def: PlaceDef; fallback: boolean } {
  const w = word.toLowerCase();
  const hit = PLACES.find((p) => p.depicts.test(w));
  if (hit) return { def: hit, fallback: false };
  // Nothing is that place: the nearest picture by the first word, and the check counts it.
  const near: PlaceKind = /^home/.test(w) ? "living-room" : /^(stadium|ground|away)/.test(w) ? "stadium" : /^(compound|club|training)/.test(w) ? "corridor" : /^driving/.test(w) ? "car" : "street";
  return { def: placeDef(near), fallback: true };
}

/** A video call (Harry: "sometimes it might be a FaceTime when you're driving or at home"): a call from
 *  someone close, when you are in the car or at home. Plain voice calls and texts for the rest. */
const CLOSE = new Set(["mum", "dad", "brother", "sister", "partner", "pal", "legend", "kitman", "teammate"]);
export function isVideoCall(template: string, place: string, role: string, words = ""): boolean {
  if (template !== "phone-call" || /radio|phone-in/i.test(words)) return false;
  if (/^driving/.test(place)) return CLOSE.has(role) || role === "agent";
  return /^home/.test(place) && CLOSE.has(role);
}
