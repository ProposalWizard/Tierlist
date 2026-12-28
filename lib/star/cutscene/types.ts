/**
 * THE CUT-SCENE SYSTEM — the shapes everything shares.
 *
 * Harry, 9 Oct 2026: "build a foundation and system that will be translatable
 * for any cut scenes … don't put limits." And the end goal: "in a story mode
 * we wouldn't have to preset a cut scene. A certain set of events occur that
 * lead to X outcome, and we could build that cut scene through the context of
 * events in the game without it being pre built."
 *
 * So there are three layers, and this file holds the data each one passes on:
 *
 *   StoryEvent ──(story.ts: beat grammar)──▶ Beat[]
 *   Beat[]     ──(cinema.ts + perform.ts)──▶ CutsceneScript  (a timeline)
 *   CutsceneScript ──(director.ts)──────────▶ pictures, from t alone
 *
 * A script can also be written by hand (fixtures.ts) — it is the same data.
 * Everything in a script is plain JSON-able data: no functions, no three.js.
 *
 * THE PEOPLE LAYER (faces, expressions, hands, props on hand bones, IK,
 * look-at) is another builder's: `CutsceneActor` below is the agreed
 * interface. peopleAdapter.ts picks the implementation (today the stub in
 * peopleStub.ts, built on people3d.ts; swap one line for people.ts).
 */
import type * as THREE from "three";
import type { StyleId } from "../style3d/styles";
import type { PropGrip } from "../people/grip";

export type Vec3 = [number, number, number];

// ═════════════════════════════════════════════════════════════════════════
// 1. THE SCRIPT (the timeline)
// ═════════════════════════════════════════════════════════════════════════

/** Where it happens. Each has a builder (locations3d.ts) and named marks (presets/locations.ts). */
export type LocationId =
  | "office" | "tunnel" | "pitch" | "dressing-room" | "awards-stage"
  | "press-room" | "training-ground" | "airport" | "garden"
  // the story sets (job I, 28 Nov 2026): a car on the road, the lounge at home, the canteen, the pub
  // corner, and the street outside the ground (the parade and the statue)
  | "car" | "lounge" | "canteen" | "pub" | "street"
  // the compound's front desk (world3d/roomsPlan.ts RECEPTION), for a talk
  | "reception"
  // the career stories' rooms (careerRooms.ts, world3d/storyPlaces), for a talk
  | "kit-room" | "physio-room" | "cafe" | "hotel-room" | "legends-lounge" | "old-club-room"
  // the transition clips (lib/star/transitions, 28 Nov 2026): your drive by the garden gate, your bay at the
  // training compound, your house's front door and hallway (set.options: car, tier)
  | "driveway" | "car-bay" | "front-door"
  // the story mode's places outside (25 Dec 2026: storySetsOut.ts, presets/storyLocationsOut.ts)
  | "rec" | "cage" | "carwash" | "busstop" | "terrace" | "city-training" | "carpark"
  // story mode's inside places (storySetsIn.ts)
  | "kitchen" | "city-dressing-room" | "gaffer-office" | "feathers" | "front-room" | "city-press-room" | "city-tunnel" | "city-canteen"
  // the corner of the ground a goal is celebrated in (cornerSet.ts, Dec 2026): its size follows the club's
  // own capacity (set.options: capacity, end, away)
  | "corner";

/** Time of day and feeling: sky, sun, grade (presets/moods.ts). */
export type MoodId =
  | "golden-hour" | "floodlit-night" | "overcast" | "interior-warm"
  | "interior-cool" | "dawn" | "rain-night" | "spotlight"
  // the story mode's places outside: rain by day, a plain dry day, a street at night by its lamps
  | "rain-day" | "day" | "street-night"
  // a bright cold morning, dry air, low sun; strong sun just after rain, the ground still wet
  | "clear-cold" | "wet-sun"
  // golden hour for the story's outside places
  | "low-sun";

/** Who someone is in the scene. Casting fills each from career data. */
export type Role =
  | "you" | "manager" | "chairman" | "teammate" | "captain" | "rival"
  | "keeper" | "journalist" | "presenter" | "fan" | "agent" | "physio" | "family" | "mentor";

