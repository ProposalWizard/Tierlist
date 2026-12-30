/**
 * THE THREE NEW HALLS OF FAME (card E5): what each look is given to draw. No legend, one, many, a very long name, no
 * trophies, and a career still being played as the next place; and the museum's still picture agreeing with its 3D camera.
 */
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { hallRoom, inHisShirt, legendOnTheWay, trophyPicture, TROPHY_TALL } from "../../lib/star/hall/legend";
import { sampleHall } from "../../lib/star/hall/sample";
import { HALL_LOOK, HALL_LOOKS } from "../../lib/star/hall/look";
import { readableGlow } from "../../lib/star/hall/colours";
import { CASE, PLINTH_TOP, TALL, WIDE, caseSpots, spot, viewFor } from "../../lib/star/hall/museum";
import { youLook } from "../../lib/star/youPicture/look";
import { kitsOf } from "../../lib/star/kits";
import { HONOUR_ORDER } from "../../lib/star/careerOverview";
import type { HallEntry } from "../../lib/star/hallOfFame";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const root = fileURLToPath(new URL("../../", import.meta.url)), file = (p: string) => existsSync(`${root}public${p}`);

// the game keeps the Hall it has until Harry picks
check(HALL_LOOK === null || HALL_LOOKS.some((l) => l.id === HALL_LOOK), "the switch is one of the three looks, or off");

// nobody yet: an empty place, or the career being played now standing in it
const fresh = sampleHall("fresh"), a = hallRoom(fresh.entries, fresh.playing);
check(a.legends.length === 0 && a.next === null, "no career at all: an empty Hall with an empty place");
const empty = sampleHall("empty"), before = JSON.stringify(empty.playing), b = hallRoom(empty.entries, empty.playing);
check(b.legends.length === 0 && !!b.next?.onTheWay && b.next.entry === null, "a career going: it is the next place, and not in the Hall");
check(JSON.stringify(empty.playing) === before, "looking at the career you are playing changes nothing in it");
check(legendOnTheWay({ ...empty.playing!, retired: true } as never) === null, "a finished career is never the next place");

// one, and many
const one = sampleHall("one"), was = JSON.stringify(one.entries), c = hallRoom(one.entries, one.playing), l = c.legends[0];
check(c.legends.length === 1 && l.entry?.id === l.id && !l.onTheWay, "one legend");
check(JSON.stringify(one.entries) === was, "showing a legend changes nothing that is stored");
check(l.goals === one.entries[0].card.goals && l.apps === one.entries[0].card.apps && l.trophyCount === one.entries[0].card.trophies, "his numbers are the Hall card's own");
check(l.balls > 0 && l.trophies[0].name === "Golden Ball" && l.trophies[0].count === l.balls, "the Golden Ball comes first, with how many");
check(l.clubs.reduce((n, x) => n + x.goals, 0) <= l.goals && l.clubs.every((x) => x.short && x.years && /^#/.test(x.kit.a)), "his clubs have names, years and colours, and no goals too many");
check(l.moments.length >= 3 && l.moments.length <= 5 && l.moments.filter((m) => m.goal).length === 3, "three goals and his records, five moments at most");
const six = sampleHall("six"), d = hallRoom(six.entries, six.playing);
check(d.legends.length === 6 && new Set(d.legends.map((x) => x.id)).size === 6 && !!d.next, "six legends and the next place");
check(d.legends.map((x) => x.id).join() === six.entries.map((x) => x.id).join(), "in the Hall's own order");

// a very long name, no trophies, no goals kept
const quiet = d.legends[5];
check(quiet.last === "Featherstonehaugh" && quiet.first === "Bartholomew", "a long name is whole, never cut");
check(quiet.trophies.length === 0 && quiet.trophyCount === 0 && quiet.balls === 0, "no trophies is an empty case");
check(quiet.moments.every((m) => !m.goal), "no goals kept: only what he is known to have done");

// he stands there in the shirt of the club he is remembered for (the Hall keeps a career without its league table)
for (const x of [...d.legends, d.next!]) { const y = youLook(inHisShirt(x)); check(!!y && y.kit.shirt === kitsOf(x.club).home.shirt && y.number === x.number, `${x.name} wears ${x.clubShort}'s shirt`); }

// one broken career never shuts the Hall
const broken = hallRoom([{ id: "x", addedAt: 1, card: null, career: {} } as unknown as HallEntry, ...one.entries], null);
check(broken.legends.length === 1, "a broken career is left out and the rest still show");
// an old career with almost nothing in it
const old = hallRoom([{ ...one.entries[0], career: { ...one.entries[0].career, trophies: undefined, awards: undefined, goalLog: undefined, careerBests: undefined, clubKits: undefined, squadNumber: undefined } as never }], null).legends[0];
check(!!old && old.trophies.every((t) => t.count > 0) && old.number === 9, "an old career with little recorded still shows");

// every trophy has a picture, and it is one of ours
for (const n of [...HONOUR_ORDER, "Golden Ball", "Golden Boot", "Player of the Season", "Player of the Month", "A cup nobody has heard of"]) {
  const p = trophyPicture(n); check(p.startsWith("/star/hall/") && file(p), `a picture for ${n} (${p})`);
}
for (const p of ["museum-tall", "museum-wide", "museum-tall-glow", "museum-wide-glow", "museum-bay", "museum-bay-glow", "wall-big", "wall-small", "wall-tile", "wall-lit", "shirt", "shirt-m", "desk-tall", "desk-wide", "card-front", "card-back", "card-blank"]) check(file(`/star/hall/${p}.webp`), `public/star/hall/${p}.webp`);
check(file("/star/hall/museum-bay.glb"), "the hall's 3D shape");
check(TROPHY_TALL.ball === Math.max(...Object.values(TROPHY_TALL)), "the Golden Ball is the tallest");

// a club's light is a real colour, and there is always some
for (const x of d.legends) check(/^#[0-9a-f]{6}$/i.test(readableGlow(x.kit)), `${x.clubShort} gives off light`);
check(readableGlow(null) === "#ffc46b" && readableGlow({ pattern: "plain", a: "#ffffff", b: "#111111", shorts: "#111111", ink: "#111111", panel: null }) === "#ffc46b", "black and white: warm light");

// the museum: a phone sees one arch, a computer more; the man and his case are on the picture, he above it
check(viewFor(390, 780) === TALL && viewFor(360, 576) === TALL && viewFor(1440, 836) === WIDE, "which picture on which screen");
for (const v of [TALL, WIDE]) {
  const feet = spot(v, 0, 0, PLINTH_TOP), head = spot(v, 0, 0, PLINTH_TOP + 1.9), top = spot(v, 0, CASE.y, CASE.top), low = spot(v, 0, CASE.front, 0);
  check(head.y > 0.06 && head.y < feet.y && feet.y < top.y && top.y < low.y && low.y < 0.97, `${v.pic}: head, feet, case and floor in that order, all on the picture`);
  check(Math.abs(feet.x) < 1e-9 && top.m > feet.m, `${v.pic}: straight on, the case nearer than he is`);
}
for (let n = 0; n <= 9; n++) { const s = caseSpots(n); check(s.length === Math.min(7, n) && s.every((p) => Math.abs(p.x) <= CASE.wide / 2) && new Set(s.map((p) => p.x.toFixed(3))).size === s.length, `${n} trophies fit in the case, none in the same spot`); }

if (problems.length) { console.log(problems.map((p) => `  ✗ ${p}`).join("\n")); process.exit(1); }
console.log("ok: the three Halls get the right things to draw");
