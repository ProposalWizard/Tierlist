/**
 * NO REAL STARS IN A MADE-UP SQUAD (card L2; Harry, 25 Dec 2026: "no real
 * stars"). The team sheet prints surnames, so no famous surname may be in the
 * list, and no first name plus surname may spell a real player.
 */
import { FIRST_NAMES, LAST_NAMES } from "../../lib/star/squadData";
import { withoutOldStarNames } from "../../lib/star/oldStarNames";
import type { CareerState } from "../../lib/star/types";

const problems: string[] = [];
const FAMOUS = ["Modric", "Mane", "Zaha", "Mbappe", "Salah", "Cancelo", "Firmino", "Muller", "Werner", "Sterling", "Suarez",
  "Kovacic", "Perisic", "Watkins", "Toney", "Dias", "Konate", "Toure", "Mendy", "Savic", "Haaland", "Kane", "Saka", "Rice", "Messi", "Ronaldo"];
for (const n of FAMOUS) if (LAST_NAMES.includes(n)) problems.push(`"${n}" is a famous surname`);
const REAL = ["Ruben Dias", "Bernardo Silva", "Ibrahima Konate", "Theo Hernandez", "Callum Wilson", "Harry Wilson", "Carlos Soler",
  "Diogo Costa", "Fabio Silva", "Fabio Carvalho", "Yaya Toure", "Ferland Mendy", "Kyle Walker", "Diego Costa", "Diego Lopez", "Roberto Martinez", "James Milner", "Gabriel Martinelli"];
for (const full of REAL) { const [f, l] = full.split(" "); if (FIRST_NAMES.includes(f) && LAST_NAMES.includes(l)) problems.push(`the lists can spell ${full}`); }
// The seed picks by place in the list: a changed length would rename every invented man in the game.
if (FIRST_NAMES.length !== 48 || LAST_NAMES.length !== 48) problems.push(`the lists changed length (${FIRST_NAMES.length}, ${LAST_NAMES.length})`);
if (new Set(LAST_NAMES).size !== LAST_NAMES.length) problems.push("a surname is in twice");

// An old career, saved with the old names: its made-up men change, a real one does not.
const old = withoutOldStarNames({
  squad: [{ id: "sp_1", name: "Theo Modric" }, { id: "sp_2", name: "Diego Moreno" }, { id: "177003", name: "Luka Modric" }],
  leagueSquads: [{ club: "Southport", players: [{ id: "gen:Southport:4", name: "Jack Mane" }, { id: "gen:Southport:5", name: "Jack Smith" }] }],
} as unknown as CareerState);
const got = [...old.squad, ...old.leagueSquads![0].players].map(p => p.name).join(", ");
if (got !== "Theo Marlow, Denis Moreno, Luka Modric, Jack Mbaye, Jack Smith") problems.push(`an old career's names: ${got}`);

if (problems.length) { console.log("FAIL"); for (const p of problems) console.log("  ✗ " + p); process.exit(1); }
console.log("PASS  no made-up squad can field a real star");