/** How an actor looks. `from: "career"` means: fill it in from the save. */
export interface ActorLook {
  body?: "player" | "player-buzz" | "player-long" | "manager";
  skin?: string;
  hair?: string;
  /** Manager / chairman: how grey (0..1). */
  grey?: number;
  /** Shirt colours; omitted = the role's default (your club for you and team-mates). */
  kit?: { shirt: string; trim: string };
  /** What he wears over or instead of the kit. */
  outfit?: "kit" | "tracksuit" | "suit" | "casual" | "keeper" | "training-bib";
  number?: number | null;
  /** The back of the shirt is in the picture: his surname over a full-size number (cloth shirts; default the plain number). */
  back?: boolean;
  accessories?: { slot: string; color: string; color2?: string; stripes?: string[] }[];
  /** A fitted face picture (faceFit.ts): passed straight to the people layer. */
  face?: unknown;
  /**
   * His people preset (lib/star/people/presets.ts, set by casting.ts castAll for everyone but you):
   * head, build, modelled hairstyle, drawn face, clothes. `null` in a script = cast him the old way.
   */
  people?: import("../people/presets").PersonLookResult | null;
  /** How finely his drawn face is painted (0 … 1; a seated crowd in the back rows is drawn at less). */
  detail?: number;
  /**
   * Dressed by the places' own wearer (home3d/wear.ts buildWearer: what you wear there, cloth, your watch,
   * cap and shades, your barber's cut through toonYou). Given by the screen (DirectorOptions.youWear), never
   * written in a script: the transition clips (lib/star/transitions) are you exactly as the place draws you.
   */
  wear?: unknown;
  /**
   * A woman (job U, 28 Nov 2026): casting.ts castAll casts her from the women (lib/star/people/women.ts)
   * and the people layer builds her on her own body. Set by the story side (lib/star/life/women.ts herCast).
   */
  female?: boolean;
  /**
   * A kid (3 Dec 2026): a boy, a teen lad or a girl, a seeded mix by id (lib/star/people/kids.ts kidKindFor),
   * each on their own young body; casting.ts castAll casts them, the people layer builds them like a woman.
   */
  kid?: boolean;
  /** Her role in women.ts (her clothes and age range: "mum", "physio", "canteen", "reporter" …). */
  womanRole?: string;
  /** Her age (a pool person's own); unset: from her role's range. */
  age?: number;
  /** Her stable id (the story person's), so she looks the same in a talk, a call and a cut scene. */
  personId?: string;
  /**
   * Somebody already cast, dressed for this scene (story mode, 25 Dec 2026: lib/star/storyMode/cast.ts): `people` is kept
   * exactly as given, and these are his real clothes and their colours. Unset: clothes by his role, as ever.
   */
  cloth?: { kind: import("../style3d/toon/clothes").ClothKind; colours?: import("../style3d/toon/clothes").ClothColours };
  /** What he wears on top (a cap, glasses, a scarf, a long coat): called once, when he is dressed. */
  extras?: (T: unknown, person: import("../people3d").Person3D) => { dispose(): void } | null;
}

export interface CastMember {
  /** The id tracks use ("you", "boss", "m7" …). */
  id: string;
  role: Role;
  look?: ActorLook;
  /** Where he stands at t = 0: a mark name or a point. */
  mark?: string | Vec3;
  /** Which way he faces at t = 0: degrees (0 = +z), or a mark/actor to face. */
  face?: number | string;
  /** Only in some careers (see Cond). */
  when?: Cond;
}

/** A thing in someone's hand, or on the set. */
export type PropKind =
  | "pen" | "contract" | "shirt" | "trophy-cup" | "trophy-league" | "mic" | "mic-stand"
  | "phone" | "scarf" | "ball" | "champagne" | "camera" | "medal" | "boots" | "bag"
  | "flag" | "corner-flag" | "clipboard" | "water-bottle" | "armband" | "award-statue" | "chair"
  // story props (job I): a parked car, the open-top bus, a statue on its plinth and the sheet over it, a framed shirt, a mug
  | "car" | "bus" | "statue" | "sheet" | "frame" | "mug" | "watch"
  // the transition clips: your real car (label = its drive3d id), its driver's door on its hinge, your house's front door (label = the tier)
  | "car-door" | "house-door"
  // the story mode's papers, boots, food and bits (storyProps.ts)
  | import("./storyProps").StoryPropKind;

