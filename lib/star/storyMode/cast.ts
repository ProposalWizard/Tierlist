/**
 * THE CAST: who looks like what, the same in every scene, and what each wears in it (the table in
 * docs/handoffs/2026-12-25-build/6-story-mode.md). A person's head, hair, skin and face never change; his clothes come
 * from the scene. Real clothes are lib/star/style3d/toon/clothes; coats, caps, glasses and scarves are storyWear.ts.
 * See them all: /star-story-mode-dev?page=cast.
 */
import type { ActorLook, CastMember, Role } from "../cutscene/types";
import { presetLook, type PeoplePreset, type PersonLookResult } from "../people/presets";
import { allowedOwnHair } from "../people/allowedLooks";
import { WOMAN_HAIR_INFO, womanLook, type WomanHair, type WomanLookOptions, type WomanRole } from "../people/women";
import type { FaceName } from "../life/talkFeel";
import type { FaceId } from "../style3d/toon/faceId";
import type { ClothColours, ClothKind } from "../style3d/toon/clothes";
import { NUMBER } from "./match/teams";
import { wearExtras, type Extra } from "./storyWear";

/** The invented clubs' colours, one place for all of them (shirts on people match shirts in hands). */
export const CLUB = {
  city: { shirt: "#f0a11f", trim: "#17181b", shorts: "#17181b", socks: "#f0a11f" },
  stanmere: { shirt: "#c3272f", trim: "#f3f0e8", shorts: "#f3f0e8", socks: "#c3272f" },
  dunmere: { shirt: "#eeece6", trim: "#23262c", shorts: "#23262c", socks: "#eeece6" },
  ashcombe: { shirt: "#1f7a4a", trim: "#f0efe6", shorts: "#f0efe6", socks: "#1f7a4a" },
  // (paint, not what you see: the talking scenes' soft light lifts a dark blue to royal. This one comes out as an old navy)
  feathers: { shirt: "#1f2a41", trim: "#cfcbbd", shorts: "#182031", socks: "#1f2a41" },
  redlion: { shirt: "#6d1f26", trim: "#e8dcc4", shorts: "#241a1c", socks: "#6d1f26" },
} as const;
export type ClubId = keyof typeof CLUB;

export interface Wear { cloth: ClothKind; colours?: ClothColours; kit?: { club: ClubId; number?: number }; on?: Extra[] }
interface Man { man: Partial<PeoplePreset> & Pick<PeoplePreset, "heritage" | "texture" | "head" | "build" | "skin" | "hair" | "age">; face?: Partial<Omit<FaceId, "shape">> & { shape?: Partial<FaceId["shape"]> } }
/** Mum, Cass and the reporter keep the face they have had from the start, not a new woman's (30 Dec 2026, until Harry picks). */
const OLD_FACE = ["w1"] as const;
interface Woman { woman: WomanRole; opts: WomanLookOptions; hair: WomanHair; colour: string; face?: Man["face"] }
type Who = (Man | Woman) & { role: Role; wear: (s: WearScene) => Wear };
/** What the clothes depend on. */
export interface WearScene { id: string; chapter: number; place: string; flags?: Record<string, unknown> }

const JOGGERS = "#2b2f37", TRAINERS = "#e9e7e1", BLACK = "#17181b";
const hoodie = (top: string, trousers = JOGGERS, shoes = TRAINERS): Wear => ({ cloth: "hoodie", colours: { top, trousers, shoes } });
const kit = (club: ClubId, number?: number): Wear => ({ cloth: "kit", kit: { club, number } });
const CITY_TOP: Wear = { cloth: "tracksuit", colours: { top: "#1c1e23", trim: CLUB.city.shirt, trousers: "#1c1e23", shoes: "#e9e7e1" }, kit: { club: "city" } };
const APRON = { kind: "apron", color: "#1f4632", color2: "#2b5b42" } as const;
const suit = (coat: string, shirt: string, tie: string, trousers: string, shoes = BLACK): Wear => ({ cloth: "suit", colours: { top: coat, inner: shirt, trim: tie, trousers, shoes } });
const onPitch = (s: WearScene) => s.place === "tunnel" || s.place === "pitch";
/** The evening at the Rec in chapter 6: back in the Feathers' shirts ("He writes one name on the sheet. 9. M. DEVLIN."). */
const recAgain = (s: WearScene) => s.place === "rec" && s.chapter === 6;

