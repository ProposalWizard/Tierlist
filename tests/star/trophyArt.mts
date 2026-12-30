import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { trophyArt } from "../../lib/star/trophyArt";
import { trophySvg, flatShape, trophyTrim } from "../../lib/star/ourTrophy";
import { CABINET_TARGETS, trophyMetal } from "../../lib/star/home3d/trophies";
import { leagueNameFor } from "../../lib/star/calendar";

/**
 * TROPHY PICTURES. From 24 Sep to 30 Dec 2026 this checked that 14 photo files of real trophies existed. Harry,
 * 28 Nov 2026: "Remember to use our trophies and not real life ones", and on 30 Dec 2026 every screen moved to our
 * own drawings (O49). So it now checks the opposite: no screen reaches a real trophy's picture, and every trophy and
 * award the game gives out has a drawing of ours that can be told from the others.
 */

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

const names = Array.from(new Set([
  ...CABINET_TARGETS,
  ...(["premier", "championship", "league_one", "league_two", "national_league"] as const).map((d) => leagueNameFor(d)),
  "Conference League", "Super Cup", "European Championship", "Assist King", "Golden Glove", "Young Player of the Season", "Play-Offs", "Lower League Trophy",
]));
const seen = new Map<string, string>();
for (const name of names) {
  const url = trophyArt(name);
  check(url.startsWith("data:image/svg+xml,"), `${name}: drawn by us, not a picture file`);
  const svg = decodeURIComponent(url.slice(url.indexOf(",") + 1));
  check(/ width="\d+" height="512"/.test(svg) && !/NaN|undefined|Infinity/.test(svg), `${name}: a whole drawing with a size (a canvas needs one)`);
  const { half, tall } = trophySvg(name, "x");
  check(half > 0.05 && tall > 0.15 && half * 2 / tall < 1.25, `${name}: a sensible shape (${half}, ${tall})`);
  const key = `${flatShape(name)}|${trophyMetal(name)}|${trophyTrim(name)}`;
  check(!seen.has(key), `${name} looks the same as ${seen.get(key)}`);
  seen.set(key, name);
}
check(trophyArt("Ballon d'Or") === trophyArt("Golden Ball"), "the award's old name gives the same trophy");
check(flatShape("Golden Glove") === "glove" && flatShape("Golden Boot") === "boot", "a glove is a glove, a boot is a boot");
check(!trophySvg("FA Cup", "a").body.includes("url(#b") && trophySvg("FA Cup", "a").body.includes("url(#a"), "two pictures on one page keep their own colours");

// nobody points at the photo set any more (the files themselves stay until Harry says delete)
const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : /\.tsx?$/.test(e.name) ? [join(d, e.name)] : []));
for (const f of ["components", "app", "lib"].flatMap(walk)) {
  if (/assetVersions\.ts$/.test(f)) continue; // the list of every file's version
  check(!/["'`(]\/star\/trophies\//.test(readFileSync(f, "utf8")), `${f} still uses a real trophy's picture`);
}

if (problems.length) {
  console.error("FAIL");
  for (const p of problems) console.error("  ✗ " + p);
  process.exit(1);
}
console.log(`PASS — ${names.length} trophies and awards, every one our own drawing and no two alike`);
