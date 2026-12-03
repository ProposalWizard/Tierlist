/**
 * THE PEOPLE OPTIONS TEST (3 Dec 2026, docs/plans/PEOPLE_OPTIONS.md). Harry on the physio room still: "I hate
 * this model". The same story place drawn with each person option the game has, for a sheet of stills.
 * TEST PAGE ONLY: /star-life-dev?place=…&ppl=A|B|C|D|E (&pshot=front: waist up, face to camera). The game
 * never passes this, so its people are unchanged.
 */
export interface PeopleTest {
  /** toon: Style A (the game's). human: "3D body: Human". old: "Player style: Old" (the plain one body). */
  body: "toon" | "human" | "old";
  /** Outline thickness in metres (unset: the place's own; 0: none). */
  outline?: number;
  /** Style A only: the cloth's second tone (shader uCloth.w), 0..1. */
  clothForm?: number;
  /** The standing idle everyone but you plays (unset: his own by id). */
  idle?: "idle" | "idle_relaxed" | "idle_relaxed_m";
  /** A fixed close camera on the first person of the place (window.__peopleShot(kind) changes it on the page). */
  shot?: "front" | "three" | "side" | "head" | "full";
  /** The place's people are these people presets (lib/star/people/presets.ts ids), exactly as written, all on the first spot
   *  (window.__peopleShot(kind, i) shows one at a time). */
  presets?: string[];
  /** WOMEN OPTIONS (docs/plans/WOMEN_REBUILD.md, ?wopt=A|B): A her Style A body (the game's); B the MakeHuman human set to female. */
  women?: "A" | "B";
  /** The first woman's hairstyle and heritage instead of her own (?whair=, ?wher=): the same woman with each style. */
  womanHair?: string;
  womanHeritage?: string;
}
export const PEOPLE_TESTS: Record<string, { name: string; test: PeopleTest }> = {
  A: { name: "Current (Style A)", test: { body: "toon" } },
  B: { name: "3D body: Human", test: { body: "human" } },
  C: { name: "Player style: Old", test: { body: "old" } },
  D: { name: "Style A with fixes", test: { body: "toon", outline: 0.003, clothForm: 1, idle: "idle_relaxed" } },
  E: { name: "Human, no outline", test: { body: "human", outline: 0 } },
};
export function peopleTestFromUrl(q: URLSearchParams): PeopleTest | undefined {
  const t = PEOPLE_TESTS[(q.get("ppl") ?? "").toUpperCase()];
  if (!t) return undefined;
  const shot = q.get("pshot") as PeopleTest["shot"] | null;
  const idle = q.get("pidle") as PeopleTest["idle"] | null;
  return { ...t.test, ...(shot ? { shot } : {}), ...(idle ? { idle } : {}), ...(q.get("pset") ? { presets: q.get("pset")!.split(",") } : {}),
    ...(q.get("wopt") ? { women: q.get("wopt")!.toUpperCase() as PeopleTest["women"] } : {}), ...(q.get("whair") ? { womanHair: q.get("whair")! } : {}), ...(q.get("wher") ? { womanHeritage: q.get("wher")! } : {}) };
}