export interface PropSpec {
  id: string;
  kind: PropKind;
  /** Resting place at t = 0: a mark, a point, or nowhere (hidden until attached). */
  at?: string | Vec3;
  /** Its turn about Y at rest, degrees. */
  yaw?: number;
  /** Colours (a shirt in club colours, a scarf …). */
  color?: string;
  color2?: string;
  /** Shirt: the number and name on the back. */
  number?: number | null;
  label?: string;
  scale?: number;
  /** A trophy (trophy-cup / trophy-league / award-statue) drawn as one of Knowitball's own designs
   *  (home3d/trophyGeo.ts: "cup", "jug", "ball", "globe", "boot", "plaque", "star") in its metal, never a real one's
   *  shape. The main menu's held trophy (Harry, 28 Nov 2026). Unset: the prop's older built-in shape. */
  design?: "cup" | "jug" | "ball" | "globe" | "boot" | "plaque" | "star";
  metal?: "gold" | "silver";
  /** How the thing is ("folded", "back", "half", "video" …): the story's props (storyProps.ts). Unset: as it always was. */
  state?: string;
  when?: Cond;
}

/** A target an actor reaches for, looks at, a camera frames … */
export type Target =
  /** An actor: a body part, or a point in his own frame (x = his left, y up, z = his front; from his feet). */
  | { actor: string; part?: BodyPart; local?: Vec3 }
  | { prop: string; handle?: string }
  | { mark: string; y?: number }
  | { point: Vec3 }
  | { camera: true };

export type BodyPart =
  | "head" | "eyes" | "chest" | "hips" | "feet" | "hand.L" | "hand.R"
  | "shoulder.L" | "shoulder.R" | "knee.L" | "knee.R"
  /** The top of the head and hair (a cup lifted over it must clear it). */
  | "crown";

/** Named hand shapes (fingers). The people layer may know more. */
export type HandPose =
  | "relax" | "open" | "flat" | "fist" | "point" | "thumbs-up" | "pen"
  | "shake" | "grip" | "pinch" | "clap" | "wave" | "spread";

/** Faces. The people layer draws them; the stub only tilts the head a touch. */
export type Expression =
  | "neutral" | "smile" | "grin" | "elated" | "proud" | "determined" | "focused"
  | "tense" | "sad" | "crying" | "angry" | "shocked" | "disappointed" | "smirk"
  | "talking" | "shout" | "eyes-closed"
  // the loudest there is, the mouth thrown wide open (a goal; the celebrations): whoop is joy, brows up; bellow a
  // roar, brows down and eyes narrow
  | "whoop" | "bellow";

/** Procedural whole-body holds the performance layer can lay over a clip. */
export type PoseHold =
  | "sit" | "stand" | "kneel" | "knee-slide" | "arms-wide" | "arms-up" | "fist-pump"
  | "hold-shirt-up" | "trophy-overhead" | "trophy-chest" | "point-sky" | "badge-kiss"
  | "hands-on-head" | "head-down" | "applaud" | "lean-desk" | "hands-on-hips"
  | "arms-folded" | "salute-crowd" | "kneel-pray" | "lean-in" | "lean-back" | "nod" | "hand-on-shoulder"
  // arms copied from real people (refMotion.ts, B5c): the wrist and elbow paths of a reference video
  | "ref-talk-hands" | "ref-trophy-lift" | "ref-roar" | "ref-wave-clap" | "ref-shirt-up"
  // small things people do while they talk (perform3d.ts talkPose, 25 Dec 2026; lib/star/life/talkRig.ts asks for them)
  | "shrug" | "open-hands" | "palm-out" | "neck-rub" | "chin-rub" | "jab" | "laugh" | "sigh" | "one-finger" | "hand-on-heart"
  | "head-shake" | "talk-head" | "weight-left" | "weight-right" | "step-back" | "step-in"
  // how a man stands with a feeling, under whatever else he does (lib/star/life/talkFace.ts BEARING)
  | "bear-open" | "bear-low" | "bear-hard" | "bear-shy" | "tip-left" | "tip-right" | "uneven-left" | "uneven-right" | "fold-arms" | "hands-behind";

/** The camera's framing presets (presets/camera.ts turns these into a lens and a place). */
export type ShotPreset =
  | "establishing" | "wide" | "full" | "medium-wide" | "medium" | "medium-close"
  | "close" | "extreme-close" | "ots" | "two-shot" | "low-hero" | "high-angle"
  | "insert" | "pov" | "profile" | "dutch" | "top-down" | "crowd";

/** How a shot moves while it is on screen. */
export type CameraMove =
  | "static" | "dolly-in" | "dolly-out" | "push" | "pull" | "orbit-left" | "orbit-right"
  | "crane-up" | "crane-down" | "track" | "follow" | "zoom-in" | "zoom-out";

