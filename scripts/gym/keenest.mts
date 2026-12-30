/**
 * T13: does the gym make the keenest player a 99 any earlier? The keenest robot (every drill on three stars, cans)
 * without the gym and with a perfect gym visit every week. One line a career: the overall at the end of each season.
 * 30 Dec 2026, five seeds: first 99 in season 7 7 6 7 7 without the gym, 6 7 7 7 7 with it (the same on average).
 *   npx tsx scripts/gym/keenest.mts [profile=keen|keengym] [seed=1] [seasons=8]
 */
import { robot, PROFILES, KEEN_GYM } from "../soak/robotCareer.mts";
const [name = "keengym", seed = "1", seasons = "8"] = process.argv.slice(2);
const r = await robot([...PROFILES, KEEN_GYM].find((p) => p.name === name)!, Number(seed), Number(seasons));
console.log(`${name} seed ${seed}: overall ${r.rows.map((x) => x.overall).join(" ")} | first 99 in season ${r.rows.find((x) => x.overall >= 99)?.season ?? "none"} | goals ${r.rows.map((x) => x.goals).join(" ")} | sessions ${r.sessions}`);