export const PEOPLE: Record<string, Who> = {
  you: {
    role: "you", man: { heritage: "white", texture: "wavy", head: "h5", build: "c1", skin: 2, hair: "darkBrown", age: 19 },
    face: { freckles: 0, eyeShape: "almond", iris: "#5a3518" },
    wear: (s) => {
      if (recAgain(s)) return kit("feathers", NUMBER.recYou);
      if (onPitch(s) || ["nine", "photo", "nobody"].includes(s.id)) return kit("city", NUMBER.you);
      if (["training-ground", "dressing-room", "canteen", "press-room"].includes(s.place) || ["paper", "meeting", "vic2", "banned"].includes(s.id)) return CITY_TOP;
      if (s.id === "grill") return { cloth: "shirt", colours: { top: "#dfe3e8", trousers: "#20242c", shoes: "#2a1d15" } };
      return hoodie("#8b9097");
    },
  },
  marv: {
    role: "teammate", man: { heritage: "white", texture: "curly", head: "h1", build: "c3", skin: 1, hair: "ginger", cut: "as", age: 19 },
    face: { freckles: 1, mouthW: 1.02, mouthDy: 0, eyeShape: "round", iris: "#4c84bc", blush: 0.6, shape: { chinLen: 0.003, faceLen: -0.001, chinW: 0.06, chinZ: 0.004, full: 0.001, lips: 0 }, beardStyle: "none", beardCheek: 0, beardChin: 0, beardMous: 0, beardDensity: 0 },
    wear: (s) => {
      if (s.place === "rec") return kit("feathers", NUMBER.recMarv);
      // chapter 1: "He's got a clean shirt on under the apron. It's been ironed." His phone's in a freezer bag in its pocket.
      if (s.chapter === 1 && s.place === "carwash") return { cloth: "shirt", colours: { top: "#d6e2ee", trousers: "#2b2f37", shoes: "#2a2c31" }, on: [{ ...APRON, phone: true }] };
      if (s.place === "carwash") return { cloth: "polo", colours: { top: "#24513a", trim: "#e8dcc4", trousers: "#2b2f37", shoes: "#2a2c31" }, on: [APRON] };
      if (s.id === "end-each") return kit("city", NUMBER.marvCity);
      if (s.id === "end-other") return kit("stanmere", NUMBER.marvStanmere);
      if (["quiz", "nine", "five", "secondhalf"].includes(s.id)) return s.id === "quiz" || s.id === "nine" ? CITY_TOP : kit("city", NUMBER.marvCity);
      // (he is in the tunnel either way: behind you in the new boots, or in the other line)
      if (["tunnel3", "steps", "book"].includes(s.id)) return s.flags?.marvClub === "city" ? kit("city", NUMBER.marvCity) : kit("stanmere", NUMBER.marvStanmere);
      if (s.chapter >= 6) return hoodie("#3e5c46", JOGGERS, "#9c3b2e");
      return hoodie("#6b4a33", "#31343c", "#3d5f8c");
    },
  },
  dad: {
    role: "family", man: { heritage: "white", texture: "wavy", head: "h15", build: "c2", skin: 2, hair: "darkBrown", grey: 0.1, cut: "as", age: 48 },
    face: { underEye: 0.6, beardStyle: "full", beardCheek: 1, beardChin: 1, beardMous: 1, beardDensity: 1, beardLen: 0.5, iris: "#6b4424", eyeUp: 0.0089, eyeLow: 0.0056, eyeW: 0.0176, hood: 0.5, socket: 0.45, shape: { skullW: 0.03, skullH: -0.01, faceW: -0.035, taper: 0, chinW: 0.05, full: -0.001 } },
    wear: () => ({ ...suit("#2b3341", "#7d8794", "#7d8794", "#33363d", "#3a2a1e"), on: [{ kind: "coat", color: "#2b3341", shirt: "#7d8794", long: 0.45 }] }),
  },
  mum: {
    role: "family", woman: "mum", opts: { age: 46, heritage: "white", outfit: "tabard", only: OLD_FACE }, hair: "manBun", colour: "#2b1b12",
    wear: () => ({ cloth: "tee", colours: { top: "#1b1c20", trousers: "#1b1c20", shoes: "#e9e7e1" } }),
  },
  cass: {
    role: "family", woman: "sister", opts: { age: 26, heritage: "white", outfit: "hoodie", only: OLD_FACE }, hair: "highPony", colour: "#865036", face: { freckles: 0.9, iris: "#4c84bc" },
    wear: () => ({ cloth: "hoodie", colours: { top: "#4f5c3c", trousers: "#22314f", shoes: "#2a2c31" }, on: [{ kind: "coat", color: "#4f5c3c", hood: true, zipped: true, trim: "#c2a57a", long: 0.2 }, { kind: "lanyard", color: "#3f7fb0" }] }),
  },
  len: {
    role: "mentor", man: { heritage: "white", texture: "straight", head: "h6", build: "c1", skin: 1, hair: "fair", grey: 1, cut: "as", age: 71 },
    face: { age: 1, underEye: 0.9, iris: "#8292a0", brow: "#8d8e90", hood: 0.8, beardStyle: "full", beardMous: 1, beardCheek: 1, beardChin: 1, beardDensity: 1, beardLen: 0.5 },
    wear: () => ({ ...suit("#b7a078", "#e4dcc8", "#6d4a3a", "#5a4c3c", "#3a2a1e"), on: [{ kind: "coat", color: "#b7a078", shirt: "#e4dcc8", belt: "#a68f66", long: 0.48 }, { kind: "flat-cap", color: "#7a6a52" }, { kind: "glasses" }] }),
  },
  vic: {
    role: "manager", man: { heritage: "black", texture: "coily", head: "h22", build: "c2", skin: 6, hair: "black", grey: 0.1, cut: "as", age: 55 },
    face: { age: 0.7, iris: "#2a170c" },
    wear: () => ({ cloth: "tracksuit", colours: { top: "#1c1e23", trim: CLUB.city.shirt, trousers: "#1c1e23", shoes: BLACK }, kit: { club: "city" }, on: [{ kind: "coat", color: "#1c1e23", zipped: true, trim: CLUB.city.shirt, long: 0.24 }] }),
  },
  ellis: {
    role: "teammate", man: { heritage: "white", texture: "straight", head: "h6", build: "c1", skin: 1, hair: "fair", cut: "clean", age: 20 },
    face: { eyeShape: "narrow", browStyle: "angled", iris: "#7da8cf", freckles: 0 },
    wear: (s) => (onPitch(s) ? kit("city", NUMBER.ellis) : CITY_TOP),
  },
  garrity: {
    role: "teammate", man: { heritage: "white", texture: "straight", head: "h6", build: "c2", skin: 1, hair: "brown", cut: "as", age: 36 },
    face: { beardStyle: "full", beardCheek: 1, beardChin: 1, beardMous: 1, beardDensity: 1, beardLen: 1 },
    wear: (s) => ({ ...(onPitch(s) ? kit("city", NUMBER.garrity) : CITY_TOP), on: [{ kind: "strap", color: "#23262c" }] }),
  },
  nicky: {
    role: "agent", man: { heritage: "white", texture: "straight", head: "h17", build: "c1", skin: 2, hair: "black", cut: "as", age: 41 },
    face: { eyeShape: "narrow", age: 0.2 },
    wear: () => ({ ...suit("#2c5fb8", "#f3f0ec", "#f3f0ec", "#2c5fb8", "#6b3f22"), on: [{ kind: "collar", color: "#2c5fb8", shirt: "#f3f0ec" }, { kind: "sunglasses-up" }] }),
  },
  clive: {
    role: "chairman", man: { heritage: "white", texture: "straight", head: "h21", build: "c3", skin: 0, hair: "fair", grey: 0.95, cut: "clean", age: 66 },
    face: { brow: "#6f7074" },
    wear: () => ({ ...suit("#b58a58", "#eef0f2", CLUB.city.shirt, "#2a2c33"), on: [{ kind: "coat", color: "#b58a58", shirt: "#eef0f2", tie: CLUB.city.shirt }] }),
  },
  tull: {
    role: "manager", man: { heritage: "white", texture: "straight", head: "h6", build: "c2", skin: 2, hair: "darkBrown", grey: 0.1, cut: "as", age: 57 },
    face: { beardStyle: "full", beardMous: 1, beardCheek: 1, beardChin: 1, beardDensity: 1, beardLen: 0.7, age: 0.7 },
    wear: () => ({ cloth: "tracksuit", colours: { top: "#131417", trim: "#131417", trousers: "#1b1c20", shoes: BLACK }, on: [{ kind: "coat", color: "#131417", zipped: true, padded: true, long: 0.5 }] }),
  },
  keith: {
    role: "fan", man: { heritage: "white", texture: "straight", head: "h4", build: "c2", skin: 0, hair: "fair", grey: 0.5, cut: "as", age: 58 },
    face: { noBun: true, beardStyle: "full", beardCheek: 1, beardChin: 1, beardMous: 1, beardDensity: 1, beardLen: 0.6 },
    wear: () => ({ cloth: "polo", colours: { top: "#6d1f26", trim: "#e8dcc4", trousers: "#2b2f37", shoes: BLACK } }),
  },
  baz: {
    role: "fan", man: { heritage: "mena", texture: "wavy", head: "h6", build: "c2", skin: 3, hair: "black", cut: "as", age: 45 },
    wear: () => ({ cloth: "polo", colours: { top: "#24513a", trim: "#e8dcc4", trousers: "#2b2f37", shoes: "#2a2c31" }, on: [{ kind: "cap", color: "#e3b52c" }, APRON] }),
  },
  rep1: {
    role: "journalist", man: { heritage: "southAsian", texture: "straight", head: "h2", build: "c1", skin: 4, hair: "black", age: 33 },
    wear: () => ({ cloth: "press", colours: { top: "#c9d9ec", trousers: "#2a2f3a", shoes: "#2a1d15" } }),
  },
  rep2: {
    role: "journalist", woman: "reporter", opts: { age: 44, heritage: "white", outfit: "work", only: OLD_FACE }, hair: "manBun", colour: "#5a3a22",
    wear: () => ({ cloth: "press", colours: { top: "#efe6d2", trousers: "#33363d", shoes: "#2a1d15" } }),
  },
  ref: {
    role: "teammate", man: { heritage: "white", texture: "straight", head: "h4", build: "c1", skin: 1, hair: "darkBrown", cut: "as", age: 40 },
    wear: () => ({ cloth: "kit", kit: { club: "city" }, colours: { top: "#16181d", trim: "#e9e7e1" } }),
  },
  steward: {
    role: "fan", man: { heritage: "black", texture: "coily", head: "h1", build: "c2", skin: 5, hair: "black", cut: "as", age: 48 },
    wear: () => ({ cloth: "fan", colours: { top: "#f26a1b", trim: "#f4f3ee", trousers: "#22252c", shoes: BLACK } }),
  },
};
/**
 * HOW HIS FACE RESTS. Marv is the one with the easy grin: a question or a joke of his is never said with a frown, until
 * the scenes where he knows, or has just been told. A face the script has written always wins.
 */