export interface ShotSpec {
  preset: ShotPreset;
  /** Who/what the shot is about. */
  subject: Target;
  /** A second subject (two-shot, over-the-shoulder: the shoulder's owner). */
  subject2?: Target;
  /** Which side of the line of action (looking from subject2 → subject: +1 right, −1 left). */
  side?: 1 | -1;
  /** Extra turn round the subject, degrees (0 = the preset's own). */
  yaw?: number;
  /** Extra height, metres. */
  rise?: number;
  /** Lens, mm (full-frame equivalent). Omitted: the preset's own. */
  lens?: number;
  move?: CameraMove;
  /** How much it moves (preset units: metres for dolly, degrees for orbit). */
  moveAmount?: number;
  /** Handheld shake, 0..1. */
  shake?: number;
  /** Where focus is (rack focus: changes over the shot from `subject` to this). */
  focus?: Target;
  /** Fixed camera (overrides the preset): absolute place and look point. */
  fixed?: { pos: Vec3; look: Vec3; lens?: number };
  /** An operator's own path for a performance (overrides the preset and `fixed`): see CameraRail. */
  rail?: CameraRail;
}

/**
 * ONE OPERATOR WITH THE PERFORMANCE (goal celebrations, Dec 2026). A run, a slide and a stop need a camera that
 * runs, pans and settles with him, which no preset does: places and look points at moments of the shot (seconds
 * from its start), eased through. With `with`, `pos` and / or `look` are measured from that actor's own place
 * (the average of the last `lag` seconds of it, as an eye follows). `kicks`: [time, metres] jolts, a landing felt
 * through the ground.
 */
export interface CameraRail {
  /** tall: the lens times this on a phone held upright, where the picture is as wide as a TV picture is high.
   *  up: how much higher (m) it looks there, so that he stands low in the picture with the fans over him, not over an acre of grass. */
  keys: { t: number; pos: Vec3; look: Vec3; lens?: number; tall?: number; up?: number; roll?: number }[];
  with?: { actor: string; pos?: boolean; look?: boolean; lag?: number };
  kicks?: [number, number][];
  /** A man holding it: how far the picture drifts (m at the lens; 0.01 a steady hand, 0.03 one running). From t alone. */
  hand?: number;
  /** A long TV lens, in focus on the shot's subject: what stands more than `from` m behind him starts to go soft, and
   *  is fully soft `to` m behind him. size: how soft, the blur's radius as a share of the picture's height. */
  soft?: { from: number; to: number; size: number };
}

/** Optional on every track: only in careers where this is true. */
export interface Cond {
  home?: boolean;
  trophy?: string | string[];
  emotion?: string | string[];
  rivalPresent?: boolean;
  minStakes?: number;
  maxStakes?: number;
  flag?: string;
  not?: Cond;
}

interface TrackBase { at: number; when?: Cond }

/** Play a body clip (by name; clipAlias in presets/clips.ts finds a stand-in). */
export interface ClipTrack extends TrackBase {
  type: "clip"; actor: string; clip: string;
  /** How long it plays (else until the next clip). */
  dur?: number;
  /** Start this far into the clip. */
  from?: number;
  speed?: number; loop?: boolean;
  /** Seconds to fade in from the last clip, and out at `dur`. */
  blendIn?: number; blendOut?: number;
  /** Freeze the clip at this time (a held pose from a clip). */
  hold?: number;
  /**
   * A whole performance (tools/celebrations3d): the clip already holds his weight, his feet on the ground, his
   * arms clear of his body and where his head goes, so none of the director's own corrections (foot planting,
   * carriage, arm sway, wandering head) are laid over it. Hands, faces and looks still are.
   */
  raw?: boolean;
}

/** A whole-body hold laid over the clip (IK and bone turns). */
export interface PoseTrack extends TrackBase {
  type: "pose"; actor: string; pose: PoseHold; dur: number;
  blendIn?: number; blendOut?: number;
  /** 0..1, how far. */
  amount?: number;
  /** Things the pose holds (trophy-overhead: the trophy prop's id). */
  prop?: string;
}

/** Walk / jog / run somewhere along a path, the feet matched to the ground. */
export interface MoveTrack extends TrackBase {
  type: "move"; actor: string; dur: number;
  /** Points (marks or places); the actor's place at `at` is the first point unless `from` is given. */
  path: (string | Vec3)[];
  from?: string | Vec3;
  /** The gait clip (walk, jog, sprint …); its speed is matched to the path. "none": slide (a step while standing up). */
  gait?: string;
  /** Face along the path (default), or a fixed yaw / target. */
  facing?: "path" | number | Target;
  /** Ease in and out (0 = constant speed). */
  ease?: number;
}

