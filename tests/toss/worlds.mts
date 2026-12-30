/** Every world that has levels can be drawn: its picture is registered, its files are there, its stars have icons, its toys have somebody to draw them. */
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { legsOf, leg } from "../../lib/toss/legs";
import { buildToys } from "../../lib/toss/toys";
import { ALL_OPEN, WORLDS } from "../../lib/toss/worlds";
import * as React from "react";

(globalThis as { React?: unknown }).React = React; // the drawings are written in JSX
await import("../../components/toss/scene/secret"); const { D } = await import("../../components/toss/icons"), { SHARED } = await import("../../components/toss/scene/toys"), { ART } = await import("../../components/toss/worlds");

const pub = new URL("../../public/mind-the-window/", import.meta.url).pathname; let n = 0;
for (const w of WORLDS.filter((x) => x.levels.length)) {
  const art = ART[w.id]; assert.ok(art, `${w.id} has levels but no picture`); const F = art.files, list = [F.set, ...F.shapes, ...(["sheet", "ground", "pano", "sky"] as const).flatMap((k) => (F[k] ? [F[k]!] : [])), ...Object.entries(F.pics).map(([k, d]) => `${d}/${k}.webp`), `sound/${art.bed.file}.mp3`];
  for (const f of list) assert.ok(existsSync(pub + f), `${w.id}: ${f} is missing`); const mb = list.reduce((s, f) => s + statSync(pub + f).size, 0) / 1048576; assert.ok(mb < 7, `${w.id} is ${mb.toFixed(1)} MB`); console.log(`${w.id}: ${list.length} files, ${mb.toFixed(2)} MB`);
  assert.ok(art.map.stops.length >= w.levels.length, `${w.id}: more levels than stops on its map`);
  for (const l of w.levels) { for (const s of l.stars) assert.ok(D[s.icon], `${l.id}: no drawing for the star icon ${s.icon}`); for (let k = 0; k < legsOf(l); k++) { const g = leg(l, k); buildToys(g); for (const t of g.toys) assert.ok(art.views?.[t.kind] ?? SHARED[t.kind], `${l.id}: nobody draws a ${t.kind}`); n++; } }
}
assert.equal(typeof ALL_OPEN, "boolean"); console.log(`worlds: ok (${n} kicks can be drawn)`);