const HURT = /^(reveal-|stool|hut|monday|wall-(list|denied|named|end)|cage-empty|bonnet|garages|goalmouth|asked|other-half|end-other)/;
const DRY: Partial<Record<FaceName, [FaceName, number]>> = { neutral: ["smile", 0.34], focused: ["smile", 0.42], determined: ["smirk", 0.55], angry: ["grin", 0.5], tense: ["smirk", 0.5], disappointed: ["smirk", 0.45] };
export function easy(id: string, scene: string, face: FaceName, amount: number): { face: FaceName; amount: number } {
  const to = id === "marv" && !HURT.test(scene) ? DRY[face] : undefined;
  return to ? { face: to[0], amount: to[1] } : { face, amount };
}
export const CAST_IDS = Object.keys(PEOPLE);

const mended = (f: FaceId, o: Man["face"]): FaceId => (o ? { ...f, ...o, shape: { ...f.shape, ...o.shape } } as FaceId : f);
const LOOKS = new Map<string, PersonLookResult>();

/** His head, hair, skin and face: made once. */
function personOf(id: string): PersonLookResult {
  const had = LOOKS.get(id), p = PEOPLE[id] ?? PEOPLE.rep1;
  if (had) return had;
  let L: PersonLookResult;
  if ("woman" in p) {
    const W = womanLook(`story-${id}`, p.woman, p.opts);
    const hair = allowedOwnHair(W.woman, p.hair);   // (a new woman's hair is part of her head: her own)
    L = { ...W, womanHair: hair, hairStyle: WOMAN_HAIR_INFO[hair].word, hairColour: p.colour, faceId: mended({ ...W.faceId, brow: p.colour }, p.face), dress: { ...W.dress, hair: p.colour } } as PersonLookResult;
  } else {
    const full: PeoplePreset = { id: `story-${id}`, name: id, outfit: "casual", roles: ["staff"], grey: 0, cut: "as", coat: "navy", shirt: "white", tie: "open", ...p.man };
    const M = presetLook(full, `story-${id}`, "staff", { exact: true });
    L = { ...M, faceId: mended(M.faceId, p.face) };
  }
  LOOKS.set(id, L);
  return L;
}