/**
 * A performance's own travel (tools/celebrations3d): the ground under his hips and the way he faces, sampled every
 * 1/fps s, [x, z, yaw in degrees]. Made together with its clip, so a planted foot stays planted; no gait, no easing.
 */
export interface TravelTrack extends TrackBase { type: "travel"; actor: string; dur: number; fps: number; p: number[][] }

/** Turn to face something (in place). */
export interface TurnTrack extends TrackBase { type: "turn"; actor: string; dur: number; to: number | Target }

/** Put an actor somewhere at once (a cut: the editor moved him). */
export interface PlaceTrack extends TrackBase { type: "place"; actor: string; to: string | Vec3; yaw?: number | Target }

/** IK: a hand reaches for a target and holds it there. */
export interface ReachTrack extends TrackBase {
  type: "reach"; actor: string; hand: "L" | "R"; target: Target; dur: number;
  blendIn?: number; blendOut?: number;
  /** The hand shape while there. */
  grip?: HandPose;
  /** Offset from the target, metres (world). */
  offset?: Vec3;
  /** Pump up and down (a handshake): metres, per second. */
  pump?: [number, number];
  /** The hand's way, in the actor's own frame: fingers along, palm towards. Omitted: the clip's. */
  along?: Vec3; palm?: Vec3;
  /** The elbow (or knee) bends towards this, actor's frame. */
  pole?: Vec3;
  /** Put the held tool's grip point (not the wrist) on the target (picking up a pen). */
  toolGrip?: boolean;
}

/**
 * The tip of a held prop follows a path drawn on another prop's surface
 * (the pen signing the contract: `along: { prop: "contract", path: "signature" }`).
 */
export interface TraceTrack extends TrackBase {
  type: "trace"; actor: string; hand: "L" | "R"; tool: string;
  along: { prop: string; path: string }; dur: number;
  /** Lift between strokes, metres. */
  lift?: number;
  /** The writing hand's way, actor's frame (default: a right-handed writer's). */
  handAlong?: Vec3; handPalm?: Vec3;
  /** Lead in from / out to the tool's resting point over this long, s. */
  leadIn?: number; leadOut?: number;
  /** The tool's own way while it writes, actor's frame: tip → back (default: a pen held ~50° up, back towards the writing shoulder), and the back of the hand. */
  toolDir?: Vec3; toolUp?: Vec3;
}

/** Hand shape on its own (no reach). */
export interface HandTrack extends TrackBase { type: "hand"; actor: string; hand: "L" | "R" | "both"; pose: HandPose; dur: number; blendIn?: number }

/** A prop changes hands, appears, goes. */
export interface PropTrack extends TrackBase {
  type: "prop"; prop: string;
  action: "attach" | "detach" | "show" | "hide" | "place" | "dribble";
  /** attach: whose hand (and which). */
  actor?: string; hand?: "L" | "R";
  /** attach to a body part instead of a hand (a scarf on the neck, a medal). */
  part?: BodyPart;
  /** place / detach: where it goes. */
  to?: string | Vec3;
  yaw?: number;
  /** Move to the new place over this long (else at once). */
  dur?: number;
  /** A flight: lift this high in the middle of the move (a ball struck, a thrown shirt). */
  arc?: number;
  /**
   * dribble (a ball): from `at` for `dur` the ball is at `actor`'s feet: touched on by this foot each
   * time it swings through (its toe furthest forward), rolling ahead between touches, and at `at + dur`
   * against the same foot as he strikes it (the move's own contact). A place after it flies from there.
   */
  foot?: "L" | "R";
}

export interface FaceTrack extends TrackBase {
  type: "face"; actor: string; expression: Expression; dur?: number; amount?: number; blendIn?: number;
  /** A live talk's own face, number by number (lib/star/life/talkFace.ts): takes the place of the named ones while it is there. */
  numbers?: import("../style3d/toon/faceId").FaceEmotion & import("./presets/talkSkin").FaceExtras;
}
export interface LookTrack extends TrackBase { type: "look"; actor: string; target: Target; dur: number; amount?: number; blendIn?: number; blendOut?: number }
export interface SpeakTrack extends TrackBase { type: "speak"; actor: string; dur: number; line?: string; /** A recorded line (voiceLines.ts): the mouth and head move with its loudness. */ cue?: string }

