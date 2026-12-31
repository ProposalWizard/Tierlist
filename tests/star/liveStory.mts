/** PRO CAREER: the story. Every scene can be told, answers do what they say, and a career's worth of weeks never gets stuck or repeats itself. */
import { actorOf, answered, everyScene, filled, greeted, nameOf, newTale, onPitch, OPENING, SPOTS, spent, taleOf, told, waiting, week, words } from "../../lib/star/live/story";
import { after, begin, nextUp, OLD, signFor, target, tierOf, without, type Career, type Played } from "../../lib/star/live/season";
import { stageOf } from "../../lib/star/live/stage";
import { LOCATIONS } from "../../lib/star/cutscene/presets/locations";
let bad = 0; const ok = (t: boolean, w: string) => { if (!t) { bad++; console.log("FAIL", w); } };
const fresh = (seed: number, flags: string[] = []): Career => ({ ...begin({ seed, name: "Sam Rowe", nation: "eng", club: "c-dock" }), tale: { ...newTale(undefined, flags), next: ["film-sign", "hello", "film-debut"] } });
const dress = { name: "Sam Rowe", shirt: "#2f6db5", trim: "#fff", club: "Dock Lane", skin: "#a9714b", hair: "#17110d", boss: "B", foe: { shirt: "#b00", trim: "#fff", club: "R" } };

// ── every scene, on its own ──
const c0 = fresh(1), all = [...everyScene(), OPENING.meet, OPENING.look, OPENING.ready, OPENING.after(0), OPENING.after(1), OPENING.after(2), OPENING.after(3), OPENING.vance, OPENING.who, OPENING.home("Sam"), OPENING.best("Wales"), OPENING.nan("Sam"), OPENING.clubs];
ok(new Set(all.filter((d) => d.id !== "o-after").map((d) => d.id)).size === all.filter((d) => d.id !== "o-after").length, "two scenes share a name");
for (const d0 of all) {
  const d = filled(d0, words(c0, { want: "stay up", wantme: "score 9", division: "Park Pitches", foe: "Redbrook" })), says = [...d.lines, ...(d.ask ?? []).flatMap((a) => a.then ?? [])], text = [d.title ?? "", d.sub ?? "", ...says.map((l) => l.text), ...(d.ask ?? []).map((a) => a.text)].join(" ");
  ok(!/[{}]/.test(text), `${d.id}: a gap left in the words`); ok(!/—/.test(text), `${d.id}: a dash`); ok(!!d.film || says.length > 0, `${d.id}: nobody speaks`);
  for (const l of says) { ok(l.who === "you" || l.who === "note" || l.who === d.with, `${d.id}: ${l.who} speaks but isn't there`); ok(l.text.length < 190, `${d.id}: a line too long to read (${l.text.length})`); }
  for (const a of d.ask ?? []) for (const k of ["boss", "team", "fans"] as const) ok(Math.abs(a.fx?.[k] ?? 0) <= 10, `${d.id}: an answer worth too much`);
  if (!d.film) { const g = stageOf({ id: d.id, place: d.place, them: actorOf(d.with, "c-dock"), phone: d.phone, dress, takes: says.map((l) => ({ who: l.who === "you" ? "you" : l.who === "note" ? "none" : "them", text: l.text, face: l.face, shot: l.shot })) }); ok(g.script.tracks!.filter((q) => q.type === "camera").length === says.length, `${d.id}: a line without a picture`); for (const m of g.script.cast) if (typeof m.mark === "string") ok(!!LOCATIONS[g.script.set.location].marks[m.mark], `${d.id}: nowhere to sit (${m.mark})`); if (d.with) ok(nameOf(d.with, c0).length > 1, `${d.id}: no name`); }
}

