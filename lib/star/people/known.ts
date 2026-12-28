/**
 * WHO IS WHO: what the career knows about each real person, by his id, so a scene that only has the id still gives him the
 * same head, skin and hair as every other screen (allowedLooks.ts wholeLook reads it where a caller leaves a fact out).
 * The game page hands in the squads whenever they change; nothing here is saved. Harry, 28 Dec 2026: "when it comes to cut
 * scenes and walking around they always look different" (RUL-3D-030).
 */
export interface KnownPerson { nation?: string | null; age?: number; position?: string }

const known = new Map<string, KnownPerson>();
/** A list that only has a name and a club (the awards, the Ballon d'Or): those words → his squad id. */
const named = new Map<string, string>();

/** The people of a squad (yours or a league club's). Facts that are missing stay missing: they are never guessed here. */
export function knowPeople(list: readonly { id: string; name?: string; position?: string; nationality?: string; nation?: string; age?: number }[] | null | undefined, club?: string): void {
  for (const p of list ?? []) if (p?.id) {
    known.set(p.id, { nation: p.nationality ?? p.nation, age: p.age, position: p.position });
    if (club && p.name) { named.set(`${p.name}|${club}`, p.id); named.set(`${club}|${p.name}`, p.id); }
  }
}
/** His one id: his squad id, whichever way a screen names him ("Name|Club", "Club|Name"). */
export const oneId = (id: string): string => (known.has(id) ? id : named.get(id) ?? id);
export const knownPerson = (id: string): KnownPerson | undefined => known.get(id);
/** Tests only. */
export const forgetPeople = (): void => { known.clear(); named.clear(); };