export interface CameraTrack extends TrackBase {
  type: "camera"; shot: ShotSpec; dur: number;
  /** How we get here from the last shot: a cut (default), a blend over `blend` s, a whip pan, a fade. */
  cut?: "cut" | "blend" | "whip";
  blend?: number;
  /** A label for the shot (the dev page shows it). */
  name?: string;
  /** A shot handed over from a live talk (handover.ts): [seconds it had already run, its whole length],
   *  so its move (a push) carries on from where it was instead of starting again. */
  played?: [number, number];
}

export interface TransitionTrack extends TrackBase { type: "transition"; kind: "fade-in" | "fade-out" | "dip-black" | "dip-white" | "flash"; dur: number; color?: string }

export interface LightTrack extends TrackBase {
  type: "light"; dur: number;
  /** Exposure multiplier, key/sun intensity multiplier, a spotlight on an actor … */
  exposure?: number; sun?: number; spot?: { target: Target; intensity: number; color?: string };
}

export type FxKind =
  | "camera-flashes" | "confetti" | "rain" | "crowd-roar" | "fireworks" | "ticker-tape"
  | "smoke" | "sparks" | "streamers" | "dust" | "speed-lines" | "flare"
  // grass and earth kicked up where a knee or a boot meets the pitch (follows `around` for `dur`)
  | "turf";

export interface FxTrack extends TrackBase { type: "fx"; fx: FxKind; dur: number; amount?: number; around?: Target; color?: string; colors?: string[]; /** turf: metres between the two marks (his knees, his boots). */ width?: number }
export interface LetterboxTrack extends TrackBase { type: "letterbox"; amount: number; dur?: number }
export interface CaptionTrack extends TrackBase { type: "caption"; text: string; dur: number; style?: "subtitle" | "title" | "lower-third" | "stamp"; speaker?: string }
export interface SoundTrack extends TrackBase { type: "sound"; cue: string; volume?: number }

export type Track =
  | ClipTrack | PoseTrack | MoveTrack | TurnTrack | PlaceTrack | ReachTrack | TraceTrack
  | HandTrack | PropTrack | FaceTrack | LookTrack | SpeakTrack | CameraTrack | TransitionTrack
  | LightTrack | FxTrack | LetterboxTrack | CaptionTrack | SoundTrack | TravelTrack;

/** A named span of the timeline (story beats; the dev page shows them under the scrubber). */
export interface BeatMark { name: string; at: number; dur: number; act?: Act }

export type Act = "setup" | "build" | "moment" | "reaction" | "aftermath";

export interface CutsceneScript {
  id: string;
  title: string;
  duration: number;
  set: {
    location: LocationId;
    mood: MoodId;
    /** Art style; default A (golden). */
    look?: StyleId;
    /** Location options (office: the window view; pitch: which end …). */
    options?: Record<string, string | number | boolean>;
  };
  cast: CastMember[];
  props?: PropSpec[];
  tracks: Track[];
  beats?: BeatMark[];
  /** Text for the contract, the press backdrop …: {club}, {player} … are filled from the context. */
  text?: Record<string, string>;
  /** The seed every random thing in the scene uses (confetti, crowds, shake). */
  seed?: number;
  /** Where the script came from: a fixture, or the generator (with its event). */
  source?: { kind: "fixture" | "generated"; event?: StoryEvent; seed?: number };
  /** Extra clip files this scene's people need (names under public/star/anims3d/, no ".glb"). */
  clipFiles?: string[];
  /** "own": this script was cut by hand to the performance's beats; filmPass leaves its shots alone. */
  cuts?: "own";
}

// ═════════════════════════════════════════════════════════════════════════
// 2. CAREER CONTEXT (what a script is filled from) and STORY EVENTS
// ═════════════════════════════════════════════════════════════════════════

export interface ClubColours { name: string; short?: string; shirt: string; trim: string; third?: string }

/** Everything a cut scene may read from a save. All optional: defaults fill gaps. */
export interface CareerContext {
  player?: { name?: string; surname?: string; number?: number | null; skin?: string; hair?: string; hairStyle?: "short" | "long" | "buzz" | "none"; face?: unknown; accessories?: ActorLook["accessories"] };
  club?: ClubColours;
  opponent?: ClubColours;
  manager?: { name?: string; skin?: string; hair?: string; grey?: number };
  home?: boolean;
  trophy?: "league" | "fa-cup" | "league-cup" | "champions-league" | "europa-league" | "ballon-dor" | "golden-boot" | "player-of-month";
  season?: number;
  /** Any extra yes/no facts a Cond can test (`flag`). */
  flags?: string[];
}