// ── careers: good, ordinary, poor ──
const seenEver = new Set<string>(); let weeks = 0, talked = 0;
for (let n = 0; n < 90; n++) {
  let c = fresh(100 + n, [["heat"], ["respect"], ["quiet"]][n % 3]), guard = 0, r = n * 7919 + 1; const rnd = () => ((r = Math.imul(r ^ (r >>> 15), 2246822507) + 1 >>> 0) / 4294967296), good = [0.75, 0.5, 0.25][n % 3], had: string[] = [];
  const talk = () => { let k = 0; for (let z = waiting(c); z; z = waiting(c)) { if (++k > 9) { ok(false, `career ${n}: stuck on ${z.id}`); return; } seenEver.add(z.id); had.push(`${z.id}@${c.year}`); const b = c; c = answered(c, z.id, z.ask ? Math.floor(rnd() * z.ask.length) : null); ok(taleOf(c).next.length === taleOf(b).next.length - 1, `${z.id}: didn't go away`); ok(c.trust >= 0 && c.trust <= 100 && taleOf(c).team <= 100 && taleOf(c).fans >= 0, `${z.id}: a feeling off the scale`); } };
  talk();
  while (c.age < OLD && guard++ < 420) {
    if (c.phase === "summer") { talk(); const o = c.review!.stay && rnd() < 0.5 ? c.club : c.review!.offers[0] ?? c.club, was = c; const s = signFor(c, o); if (s === was) { ok(false, `career ${n}: can't sign`); break; } c = greeted(was, s); talk(); continue; }
    const f = nextUp(c); if (!f) break; weeks++;
    if (rnd() < 0.6) { const w = week(c, SPOTS[Math.floor(rnd() * 4)].id); ok(!!w, "the week wouldn't start"); if (w) { c = w.career; ok(spent(c) && !week(c, "train"), "a week spent twice"); } }
    const p = onPitch(c, f); ok(p.mates >= -1.8 && p.mates <= 2.7 && p.help <= 0.07 && p.help >= 0, "the story is worth too much on the pitch");
    const w = rnd() < good, me = Math.floor(rnd() * (w ? 4 : 2)), m: Played = rnd() < 0.06 ? without(c, f) : { score: [w ? me + 1 : me, w ? 0 : me + (f.knock || rnd() < 0.6 ? 1 : 0)], goals: me, assists: Math.floor(rnd() * 3), rating: w ? 7.6 : 6.1 } as Played, was = c; c = told(was, after(was, m).career, f, m); if (waiting(c)) talked++; ok(taleOf(c).edge === "", "the extra training lasted for ever"); talk();
  }
  const once = had.filter((h) => !h.startsWith("film-") && !h.startsWith("summer") && !h.startsWith("hello") && !h.startsWith("stayed") && !h.startsWith("ball-") && !h.startsWith("down") && !h.startsWith("freed")); ok(new Set(once).size === once.length, `career ${n}: the same scene twice in a season`);
  ok(guard < 420, `career ${n}: never ended`); ok(tierOf(c) >= 0 && !!target(c), "lost");
}
const never = everyScene().filter((d) => !seenEver.has(d.id) && d.id !== "film-bye").map((d) => d.id); console.log(`${weeks} weeks, someone talks after ${Math.round(talked / weeks * 100)}% of them; never seen: ${never.join(", ") || "none"}`);
ok(talked / weeks > 0.25 && talked / weeks < 0.85, "too quiet, or too much talking"); ok(never.length === 0, "scenes nobody can reach");
// ── a career saved before there was a story still opens ──
{ const old = begin({ seed: 5, name: "Old", nation: "eng", club: "c-park" }); ok(waiting(old) === null && taleOf(old).team === 40, "an old career opens on a scene"); const f = nextUp(old)!, m = { score: [2, 0], goals: 2, assists: 0, rating: 8 } as Played; ok(!!told(old, after(old, m).career, f, m).tale, "an old career gets no story"); }
console.log(bad ? `${bad} FAILED` : "story: all good"); process.exit(bad ? 1 : 0);
