/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * YOUR HAIR ON YOUR 3D PLAYER (the barber, lib/star/barber.ts; Harry, 19 Nov 2026, RUL-UI-013).
 *
 * makePerson3d calls this for YOUR player when your barber's cut is a modelled hairstyle (toonYou().hairLook.mesh):
 * the style's file is loaded (once per page, withMeshopt: RUL-3D-007) and worn with hair.ts addToonHair on the
 * close-cut head the cut is worn on. A cap you already wear presses it in under its crown (accessories.ts capPress).
 * The scalp and beard paint (fade, waves, stubble…) need no file: dressPerson3d reads toonYou().hairLook.cut.
 * Nothing per frame: the hair sits as modelled (a scene may call `yourHairOf(p)?.update(dt)` for the swing).
 */
import type { Person3D } from "../../people3d";
import { subscribeToonYou, toonYou } from "./bodies";
import { toonHairFits, type ToonHair } from "./hairStyles";
import { addToonHair, loadToonHair, type ToonHairOn } from "./hair";
import { allowedCut, isAllowedHead } from "../../people/allowedLooks";
import { withMeshopt } from "../../three3d/meshopt";
import { refreshYourBeard } from "./yourFace";
import { hairGrownOf } from "./hairGrow";

let loaderP: Promise<any> | null = null;
function loader(): Promise<any> {
  loaderP ??= import("three/examples/jsm/loaders/GLTFLoader.js").then(({ GLTFLoader }: any) => withMeshopt(new GLTFLoader()));
  loaderP.catch(() => { loaderP = null; });
  return loaderP;
}

/**
 * The hair each body wears and the style last asked for (a quick run of previews: only the last one is put on).
 * Kept on the body itself, not in this module: the page and the scenes may each load their own copy of this file
 * (it is imported from both), and two copies with two lists put two heads of hair on one man.
 */
type Held = Person3D & { yourHair?: ToonHairOn | null; yourHairWant?: ToonHair | null };
const ON = { get: (p: Person3D) => (p as Held).yourHair ?? undefined, set: (p: Person3D, h: ToonHairOn) => { (p as Held).yourHair = h; }, delete: (p: Person3D) => { (p as Held).yourHair = null; } };
const WANT = { get: (p: Person3D) => (p as Held).yourHairWant, set: (p: Person3D, s: ToonHair | null) => { (p as Held).yourHairWant = s; } };
/** The modelled hair this body wears (yours, or a likeness's; null before it has loaded, or with no modelled style). */
export const yourHairOf = (p: Person3D): ToonHairOn | null => ON.get(p) ?? null;

/**
 * Put a modelled style on this body (default: your barber's, toonYou().hairLook.mesh). Resolves to the hair, or
 * null (no style, or a head it does not fit). A second call with another style takes the first one off.
 */
export async function wearYourHair(T: any, p: Person3D, style: ToonHair | undefined = toonYou().hairLook?.mesh): Promise<ToonHairOn | null> {
  const h = await wearHairOn(T, p, style ?? null);
  if (h) h.mesh.userData.yourHair = true;
  return h;
}

/** Fetch a style before the man who wears it is made, so he has it from the first picture. */
export async function readyHair(style: ToonHair | undefined, head: Parameters<typeof toonHairFits>[0]): Promise<void> {
  if (style && !isAllowedHead(head) && toonHairFits(head)) await loadToonHair(await loader(), style, head as Parameters<typeof loadToonHair>[2]);
}

/**
 * Any person's modelled hairstyle (people3d.ts dressPerson3d with `hairMesh`: a footballer's likeness,
 * lib/star/people/likeness.ts). null takes it off. Same rules as yours: one head of hair per body, the last ask wins.
 */
export async function wearHairOn(T: any, p: Person3D, style: ToonHair | null): Promise<ToonHairOn | null> {
  WANT.set(p, style ?? null);
  const had = ON.get(p);
  if (had && had.hair === style) { const g_ = hairGrownOf(p); if (g_) had.grow(g_.weeks, g_.coily); return had; }
  if (!style || !p.toonHead || isAllowedHead(p.toonHead) || !toonHairFits(p.toonHead)) { had?.dispose(); ON.delete(p); return null; }
  const g = await loadToonHair(await loader(), style, p.toonHead);
  // built again, put away, or another style asked for while it loaded
  if (!p.body.parent || WANT.get(p) !== style) return null;
  const now = ON.get(p);
  if (now && now.hair === style) return now;
  now?.dispose();
  const h = addToonHair(T, p, g, style);
  if (h) ON.set(p, h); else ON.delete(p);
  return h;
}

/**
 * YOUR LOOK, LIVE (the house mirror's Shave / Trim / Tidy, a cut while a place is open): every body of yours a place
 * built is kept here, and when your look changes (setToonYou({ hairLook })) each one on the same head is repainted
 * (the scalp and beard) and its modelled hair swapped, without building him again. A body on another head keeps its
 * look until the place builds him again. Bodies no longer in a scene are dropped.
 * Held weakly (29 Dec 2026): a list that held them kept every body of yours ever built, about 6 MB a match, for ever.
 */
const Weak = (globalThis as unknown as { WeakRef?: new (p: Person3D) => { deref(): Person3D | undefined } }).WeakRef;
type Kept = { deref(): Person3D | undefined };
const LIVE = new Set<{ T: any; at: Kept }>();
const keepWeakly = (p: Person3D): Kept => (Weak ? new Weak(p) : { deref: () => p });
let listening = false;
export function registerYou(T: any, p: Person3D): void {
  LIVE.forEach((e) => { if (!e.at.deref()) LIVE.delete(e); });
  LIVE.add({ T, at: keepWeakly(p) });
  if (listening) return;
  listening = true;
  subscribeToonYou(() => {
    const look = toonYou().hairLook;
    for (const e of Array.from(LIVE)) {
      const p = e.at.deref();
      if (!p) { LIVE.delete(e); continue; }
      let top: any = p.root;
      while (top?.parent) top = top.parent;
      if (!top?.isScene) { LIVE.delete(e); continue; }
      if (!look || look.head !== p.toonHead) continue;
      (p.u as any).uHairCut?.value.set(0, allowedCut(look.head, look.cut).beard, 0, 0);
      refreshYourBeard(e.T, p);
      void wearYourHair(e.T, p, look.mesh).catch(() => null);
    }
  });
}