export type EventKind =
  | "signed" | "scored" | "won-trophy" | "injured" | "dropped" | "sacked"
  | "record-broken" | "transfer-request" | "rivalry" | "debut" | "walkout"
  | "press-conference" | "award" | "promoted" | "relegated" | "retired" | "arrival" | "mentor-advice"
  // the everyday story scenes (job I, 28 Nov 2026; storyBeats.ts): the drive on the phone, the car park,
  // the dressing room, the sofa, the canteen, the tunnel, the physio room, the doorstep, the kit room,
  // the touchline, the park, the pub, a quiet moment
  | "story-drive" | "story-car-park" | "story-dressing-room" | "story-sofa" | "story-canteen" | "story-tunnel"
  | "story-physio" | "story-doorstep" | "story-kit-room" | "story-bench" | "story-park" | "story-pub" | "story-quiet"
  | "story-hand-over" | "story-handshake"
  // the big story scenes (unlocks.ts cs-*)
  | "anthem" | "legend-handshake" | "number-retired" | "testimonial-walkout" | "guard-of-honour" | "trophy-parade" | "statue-unveiling";

export type Emotion =
  | "joy" | "pride" | "relief" | "defiance" | "anger" | "sadness" | "shock"
  | "tension" | "calm" | "gratitude" | "hunger" | "inspired";

/** A thing that happened in the game, with its context: the generator's input. */
export interface StoryEvent {
  kind: EventKind;
  /** Who is in it, beyond you. */
  with?: Role[];
  /** A location hint (else the planner picks). */
  where?: LocationId;
  /** How much it matters, 0..1 (a pre-season friendly goal 0.1, a cup-final winner 1). */
  stakes: number;
  /** How you feel about it. */
  emotion: Emotion;
  /** How intense, 0..1. */
  intensity?: number;
  rivalPresent?: boolean;
  home?: boolean;
  /** Relationships, −1..1 (manager, fans, rival). */
  relationships?: Partial<Record<"manager" | "fans" | "rival" | "teammates", number>>;
  /** Recent history: a streak, a drought, "first", "last" … */
  history?: { streak?: number; drought?: number; first?: boolean; last?: boolean; previousClub?: string };
  /** Details: minute, score, the trophy, the record's name, the injury … */
  detail?: { minute?: number; score?: string; trophy?: CareerContext["trophy"]; record?: string; injury?: string; fee?: string; opponent?: string; question?: string; answer?: string;
    /** A story scene's lines (the call, the text, the talk), in order; `who` is the name shown as the speaker. */
    lines?: { who: string; text: string }[];
    /** A story scene's other person: the role the people presets cast (the kit man is a "mentor", a pal a "teammate"). */
    otherRole?: Role;
    /** The other person's own look flags (job U: a woman is cast as herself). */
    otherLook?: ActorLook;
    /** A caption for the place and time ("Thursday · 8:40"). */
    where?: string };
  /** Time of day if known (a night match). */
  night?: boolean;
  career?: CareerContext;
}

// ═════════════════════════════════════════════════════════════════════════
// 3. THE PEOPLE LAYER — the agreed interface (people.ts implements it)
// ═════════════════════════════════════════════════════════════════════════

/** What the director asks for when it casts someone. */
export interface ActorSpec {
  id: string;
  role: Role;
  look: Required<Pick<ActorLook, "body" | "skin">> & ActorLook;
  /** Quality tier's choices. */
  outline: number;
  castShadow: boolean;
}

/**
 * One actor. The director poses him every frame, from t alone, in this order:
 *   beginFrame → poseClips → setRoot → pose holds (bones) → reach / hands →
 *   lookAt → setExpression / setBlink / setMouth → endFrame
 * Nothing here may keep state between frames that t does not decide
 * (seek(t) must give the same picture whichever frame came before).
 */
/**
 * Overlap (B5c): while an arm blends onto or off an IK target, the lower arm
 * and the hand follow the upper arm a beat later (their own, later weights),
 * so the shoulder leads and the hand trails, as in a real arm.
 */
export interface ReachLag { lower: number; hand: number }

