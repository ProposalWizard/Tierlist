/**
 * EVERY SOUND FILE OF STORY MODE, once: public/sfx/story-*.mp3, made by tools/story-sound/ (public/sfx/STORY-LICENSE.txt).
 * The player reads the lengths from here, the Sound Board its names (lib/star/sfxCatalog.ts), the test checks both
 * against the files. Which one plays where: ./sound.ts. Pure data.
 */
export interface StoryFile {
  /** place: a loop you should only notice when it stops. thing: one event. music: a piece of the score. */
  kind: "place" | "thing" | "music";
  /** Seconds. A place, and music that goes round: the length of one round (the file has 0.25 s more at each end). */
  secs: number;
  /** A thing that is different every time: this many versions, one after the other, in equal parts of the file. */
  takes?: number;
  /** Music that goes round until it is stopped. */
  loop?: true;
  /** What it is, on the Sound Board. */
  label: string;
}

const place = (secs: number, label: string): StoryFile => ({ kind: "place", secs, label });
const thing = (secs: number, label: string, takes?: number): StoryFile => ({ kind: "thing", secs, label, ...(takes ? { takes } : null) });
const music = (secs: number, label: string, loop?: true): StoryFile => ({ kind: "music", secs, label, ...(loop ? { loop } : null) });

export const STORY_FILES = {
  "story-rain-open": place(16, "Rain on grass and mud"),
  "story-rain-roof": place(16, "Rain on a car roof, from inside"),
  "story-air-day": place(16, "Outside on a quiet day"),
  "story-wind": place(16, "Wind over an open field"),
  "story-night": place(16, "Outside at night"),
  "story-lamp": place(10, "One buzzing lamp"),
  "story-fridge": place(12, "A fridge"),
  "story-extractor": place(12, "The chip shop's fan"),
  "story-clock": place(8, "A kitchen clock"),
  "story-pub": place(16, "Low talk in a pub"),
  "story-wash": place(16, "The hose at the car wash"),
  "story-van": place(16, "The van, driving"),
  "story-gap": place(16, "Air through the van's window, an inch down"),
  "story-set": place(14, "A match on a small radio or telly"),
  "story-pipes": place(16, "Pipes in a dressing room"),
  "story-crowd-line": place(16, "Twenty people on a touchline"),
  "story-crowd-small": place(16, "A crowd of a few thousand"),
  "story-crowd-big": place(16, "A crowd of eighty thousand"),

  "story-dog": thing(4, "A dog, not far off", 2),
  "story-birds": thing(9.6, "Birds: four different calls", 4),
  "story-pigeon": thing(3.8, "A wood pigeon"),
  "story-car-wet": thing(8.6, "A car goes by on a wet road", 2),
  "story-bus": thing(6, "A bus pulls in and sighs"),
  "story-train": thing(9, "A train, a long way off"),
  "story-icecream": thing(8.6, "An ice-cream van, streets away"),
  "story-horn": thing(1.22, "A car horn: just once, just quietly"),
  "story-horn-long": thing(2.4, "Somebody leaning on his horn"),
  "story-car-alarm": thing(5.2, "A car alarm"),
  "story-garage": thing(10, "A ball on a garage door (three places), and on the tin roof", 4),
  "story-wire": thing(3, "A ball in a chain-link fence", 2),
  "story-knock": thing(1.9, "The referee knocks on the dressing-room door"),
  "story-door": thing(1.1, "A van door shuts"),
  "story-glass": thing(3.3, "Glasses in a pub", 3),
  "story-fruit-machine": thing(3.4, "A fruit machine, waiting"),
  "story-drip": thing(4, "A drip", 4),
  "story-pipe": thing(3, "A knock in the pipes", 2),
  "story-cutlery": thing(4.2, "Knife, fork, plate", 3),
  "story-scissors": thing(2.2, "Hairdressing scissors", 2),
  "story-flush": thing(4.8, "The upstairs toilet"),
  "story-paper": thing(1.5, "A sheet of paper"),
  "story-tear": thing(1.15, "A page torn out of a notebook"),
  "story-kettle": thing(5, "A kettle being filled"),
  "story-wiper": thing(1, "One stroke of the van's wipers"),
  "story-glovebox": thing(3.2, "The glovebox that won't shut, twice", 2),
  "story-starter": thing(6.4, "The van takes three goes to start"),
  "story-car": thing(5.6, "An old car pulls in, wipers going"),
  "story-window": thing(2, "A car window winds down"),
  "story-boots": thing(1.7, "Boots pulled off in the mud"),
  "story-box": thing(1.3, "The lid of a shoe box"),
  "story-tape": thing(1.35, "Tape torn off a roll"),
  "story-zip": thing(1.7, "A zip, done up slowly, all the way"),
  "story-text": thing(1, "A text arrives"),
  "story-phone": thing(3.6, "A mobile rings on a bench"),
  "story-ringing": thing(2.2, "Ringing out: waiting for him to pick up"),
  "story-chant": thing(4.9, "WHO ARE YA?"),
  "story-shouts": thing(6, "Far shouts at training", 4),
  "story-steps-mud": thing(2, "Footsteps in mud", 4),
  "story-steps-tile": thing(2.2, "Footsteps on tiles", 4),
  "story-steps-road": thing(2, "Footsteps on a wet road", 4),
  "story-steps-soft": thing(1.8, "Footsteps on carpet or grass", 4),
  "story-van-stops": thing(4.6, "A van stops for a football in the road"),
  "story-sash": thing(1.55, "An old window goes up at midnight"),
  "story-light-off": thing(1.7, "The light in the cage goes off on its own"),
  "story-left-foot": thing(8.26, "LEFT FOOT: their song, two words"),
  "story-bar": thing(2.9, "The crossbar"),
  "story-beeps": thing(3, "A phone turned down, and turned up", 2),
  "story-indicator": thing(3.9, "The van's indicator"),
  "story-keys": thing(2.4, "Car keys", 2),
  "story-squeak": thing(1.8, "New boots squeak", 2),
  "story-letterbox": thing(1.6, "A newspaper through a letter box"),
  "story-housephone": thing(2.2, "The house phone"),
  "story-asks-piano": music(16.4, "The question: his half, on the piano"),
  "story-answers-clarinet": music(14.4, "The answer: Marv's half, on the clarinet"),
  "story-asks-clarinet": music(14.4, "The question, on Marv's clarinet"),
  "story-answers-piano": music(16.4, "The answer, on Jamie's piano"),
  "story-each": music(44.28, "Half each: the whole tune, one after the other, then together"),
  "story-pair": music(31.65, "The pair of you: both halves at once"),
  "story-hiding": music(12, "Hiding something: a held low note and a clock", true),
  "story-walkout": music(18.5, "The walk out"),
  "story-under": music(16, "Under a big match: a drum like a heart", true),
  "story-stab": music(3.6, "The paper lands: one hit"),
  "story-dad": music(31, "Dad says it: strings, barely there"),
} satisfies Record<string, StoryFile> as Record<string, StoryFile>;

export type Loop =
  | "rain-open" | "rain-roof" | "air-day" | "wind" | "night" | "lamp" | "fridge" | "extractor" | "clock" | "pub" | "wash" | "van" | "gap" | "set"
  | "pipes" | "crowd-line" | "crowd-small" | "crowd-big";
export const LOOP_NAMES = Object.keys(STORY_FILES).filter((k) => STORY_FILES[k].kind === "place").map((k) => k.slice(6) as Loop);
/** Seconds of itself a loop has before and after the part that goes round (tools/story-sound/kit.py PRE). */
export const LOOP_PAD = 0.25;
