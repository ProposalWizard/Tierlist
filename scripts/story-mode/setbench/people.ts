/**
 * THE STORY'S PEOPLE FOR THE LIGHT VIEWER: stand-ins close enough to judge a place by (are both faces readable, who is
 * taller, does the coat show against the wall). The stage has its own cast; nothing in the game reads this file.
 */
import { presetLook, type PeoplePreset, type PersonLookResult } from "@/lib/star/people/presets";
import { womanLook } from "@/lib/star/people/women";
import { ladLook } from "@/lib/star/people/kids";
import type { ActorLook } from "@/lib/star/cutscene/types";

const man = (id: string, p: Partial<PeoplePreset>): PersonLookResult =>
  presetLook({ id: `story-${id}`, name: id, roles: ["staff"], outfit: "casual", heritage: "white", texture: "straight", head: "h3", build: "c2", skin: 1, hair: "brown", grey: 0, cut: "clean", age: 30, coat: "navy", shirt: "grey", tie: "open", trousers: "charcoal", ...p } as PeoplePreset, `story-${id}`, "staff", { exact: true, kit: { shirt: "#f0a11f", trim: "#17181b" } });

const mum = () => { const w = womanLook("mum", "mum", { age: 46, heritage: "white", outfit: "casual" }); w.cloth = "tee"; w.clothColours = { top: "#1b1c1f", trousers: "#17181b", shoes: "#17181b" }; w.womanHair = "highPony"; w.hairColour = "#2b1b12"; w.dress.hair = w.hairColour; return w; };
const cass = () => { const w = womanLook("cass", "sister", { age: 26, heritage: "white", outfit: "hoodie" }); w.clothColours = { top: "#4d5c3a", trousers: "#22314f", shoes: "#17181b" }; w.womanHair = "highPony"; w.hairColour = "#a8501f"; w.dress.hair = w.hairColour; return w; };

const PEOPLE: Record<string, () => PersonLookResult> = {
  you: () => man("you", { build: "c1", head: "h7", texture: "curly", hairMesh: "curlyTop", hair: "darkBrown", skin: 2, heritage: "latin", age: 19, coat: "grey", trousers: "grey" }),
  marv: () => man("marv", { build: "c3", head: "h8", hairMesh: "crew", hair: "ginger", skin: 0, age: 19, coat: "blue", trousers: "charcoal" }),
  dad: () => man("dad", { build: "c2", head: "m3", hairMesh: "thinning", hair: "darkBrown", grey: 0.3, cut: "cleanStubble", age: 48, skin: 1, coat: "navy", trousers: "charcoal", shirt: "grey" }),
  mum, cass,
  len: () => man("len", { build: "c1", head: "m3", hairMesh: "thinning", hair: "fair", grey: 1, age: 71, skin: 0, coat: "tan", trousers: "charcoal", shirt: "cream" }),
  vic: () => man("vic", { build: "c2", head: "m2", heritage: "black", texture: "coily", cut: "as", hair: "black", grey: 0.35, age: 55, skin: 6, coat: "black", trousers: "black", shirt: "white" }),
  ellis: () => man("ellis", { build: "c1", head: "h6", hair: "brown", age: 20, skin: 1, coat: "black", trousers: "black", shirt: "white" }),
  garrity: () => man("garrity", { build: "c2", head: "h3", cut: "bald", hair: "darkBrown", age: 36, skin: 1, coat: "black", trousers: "black" }),
  nicky: () => man("nicky", { build: "c1", head: "h7", hairMesh: "slickBack", hair: "darkBrown", outfit: "suit", age: 39, skin: 2, coat: "blue", trousers: "blue", shirt: "white" }),
  clive: () => man("clive", { build: "c2", head: "m1", hair: "fair", grey: 0.9, outfit: "suit", age: 64, skin: 1, coat: "tan", trousers: "charcoal", shirt: "white", tie: "gold" }),
  keith: () => man("keith", { build: "c2", head: "h9", hairMesh: "receding", hair: "brown", grey: 0.3, age: 52, skin: 1, coat: "burgundy", trousers: "charcoal" }),
  rep1: () => man("rep1", { build: "c1", head: "h5", hair: "brown", outfit: "smart", age: 34, coat: "slate", shirt: "white", trousers: "navy" }),
  rep2: () => man("rep2", { build: "c2", head: "h6", hair: "black", heritage: "southAsian", outfit: "smart", age: 41, skin: 4, coat: "tan", shirt: "white", trousers: "charcoal" }),
};

/** The two of them at eleven, in one kit (the photograph on the fridge). */
const boy = (id: string, hair: string, kidHair: string): ActorLook => {
  const L = ladLook(id, "boy", { outfit: "fan", heritage: id.startsWith("m") ? "white" : "latin" }) as unknown as Record<string, any>, kit = { shirt: "#26407a", trim: "#f0ece0" };
  Object.assign(L, { hairColour: hair, kidHair, scarf: undefined, kit, clothColours: { top: kit.shirt, trim: kit.trim, trousers: "#1b1d22", shoes: "#17181b" } }); L.dress = { ...L.dress, hair, kit };
  return { people: L as never, skin: L.skin, hair } as ActorLook;
};

/** His look, for a cast member with the role "you" (the only role nobody re-casts). Unknown ids: a man in a coat. `kit`: his shirt's colours. */
export function storyLook(id: string, outfit?: string, kit?: { shirt: string; trim: string }): ActorLook {
  if (id === "boy-jamie") return boy("jamie11", "#2b1b12", "curlyTop");
  if (id === "boy-marv") return boy("marv11", "#b4531c", "crew");
  const L = (PEOPLE[id] ?? (() => man(id, {})))();
  if (kit) { L.kit = kit; L.dress = { ...L.dress, kit }; }
  return { people: L, skin: L.skin, hair: L.hairColour, grey: L.grey, outfit: (outfit ?? "casual") as ActorLook["outfit"], ...(kit ? { kit } : {}) };
}