export interface CutsceneActor {
  readonly id: string;
  readonly root: THREE.Object3D;
  /** Clip names this body can play. */
  clips(): string[];
  clipDuration(name: string): number;
  /** A walk or run's own ground speed on this body (m/s at its natural rate; three3d/stride.ts), when measured. */
  groundSpeed?(name: string): number | undefined;
  /** Bind pose, every weight to 0. */
  beginFrame(): void;
  /** [clip, time, weight][] — sampled now (no internal clock). */
  poseClips(entries: [string, number, number][]): void;
  /** The root on the floor: position (y = floor height) and yaw (radians, 0 faces +z). */
  setRoot(pos: Vec3, yaw: number): void;
  /** A bone by its rig name (Hips, Spine, Spine01, Spine02, neck, Head, LeftArm …). */
  bone(name: string): THREE.Object3D | null;
  /** World point of a body part, now. */
  point(part: BodyPart): THREE.Vector3;
  /** Bend the upper body forward (+) / back (−), radians. */
  lean(rad: number, side?: number): void;
  /** Keep the lowest foot on the floor (clips' legs differ from bodies'). */
  plantFeet(weight: number): void;
  /** Arm IK: the wrist to `wrist` with the hand's fingers along `along`, palm to `palm` (world). */
  reach(hand: "L" | "R", wrist: THREE.Vector3, along: THREE.Vector3 | null, palm: THREE.Vector3 | null, weight: number, pole?: THREE.Vector3, lag?: ReachLag): void;
  /** B5c: turn any arm that went inside his own body (torso, legs, head) back out about the shoulder. Optional. */
  clearArms?(weight: number, skip?: { L?: boolean; R?: boolean }): void;
  /** He wears a coat or the like over his clothes. */
  readonly coat?: boolean;
  /** Where his own trunk is met coming at `p` from in front (metres from `p` along `out`), as he sits or stands now. */
  trunkFront?(p: THREE.Vector3, out: THREE.Vector3): number | undefined;
  /** Leg IK: the ankle to `ankle`, the knee bending towards `pole`. */
  reachFoot(foot: "L" | "R", ankle: THREE.Vector3, weight: number, pole?: THREE.Vector3): void;
  /** Finger shape (a name, or the people layer's own numbers). */
  hand(hand: "L" | "R", pose: HandPose, weight: number): void;
  /**
   * Where a held prop's grip point is in the world, and its axis, for this
   * grip. `pen`: the pen's tip and its barrel's direction (tip → back).
   */
  gripFrame(hand: "L" | "R", grip: HandPose): { pos: THREE.Vector3; axis: THREE.Vector3; up: THREE.Vector3 };
  /** This hand holds a thing of this size this frame (people/grip.ts): the fingers close on it, `weight` of the way, and gripFrame says where it sits. Optional. */
  holding?(hand: "L" | "R", thing: PropGrip, weight: number): void;
  /**
   * Hold a tool as it is really held (B5b): the fingers in `grip`, the grip
   * frame's point on `tip`, its axis along `dir` and its `up` towards `up`
   * (world). Optional: a body without it gets the reach + gripFrame route.
   */
  holdTool?(hand: "L" | "R", grip: HandPose, tip: THREE.Vector3, dir: THREE.Vector3, up: THREE.Vector3, weight: number, pole?: THREE.Vector3): void;
  /** The hand's way now (world): fingers along, palm towards. Optional (hold.ts gripTo blends from it). */
  handFrame?(hand: "L" | "R"): { along: THREE.Vector3; palm: THREE.Vector3 };
  /** Head and neck (and eyes, if it has them) towards a point, `weight` of the way. */
  lookAt(target: THREE.Vector3, weight: number): void;
  setExpression(expr: Expression, amount: number): void;
  setBlink(closed: number): void;
  setMouth(open: number): void;
  /** Small eye movements on top of where he looks (−1..1 across and up), `w` of the way. Optional: a body with no eyes ignores it. */
  setGaze?(x: number, y: number, w?: number): void;
  /** This frame is a whole performance (ClipTrack.raw): an expression moves only the face, never the head. Reset by beginFrame. */
  headFromClip?: boolean;
  /** After everything: world matrices up to date. */
  endFrame(): void;
  /** Style kit hooks (outline, materials). */
  readonly person?: unknown;
  dispose(): void;
}

export interface CutscenePeople {
  create(spec: ActorSpec): Promise<CutsceneActor>;
  dispose(): void;
}

/** Everything a people layer needs to start. */
export interface CutscenePeopleInit {
  T: typeof import("three");
  SkeletonUtils: { clone(o: THREE.Object3D): THREE.Object3D };
  loader: unknown;
  /** "new" = the one body with fingers (Settings → Look → 3D people). */
  body: "new" | "old";
  /** Extra clip files for this scene (CutsceneScript.clipFiles). */
  clipFiles?: string[];
}
