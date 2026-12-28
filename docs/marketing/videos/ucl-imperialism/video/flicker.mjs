// Do the shirts keep their colour from one picture to the next? (25 Dec 2026: a run that picked up old pictures, drawn before a
// change of the paint, gave one clip two blues that swapped on every picture.)
// For every picture: where each man's chest is (his place in the track, seen by that picture's camera), the average of the pixels there
// that have his shirt's own hue (so grass, skin and his number do not count), and how far it is from the same man's in the picture before (Lab). A side jumps when its middle man jumps, so one man running
// behind another or turning his back is not a jump. One man alone fails when his colour goes there and back again three times.
//   checkClip(mp4, film, tr, drawn)     a finished clip
//   checkPictures(files, film, tr)      stills f0000.jpg ...: the number is the place in the film
//   node flicker.mjs <folder with f*.jpg + track.json> <seed>
import fs from "node:fs"; import path from "node:path"; import { spawn, execFileSync } from "node:child_process";
import { project, shotsFor } from "../match3d/director.mjs"; import { chest } from "../match3d/keeper-air.mjs"; import { jointsAt, toWorld, J, clipdb } from "../match3d/moves/lib.mjs";
clipdb(); const TOOLS = { jointsAt, toWorld, J };
const W = 960, H = 540, SIDES = { att: "attack", def: "defence", keeper: "keeper" };
// Lab. Measured 25 Dec 2026 on one goal: in 148 neighbouring pictures of a steady run a side moves 6.7 at most and the keeper 8.8 (he dives);
// the two paints were 22 to 32 apart. A slow replay holds each picture for two. In stills that are further apart than that a man has turned
// round between two of them, so there only a colour that goes there and back again counts
export const JUMP = 14;
// one man alone in view: he runs from light into shade and his whole shirt goes one step darker (14.8 and 15.6 on a good clip, SEEN 25 Dec 2026)
export const ONE = 20;
const NEW = 9, SHARE = 0.5;
const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, f3 = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
const lab = ([r, g, b]) => { r = lin(r); g = lin(g); b = lin(b); const x = f3((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f3(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f3((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), mid = a => { const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
// of a man's shirt in this picture: how much of it has a colour that was nowhere on him in the picture before (and the other way round; the smaller of the two).
// A man who runs from light into shade, or whose keeper's yellow stands before a yellow board, moves his average a long way, but both tones were on him
// already: 0 to .26 on 41 clips (two men of a side together never moved more than 11). Another paint is another colour on most of him. Only for a man alone
const thin = a => { const k = Math.max(1, Math.floor(a.length / 250)); return a.filter((_, i) => i % k === 0); };
const fresh = (p, q) => { p = thin(p); q = thin(q); const one = (x, y) => x.filter(c => !y.some(d => far(c, d) < NEW)).length / x.length; return Math.min(one(p, q), one(q, p)); };
// the film as one list: which shot, which camera, what moment
export const filmList = film => film.segments.flatMap(sg => sg.frames.map(fr => ({ shot: `${sg.name}|${fr.shot}`, cam: fr.cam, t: fr.t })));
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hue = c => Math.atan2(c[2], c[1]) * 180 / Math.PI, sat = c => Math.hypot(c[1], c[2]);
const turn = (a, b) => Math.abs((a - b + 540) % 360 - 180);
// is this pixel his shirt? the same hue as one of its colours, or, for black, grey and white, no colour at all
const isShirt = k => { const C = [k.shirt, k.pattern?.colour].filter(Boolean).map(h => lab(hex(h))); return p => C.some(c => sat(c) > 14 ? sat(p) > 12 && turn(hue(c), hue(p)) < 24 : sat(p) < 14 && (c[0] > 40 || p[0] < 45) && (c[0] > 55 || p[0] < 90)); };   // white behind a grey or black shirt is the net or a line
const kitOf = (m, tr) => { const i = (tr.byId ??= Object.fromEntries(tr.men.map(x => [x.id, x])))[m.id] ?? m, kp = i.keeper || i.role === "keeper"; return { keeper: kp, kit: i.kit ?? m.kit ?? (kp ? (m.team === "att" ? tr.kits.gkAtt : tr.kits.gkDef) : tr.kits[m.team]) }; };
// where everybody's body is in the picture, and how far from the lens: a man with somebody in front of his chest is left out
// (one white shirt running behind a yellow one was taken for a white shirt that turned yellow: a false alarm, SEEN 25 Dec 2026)
const bodies = (men, fr) => men.map(m => { const [p, q] = chest(m, TOOLS), P = [p, q].map(v => project(fr.cam, [v[0] - 34, v[2], v[1]])).filter(Boolean); if (P.length < 2) return null;
  const z = Math.min(P[0].z, P[1].z), k = H / 2 / z / Math.tan(fr.cam.fov * Math.PI / 360), xs = P.map(v => v.X * W), ys = P.map(v => v.Y * H); return { id: m.id, z, x0: Math.min(...xs) - .5 * k, x1: Math.max(...xs) + .5 * k, y0: Math.min(...ys) - .5 * k, y1: Math.max(...ys) + 1 * k }; }).filter(Boolean);
function chests(buf, fr, tr) {
  const men = tr.frames[Math.max(0, Math.min(tr.frames.length - 1, Math.round(fr.t * (tr.fps || 30))))].men, out = {}, B2 = bodies(men, fr); tr.shirtTest ??= {};
  for (const m of men) { if (m.team !== "att" && m.team !== "def") continue; const { keeper, kit } = kitOf(m, tr); if (!kit?.shirt) continue;
    const [p, q, r] = chest(m, TOOLS), A = project(fr.cam, [p[0] - 34, p[2], p[1]]), B = project(fr.cam, [q[0] - 34, q[2], q[1]]); if (!A || !B) continue;   // from his hips to his shoulders, standing, sliding or in the air
    const ax = A.X * W, ay = A.Y * H, bx = B.X * W, by = B.Y * H, R = r / A.z / Math.tan(fr.cam.fov * Math.PI / 360) * H / 2, x0 = Math.floor(Math.min(ax, bx) - R), x1 = Math.ceil(Math.max(ax, bx) + R), y0 = Math.floor(Math.min(ay, by) - R), y1 = Math.ceil(Math.max(ay, by) + R);
    if (B2.some(o => o.id !== m.id && o.z < A.z - 0.05 && Math.min(x1, o.x1) - Math.max(x0, o.x0) > (x1 - x0) * .1 && Math.min(y1, o.y1) - Math.max(y0, o.y0) > (y1 - y0) * .1)) continue;
    if (R < 3.2 || x0 < 0 || y0 < 0 || x1 >= W || y1 >= H) continue;
    const mine = tr.shirtTest[m.id] ??= isShirt(kit), step = R > 24 ? 3 : R > 10 ? 2 : 1, dx = bx - ax, dy = by - ay, D = dx * dx + dy * dy || 1; let L = 0, a = 0, b = 0, n = 0, all = 0; const px = [];
    for (let y = y0; y <= y1; y += step) for (let x = x0; x <= x1; x += step) { const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / D)); if (Math.hypot(x - ax - dx * k, y - ay - dy * k) > R) continue;
      const o = (y * W + x) * 3, c = lab([buf[o], buf[o + 1], buf[o + 2]]); all++; if (mine(c)) { L += c[0]; a += c[1]; b += c[2]; n++; px.push(c); } }
    if (n < 14 || n < all * 0.25) continue;
    out[m.id] = { side: keeper ? "keeper" : m.team, n, lab: [L / n, a / n, b / n], px }; }
  return out;
}
export class Flicker {
  constructor(tr) { this.tr = tr; this.was = null; this.shot = null; this.at = null; this.worst = { attack: 0, defence: 0, keeper: 0 }; this.jumps = []; this.many = 0; this.leaps = 0; this.eye = null; this.path = {}; this.swaps = []; this.pairs = 0; }
  add(i, buf, fr) {
    const now = chests(buf, fr, this.tr); const c = fr.cam.pos, o = this.eye, leap = o ? Math.hypot(c[0] - o[0], c[1] - o[1], c[2] - o[2]) : 0; this.eye = c; if (fr.shot === this.shot && leap > 3) this.leaps++;   // a cut to another camera under the same name
    if (fr.shot !== this.shot || leap > 3) { this.was = null; this.path = {}; this.shot = fr.shot; }
    const near = this.at == null || i - this.at <= 2; this.at = i;
    if (this.was) { this.pairs++; const d = {}; for (const id in now) if (this.was[id]) (d[now[id].side] ??= []).push(Object.assign([far(now[id].lab, this.was[id].lab)], { id }));
      for (const s in d) { const v = mid(d[s].map(x => x[0])), k = SIDES[s], limit = d[s].length > 1 ? JUMP : ONE; if (v > this.worst[k]) this.worst[k] = v; if (near && d[s].length > 1 && v > this.many) this.many = v; if (near && v > limit) { const x = d[s][0].id, sh = d[s].length > 1 ? 1 : v > ONE + 8 ? 1 : fresh(now[x].px, this.was[x].px); if (sh > SHARE) this.jumps.push([i, k, +v.toFixed(1), +sh.toFixed(2)]); } } }
    for (const id in now) { const p = this.path[id] ??= []; p.push(now[id].lab); if (p.length > 5) p.shift(); if (p.length === 5) { const one = [1, 2, 3, 4].map(k => far(p[k], p[k - 1])), two = [2, 3, 4].map(k => far(p[k], p[k - 2])); if (Math.min(...one) > JUMP && Math.max(...two) < Math.min(...one) / 2) this.swaps.push(i); } }
    for (const id in this.path) if (!now[id]) delete this.path[id];
    this.was = now;
  }
  result() { return { pairs: this.pairs, attack: +this.worst.attack.toFixed(1), defence: +this.worst.defence.toFixed(1), keeper: +this.worst.keeper.toFixed(1), worstMany: +this.many.toFixed(1), leaps: this.leaps, jumps: this.jumps.length, swaps: this.swaps.length, first: this.jumps[0] ?? null, ok: !this.jumps.length && !this.swaps.length }; }
}
const decode = f => execFileSync("ffmpeg", ["-v", "error", "-i", f, "-vf", `scale=${W}:${H}`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 1 << 26 });
export function checkPictures(files, film, tr) { const L = filmList(film), F = new Flicker(tr); for (const f of files) { const i = +path.basename(f).slice(1, -4); if (L[i]) F.add(i, decode(f), L[i]); } return F.result(); }
// drawn: the places in the film that were really drawn. A slow replay shows each picture twice while the camera's plan moves on, so on the
// second showing the check looked beside the man, at the grass (a false alarm, SEEN 25 Dec 2026): those are left out
export function checkClip(mp4, film, tr, drawn) {
  const L = filmList(film), F = new Flicker(tr), S = W * H * 3; return new Promise((yes, no) => {
    const p = spawn("ffmpeg", ["-v", "error", "-threads", "1", "-i", mp4, "-vf", `scale=${W}:${H}`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { stdio: ["ignore", "pipe", "ignore"] }), buf = Buffer.allocUnsafe(S); let at = 0, i = 0;
    p.stdout.on("data", d => { let o = 0; while (o < d.length) { const n = Math.min(S - at, d.length - o); d.copy(buf, at, o, o + n); at += n; o += n; if (at === S) { if (L[i] && (!drawn || drawn.has(i))) F.add(i, buf, L[i]); i++; at = 0; } } });
    p.on("close", c => c ? no(new Error("ffmpeg " + c)) : yes({ ...F.result(), pictures: i })); });
}
if (process.argv[1]?.endsWith("flicker.mjs") && process.argv[2]) { const [d, seed] = process.argv.slice(2), tr = JSON.parse(fs.readFileSync(`${d}/track.json`, "utf8")), film = shotsFor(tr, { fps: 30, seed });
  const F = fs.readdirSync(d).filter(f => /^f\d+\.jpg$/.test(f)).sort().map(f => `${d}/${f}`), r = checkPictures(F, film, tr); console.log(r.ok ? "PASS" : "FAIL", JSON.stringify(r)); process.exitCode = r.ok ? 0 : 1; }
