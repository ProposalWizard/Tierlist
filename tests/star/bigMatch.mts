import { BIG_MATCH, FULL, inRain } from "../../lib/star/style3d/real/bigMatch";
import { matchGrade, matchLights } from "../../lib/star/style3d/real/lights";
import { TODS } from "../../lib/star/style3d/real/tod";
import { lookParams } from "../../lib/star/look/params";
import { groundSize, matchPlace, rainOf } from "../../lib/star/matchGround";
import { LEAGUE_ONE_CLUBS, NATIONAL_LEAGUE_NORTH_CLUBS, PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";
import { facilitiesFor } from "../../lib/star/facilities";

/**
 * THE MATCH'S LOOK, BIG MATCH (28 Dec 2026): the career match's world wears it and nothing else does; the ground is the home
 * club's own size; rain in the fixture reaches the 3D pitch, softens the sun and never turns a match gloomy.
 */
const bad: string[] = [], check = (ok: boolean, s: string) => { if (!ok) bad.push(s); };
for (const tod of ["day", "golden", "night"] as const) {
  const at = (o: object) => matchLights({ tod, look: TODS[tod], p: lookParams(tod), pack: "real", play: true, ...o });
  const dry = at({}), wet = at({ place: { size: "big", rain: 1 } }), small = at({ place: { size: "small", rain: 0 } });
  check(dry.pitch.big === true, `${tod}: the match wears it`);
  check(!matchLights({ tod, look: TODS[tod], p: lookParams(tod), pack: "light", play: true }).pitch.big && !at({ play: false }).pitch.big, `${tod}: another pack, or a drill, does not`);
  check(wet.pitch.wet > 0.9 && dry.pitch.wet < 0.3, `${tod}: rain soaks the pitch, a dry day does not (${wet.pitch.wet}, ${dry.pitch.wet})`);
  check(wet.sun >= dry.sun * 0.7 && wet.cast < dry.cast, `${tod}: rain softens the sun, it does not turn it off`);
  check(small.bake === null && dry.bake !== null, `${tod}: the big bowl's baked shade is not laid over a small ground`);
  check(dry.cast >= 0.6 && dry.cast <= 0.85, `${tod}: the shadows are clear, never black (${dry.cast})`);
  check(matchGrade({ tod, look: TODS[tod], p: lookParams(tod), pack: "real", play: true }).sat > TODS[tod].sat * lookParams(tod).sat, `${tod}: more colour than the plain hour`);
  // two mown bands you can just see: within a sixth of each other, and green
  const [a, b] = BIG_MATCH[tod].paint.map((h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; });
  check(b[1] / a[1] < 1.17 && b[1] > a[1], `${tod}: calm stripes (${a} and ${b})`);
}
check(inRain(0).sun === 1 && inRain(0).wet === 0, "a dry day changes nothing");
check(FULL.big === 1 && FULL.small < FULL.mid, "a big ground is full, a small one is not");
check(groundSize(3000) === "small" && groundSize(18000) === "mid" && groundSize(60000) === "big", "the size follows the number of places");
check(rainOf("clear") === 0 && rainOf("wind") === 0 && rainOf("heavy") > rainOf("rain"), "rain, and how much");
const career = { season: 1, homeCity: "", player: { club: "Arsenal" } } as never, fx = (o: object) => ({ week: 3, opponent: "Arsenal", home: true, played: false, ...o }) as never, clear = { weather: "clear" } as never;
const sizes = (cs: readonly string[]) => { const n = { small: 0, mid: 0, big: 0 }; for (const c of cs) n[groundSize(facilitiesFor(career, c).stadiumCapacity)]++; return n; };
const top = sizes(PREMIER_LEAGUE_CLUBS), one = sizes(LEAGUE_ONE_CLUBS), low = sizes(NATIONAL_LEAGUE_NORTH_CLUBS);
check(top.big >= 15 && top.small === 0, `the Premier League plays in bowls (${JSON.stringify(top)})`);
check(one.mid > one.small && one.mid > one.big, `League One in one full tier (${JSON.stringify(one)})`);
check(low.small >= 15 && low.big === 0, `the National League North on small grounds (${JSON.stringify(low)})`);
check(matchPlace(career, fx({}), clear).size === "big", "Arsenal at home: the bowl");
check(matchPlace(career, fx({ kind: "international", opponent: "Malta", home: false }), clear).size === "big", "an international: a national stadium");
if (bad.length) { console.error("FAIL bigMatch\n- " + bad.join("\n- ")); process.exit(1); }
console.log(`PASS bigMatch (Premier League ${JSON.stringify(top)}, League One ${JSON.stringify(one)}, National League North ${JSON.stringify(low)})`);
