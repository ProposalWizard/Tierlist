/**
 * OLD CAREERS LOSE THE REAL STARS TOO (card L2).
 *
 * The made-up squads could once field Modric, Mane or Zaha. The name lists were
 * cleaned (squadData.ts), but a career saves its men by name, so an old one kept
 * them. On load every MADE-UP man still on an old name takes the name that now
 * stands in its place, the same one a new career gives him. Real players (any
 * other id) are never touched.
 */
import type { CareerState, LeagueSquad } from "./types";

const FIRST: Record<string, string> = {
  Riyad: "Rayan", Kylian: "Killian", Vinicius: "Vitor", Rodrygo: "Rodrigo", Fabio: "Flavio", Diego: "Denis",
  Roberto: "Renato", Diogo: "Davi", Bernardo: "Bento",
};
const LAST: Record<string, string> = {
  Suarez: "Solano", Soler: "Solano", Mbappe: "Mendoza", Mendy: "Mendoza", Kovacic: "Kovac", Perisic: "Petrov",
  Modric: "Marlow", Muller: "Hartmann", Werner: "Weber", Sterling: "Stanton", Salah: "Saleh", Firmino: "Fonseca",
  Mane: "Mbaye", Cancelo: "Carvalho", Zaha: "Osei", Watkins: "Watson", Toney: "Tully", Dias: "Duarte",
  Konate: "Sanogo", Hernandez: "Heredia", Wilson: "Wilkes", Toure: "Sylla", Savic: "Savin",
};
/** `sp_3` in your own made-up squad (generateSquad), `gen:Chester:3` everywhere else. */
const madeUp = (id: string) => /^sp_\d+$/.test(id) || id.startsWith("gen:");

function cleaned<P extends { id: string; name: string }>(men: P[]): P[] {
  let changed = false;
  const out = men.map(p => {
    if (!madeUp(p.id)) return p;
    const [first, ...rest] = p.name.split(" ");
    const last = rest.join(" ");
    const name = `${FIRST[first] ?? first} ${LAST[last] ?? last}`.trim();
    if (name === p.name) return p;
    changed = true;
    return { ...p, name };
  });
  return changed ? out : men;
}
const cleanedSquads = (squads: LeagueSquad[]) => squads.map(s => {
  const players = cleaned(s.players);
  return players === s.players ? s : { ...s, players };
});

export function withoutOldStarNames(c: CareerState): CareerState {
  return {
    ...c,
    ...(c.squad ? { squad: cleaned(c.squad) } : {}),
    ...(c.leagueSquads ? { leagueSquads: cleanedSquads(c.leagueSquads) } : {}),
    ...(c.externalSquads ? { externalSquads: cleanedSquads(c.externalSquads) } : {}),
  };
}
