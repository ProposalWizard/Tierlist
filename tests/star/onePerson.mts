/**
 * ONE PERSON, ONE LOOK (28 Dec 2026, Harry: "when it comes to cut scenes and walking around they always look different").
 * 2,000 ids through every picker: the match (playerLook.ts), headshots, the people and cut scenes (presets.ts personLook), the plain
 * picks (bodies.ts) and the words-only likeness (likeness.ts) must all give the same head, skin, hair, beard and build.
 * And his features go together: skin, hair and head are always ones his nation's places have (places.ts).
 */
import { SKIN_TONES } from "../../lib/star/playerIdentity";
import { realLookOf, realLooksReady } from "../../lib/star/realLooks";
import { wholeLook, ALLOWED_HEADS } from "../../lib/star/people/allowedLooks";
import { PLACES, placesOf, knowsNation, type Place } from "../../lib/star/people/places";
import { HERITAGE, personLook } from "../../lib/star/people/presets";
import { likenessLook } from "../../lib/star/people/likeness";
import { playerLookFor } from "../../lib/star/playerLook";
import { headshotLookFor } from "../../lib/star/headshot3d/look";
import { toonPickFor } from "../../lib/star/style3d/toon/bodies";
import { knowPeople, forgetPeople } from "../../lib/star/people/known";
import fs from "node:fs";

let n = 0; const bad: string[] = [];
const ok = (c: boolean, w: string) => { n++; if (!c) bad.push(w); };
const NATIONS: string[] = Object.keys(JSON.parse(fs.readFileSync("lib/star/data/sources/nation_kits_2026-10.json", "utf8")).nations ?? JSON.parse(fs.readFileSync("lib/star/data/sources/nation_kits_2026-10.json", "utf8")));
for (const c of NATIONS) ok(knowsNation(c), `${c} has no place in places.ts`);

const kit = { shirt: "#aa0000", trim: "#ffffff" };
for (let i = 0; i < 2000; i++) {
  const id = ["sp-", "Arsenal#", "mate", "Bukayo ", "gen:"][i % 5] + i, nation = i % 3 ? NATIONS[i % NATIONS.length] : undefined, age = i % 2 ? 16 + (i % 23) : undefined, position = [undefined, "GK", "CB", "LW", "ST", "CDM"][i % 6];
  const w = wholeLook({ id, nation, age, position });
  const is = (who: string, l: { head: string; skin: string; hair: string; body?: string; cut: { beard: number } }) =>
    ok(l.head === w.head && l.skin === w.skin && l.hair === w.hair && (l.body ?? w.body) === w.body && l.cut.beard === w.cut.beard, `${who}: ${id} (${nation}, ${age}) is ${l.head} ${l.skin} ${l.hair} ${l.body}, not ${w.head} ${w.skin} ${w.hair} ${w.body}`);
  const p = playerLookFor({ id, nation, age, position }); is("match", { ...p, cut: p.hairCut });
  const q = personLook(id, "player", { nation, age, position, club: "Everton" }); is("people", { head: q.head, skin: q.skin, hair: q.hairColour, body: q.build, cut: q.cut });
  is("people's clothes", { head: q.head, skin: q.dress.skin, hair: q.dress.hair, cut: q.dress.hairCut });
  ok(personLook(id, "player", { nation, age, position, club: "Leeds United", salt: 3 }).head === w.head, `other clothes, other head: ${id}`);
  const l = likenessLook({ nation, age }, id); is("likeness", { head: l.head, skin: l.skin, hair: l.hair, cut: l.hairCut });
  if (!nation && age === undefined) {
    const h = headshotLookFor({ id, position, kit }); is("headshot", { head: h.head, skin: h.skin, hair: h.hair, body: h.body, cut: { beard: Number((h.cut ?? "0,0").split(",")[1]) } });
    if (!position) is("plain pick", { ...toonPickFor(id), cut: w.cut });
    const s = wholeLook({ id, staff: true }), m = personLook(id, "manager"), t = toonPickFor(id, true);
    ok(m.head === s.head && t.head === s.head && m.skin === s.skin && m.hairColour === s.hair && t.hair === s.hair && m.build === s.body, `manager ${id}: ${m.head} ${t.head} ${s.head}`);
  }
  // his features go together
  const P = PLACES[w.place], r = ALLOWED_HEADS[w.head]!;
  ok(!!placesOf(nation)[w.place], `${id}: ${nation} is not ${w.place}`);
  ok(P.skin.some(([k]) => k === w.skinIndex) && P.texture.some(([t]) => t === w.texture) && P.hair.some(([h]) => h === w.hairId) && r.textures.includes(w.texture), `${id}: ${w.place} with skin ${w.skinIndex}, ${w.texture} ${w.hairId} on ${w.head}`);
  // the same head from 21 to 38
  if (i % 4 === 0) ok(new Set([21, 25, 30, 34, 38].map((a) => wholeLook({ id, nation, age: a }).head)).size === 1, `${id} changes head between 21 and 38`);
}
for (const p of Object.keys(PLACES) as Place[]) { const P = PLACES[p], H = HERITAGE[P.heritage];
  ok(P.skin.every(([k]) => k >= H.skin[0] && k <= H.skin[1]) && P.texture.every(([t]) => H.textures.includes(t)) && P.hair.every(([h]) => H.hair.includes(h)), `${p} is outside ${P.heritage}`); }

// A squad man, whatever a screen knows about him: his id alone, or only his name and club (the awards), is the man the match shows.
const squad = Array.from({ length: 300 }, (_, i) => ({ id: `sq-${i}`, name: `Player ${i}`, position: ["GK", "CB", "LW", "ST", "CDM"][i % 5], nationality: NATIONS[(i * 7) % NATIONS.length], age: 17 + (i % 20) }));
knowPeople(squad, "Testers");
for (const p of squad) {
  const full = playerLookFor({ id: p.id, position: p.position, nation: p.nationality, age: p.age }), of = (l: { head: string; skin: string; hair: string }) => `${l.head} ${l.skin} ${l.hair}`;
  ok(of(full) === of(playerLookFor({ id: p.id })) && of(full) === of((({ head, skin, hairColour }) => ({ head, skin, hair: hairColour }))(personLook(p.id, "player"))) && of(full) === of(toonPickFor(p.id)), `${p.id}: a screen with only his id shows somebody else`);
  ok(of(full) === of(toonPickFor(`${p.name}|Testers`)) && of(full) === of(toonPickFor(`Testers|${p.name}`)), `${p.id}: a list with only his name shows somebody else`);
}
forgetPeople();

// A real player (realLooks.ts): the same man by each of his ids, on every picker, in his own skin.
await realLooksReady();
for (const n of ["230621", "220901", "251517", "241159", "239818"]) {
  const a = wholeLook({ id: `sf_${n}` }), real = realLookOf(n)!;
  ok(SKIN_TONES[a.skinIndex].id === real.skinTone, `${n}: not his own skin`);
  for (const id of [n, `intl_${n}`, `opp_sf_${n}`, `fw_sf_${n}`]) { const b = wholeLook({ id }), c = playerLookFor({ id }); ok(a.head === b.head && a.skin === b.skin && a.hair === b.hair && c.head === a.head && c.skin === a.skin, `${id}: another man than sf_${n}`); }
}

if (bad.length) { console.error(`onePerson: ${bad.length} of ${n} failed\n  ` + bad.slice(0, 15).join("\n  ")); process.exit(1); }
console.log(`onePerson OK: ${n} checks, ${NATIONS.length} nations`);
