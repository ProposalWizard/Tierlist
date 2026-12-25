/**
 * THE STORY CUT-SCENE LIBRARY: ids and words only (no three.js, no generator), so the story checker
 * (lib/star/life/validateArcs.ts) and the check script can read it cheaply. The scenes themselves are
 * made by storyScenes.ts on the one system (generateScript → storyBeats.ts).
 *
 * A story's choice names one of these with "cutscene": "<id>" (docs/plans/CUTSCENE_MOMENTS.md).
 * Never rename an id once a story uses it.
 */
import type { EventKind, LocationId, Role } from "./types";

export interface StorySceneInfo {
  id: string;
  name: string;
  /** everyday: a short moment any story can use. big: the moments that deserve it (unlocks.ts cs-*). */
  size: "everyday" | "big";
  /** The event kind the generator plays (storyBeats.ts STORY_PLANS). */
  kind: EventKind;
  /** Which kind of choice it fits, in words (the moments doc lists these). */
  fits: string;
  /** How it is built: real (sets, props and people all exist), smallest (the smallest real version), still (a still-life). */
  build: "real" | "smallest" | "still";
  /** A hand-over only: what changes hands, who gives it (else the story's other person gives it to you),
   *  who the other person is when the story's speaker is not the one there, and where, when the story's
   *  own place has no set of its own. One id per thing, so a story can never show the wrong one. */
  handOver?: { item: "watch" | "medal" | "shirt" | "scarf"; youGive?: true; otherRole?: Role; at?: LocationId };
  /** What it still lacks, in plain words (the big ones). */
  missing?: string;
}

export const STORY_SCENES_INFO: StorySceneInfo[] = [
  // ── everyday ──
  { id: "cs-drive-call", name: "Driving, on the phone", size: "everyday", kind: "story-drive", build: "real", fits: "a phone call you take or make; ringing someone back; a call on the way in (the call's first line or two as captions, hands-free)" },
  { id: "cs-drive-past", name: "Driving past", size: "everyday", kind: "story-drive", build: "real", fits: "not turning up, driving on, leaving it; a look out of the window at the ground as you pass" },
  { id: "cs-car-park", name: "Pulling into the car park", size: "everyday", kind: "story-car-park", build: "real", fits: "going in early, turning up, arriving for a big day; someone waiting in the car park" },
  { id: "cs-dressing-room", name: "Into the dressing room", size: "everyday", kind: "story-dressing-room", build: "real", fits: "facing the lads, going back in, a first day, telling the squad" },
  { id: "cs-sofa-text", name: "A text on the sofa", size: "everyday", kind: "story-sofa", build: "real", fits: "a text you send or get; staying in; a night at home; thinking it over" },
  { id: "cs-canteen", name: "The canteen table", size: "everyday", kind: "story-canteen", build: "real", fits: "sitting with someone at lunch; making up; a quiet word kept short (a mug pushed across, a nod)" },
  { id: "cs-pub-corner", name: "The pub corner", size: "everyday", kind: "story-pub", build: "real", fits: "a pint with a pal, an old team-mate, family; buying the round; going for one" },
  { id: "cs-tunnel", name: "The tunnel before kick-off", size: "everyday", kind: "story-tunnel", build: "real", fits: "playing anyway, a big game, keeping a promise on the pitch, standing alone before it" },
  { id: "cs-physio-room", name: "The physio room", size: "everyday", kind: "story-physio", build: "real", fits: "an injury, playing through it or not, owning up to the knee, the physio's verdict" },
  { id: "cs-doorstep", name: "A doorstep visit", size: "everyday", kind: "story-doorstep", build: "real", fits: "going round to someone's house, someone turning up at yours, an apology at the door" },
  { id: "cs-kit-room", name: "The kit room", size: "everyday", kind: "story-kit-room", build: "real", fits: "the kit man, a shirt or boots handed over, your name on a peg" },
  { id: "cs-bench", name: "On the touchline", size: "everyday", kind: "story-bench", build: "real", fits: "going on as a sub, being sent on, the gaffer's call, taking the chance" },
  { id: "cs-park-walk", name: "A walk in the park", size: "everyday", kind: "story-park", build: "real", fits: "a walk with family, a partner or a pal; clearing your head; a hard thing said walking" },
  { id: "cs-hand-over", name: "Pressed into your hand", size: "everyday", kind: "story-hand-over", build: "real", fits: "he gives you his WATCH, and only a watch: another thing has its own id below, and a thing with no id gets no film", handOver: { item: "watch" } },
  { id: "cs-hand-over-medal", name: "The medal in your hand", size: "everyday", kind: "story-hand-over", build: "real", fits: "he gives you a medal", handOver: { item: "medal", at: "garden" } },
  { id: "cs-hand-over-shirt", name: "You give him your shirt", size: "everyday", kind: "story-hand-over", build: "real", fits: "you give someone your match shirt", handOver: { item: "shirt", youGive: true, at: "pitch" } },
  { id: "cs-hand-over-scarf", name: "A scarf for you", size: "everyday", kind: "story-hand-over", build: "real", fits: "a fan gives you a scarf", handOver: { item: "scarf", otherRole: "fan", at: "training-ground" } },
  { id: "cs-handshake", name: "A handshake", size: "everyday", kind: "story-handshake", build: "real", fits: "agreeing, making a deal, making up, saying yes, thanking someone" },
  { id: "cs-quiet-moment", name: "Standing quietly", size: "everyday", kind: "story-quiet", build: "real", fits: "a farewell, a remembrance, a funeral: people standing quietly, heads bowed; never acted out, nothing said" },
  // ── the big ones (unlocks.ts) ──
  { id: "cs-anthem", name: "The anthem", size: "big", kind: "anthem", build: "real", fits: "a first cap, a call-up kept, playing for your country" },
  { id: "cs-legend-handshake", name: "The legend's handshake", size: "big", kind: "legend-handshake", build: "real", fits: "meeting a club legend, his blessing, a first goal for him" },
  { id: "cs-number-retired", name: "Your number, retired", size: "big", kind: "number-retired", build: "real", fits: "your last home game, your number retired, a farewell honour" },
  { id: "cs-testimonial-walkout", name: "The testimonial walk-out", size: "big", kind: "testimonial-walkout", build: "real", fits: "a testimonial or charity game played; walking out with family" },
  { id: "cs-guard-of-honour", name: "The guard of honour", size: "big", kind: "guard-of-honour", build: "real", fits: "the title won, a farewell, both teams clapping you out" },
  { id: "cs-trophy-parade", name: "The open-top bus", size: "big", kind: "trophy-parade", build: "smallest", fits: "a league title or a cup won with the club",
    missing: "the bus is parked: it does not drive a route; one street by the ground (no town centre, no route); the crowd are simple figures, not people" },
  { id: "cs-statue-unveiling", name: "The unveiling", size: "big", kind: "statue-unveiling", build: "smallest", fits: "your statue; a legend's honour at the end",
    missing: "the statue is a simple bronze figure, not your own body and face; the sheet drops away rather than being pulled as cloth; no stadium front, the street by the ground stands in" },
];

export const STORY_SCENE_IDS = new Set(STORY_SCENES_INFO.map((s) => s.id));
export const storySceneInfo = (id: string) => STORY_SCENES_INFO.find((s) => s.id === id);
