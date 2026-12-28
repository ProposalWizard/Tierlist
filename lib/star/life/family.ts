/**
 * YOUR DAD AND YOUR BROTHER LOOK LIKE YOUR FAMILY (25 Dec 2026). They were cast from the men in the stand by the hash of
 * an id, so your dad could be a fair-haired lad of nineteen in a line that says he is older than you notice. Now each has
 * your skin and your hair colour: your dad in his fifties and going grey, your brother a few years older than you. Used by the live talks (talk3d.ts).
 */
import { MANAGER_HAIR_COLOURS } from "../managerFace";
import { SKIN_TONES } from "../playerIdentity";
import { presetLook, type HairId, type Heritage, type PeoplePreset } from "../people/presets";
import type { ActorLook } from "../cutscene/types";

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const apart = (a: string, b: string) => { const p = rgb(a), q = rgb(b); return p.reduce((s, v, i) => s + (v - q[i]) ** 2, 0); };

/** His look in a talk, or null when he is not a man of your family. `skin` and `hair` are yours. */
export function familyLook(lifeRole: string, skin: string, hair: string): ActorLook | null {
  if (lifeRole !== "dad" && lifeRole !== "brother") return null;
  const dad = lifeRole === "dad";
  const tone = SKIN_TONES.reduce((b, t, i) => (apart(t.hex, skin) < apart(SKIN_TONES[b].hex, skin) ? i : b), 0);
  const heritage: Heritage = tone <= 2 ? "white" : tone <= 4 ? "mixed" : "black";
  const coily = heritage !== "white";
  // (a hair dyed blue is not in the family: the nearest real colour is)
  const hairId = (Object.keys(MANAGER_HAIR_COLOURS) as HairId[]).reduce((b, k) => (apart(MANAGER_HAIR_COLOURS[k], hair) < apart(MANAGER_HAIR_COLOURS[b], hair) ? k : b), "brown" as HairId);
  const man: PeoplePreset = {
    id: `family-${lifeRole}`, name: dad ? "Dad" : "Brother", outfit: "casual", roles: ["fan"], heritage, texture: coily ? "coily" : "straight", skin: tone, hair: hairId,
    ...(dad
      ? { head: coily ? "h3" : "m3", build: "c2", grey: 0.45, age: 54, cut: coily ? "as" : "cleanStubble", ...(coily ? {} : { hairMesh: "thinning" }), coat: "green", shirt: "paleBlue", tie: "open", trousers: "charcoal" }
      : { head: coily ? "h7" : "h9", build: "c1", grey: 0, age: 24, cut: "clean", coat: "blue", shirt: "white", tie: "open", trousers: "black" }),
  } as PeoplePreset;
  const L = presetLook(man, `family-${lifeRole}`, "fan", { exact: true });
  // his own clothes: a shirt for your dad, a hoodie for your brother (the painted clothes under them in the same colours, so no
  // coat sleeve shows on a bare arm)
  const c = dad ? { top: "#5f7a94", trousers: "#2b2f37", shoes: "#2a1d15" } : { top: "#2f4a3c", trousers: "#22252c", shoes: "#e9e7e1" };
  const suit = { coat: c.top, trousers: c.trousers, shirt: "#eef0f2", tie: "#eef0f2", shoes: c.shoes };
  return {
    body: "player", outfit: "casual", number: null, accessories: [], cloth: { kind: dad ? "shirt" : "hoodie", colours: c },
    people: { ...L, suit, kit: undefined, dress: { ...L.dress, suit, kit: undefined, accessories: [] } },
  } as ActorLook;
}