/** What he wears in this scene. */
export const wearOf = (id: string, s: WearScene): Wear => (PEOPLE[id] ?? PEOPLE.rep1).wear(s);

/** One person of a scene, for a cut-scene script. */
export function castMember(id: string, s: WearScene, over: Partial<Wear> = {}): CastMember {
  const p = PEOPLE[id] ?? PEOPLE.rep1, L = personOf(id), w: Wear = { ...wearOf(id, s), ...over };
  const k = w.kit ? { ...CLUB[w.kit.club] } : undefined;
  const c = w.colours ?? {};
  // the painted clothes under the real ones take the same colours (the kit's pattern, crest and number come from them)
  const plain = { coat: c.top ?? "#8b9097", trousers: c.trousers ?? JOGGERS, shirt: c.inner ?? c.trim ?? "#eef0f2", tie: c.trim ?? c.inner ?? "#eef0f2", shoes: c.shoes ?? TRAINERS };
  const isKit = w.cloth === "kit";
  // on his feet: his socks (sliders), the one old pair the two of them share (black under a lot of mud), or a club's clean black ones
  const feet = w.on?.some((x) => x.kind === "sliders") ? k?.socks : id === "marv" || w.kit?.club === "feathers" || w.kit?.club === "redlion" ? "#3a322b" : "#141416";
  const people = {
    ...L, outfit: isKit ? "kit" : w.cloth === "suit" ? "suit" : w.cloth === "tracksuit" ? "tracksuit" : "casual", kit: isKit ? k : undefined, suit: isKit ? undefined : plain,
    dress: { ...L.dress, kit: isKit ? k : undefined, suit: isKit ? undefined : plain, accessories: isKit ? [{ slot: "boots", color: feet }] : [] },
  } as PersonLookResult;
  if ("woman" in p) Object.assign(people, { cloth: w.cloth, clothColours: c, tabard: id === "mum" ? { color: "#141519", trim: "#3a3c44" } : undefined, scarf: undefined });
  const look: ActorLook = {
    body: "player", people, cloth: { kind: w.cloth, colours: w.colours }, kit: isKit ? { shirt: c.top ?? k!.shirt, trim: c.trim ?? k!.trim } : undefined,
    number: isKit ? w.kit?.number ?? null : null, accessories: [], outfit: isKit ? "kit" : w.cloth === "suit" ? "suit" : w.cloth === "tracksuit" ? "tracksuit" : "casual",
    ...("woman" in p ? { female: true } : null),
    ...(w.on?.length ? { extras: wearExtras(w.on) } : null),
  };
  return { id, role: p.role, look };
}
